import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { requireAdminDbUser } from "@/lib/auth";
import { getCatalogData } from "@/lib/catalog";
import { query } from "@/lib/db";
import { ensureSchema } from "@/lib/ensure-schema";
import type { DbUser, InventoryLog, Product, ShopkeeperMessage } from "@/lib/types";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const DEFAULT_THUMBNAIL =
  "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&auto=format&fit=crop&q=80";

const SIMPLE_TABLES: Record<string, string> = {
  subcategory: "subcategories",
  brand: "brands",
  size: "sizes",
  colour: "colours",
};

function parseProductPayload(body: Record<string, unknown>) {
  const name = String(body.name ?? "").trim();
  const category = String(body.category ?? "Mens").trim() || "Mens";
  const subcategory = String(body.subcategory ?? "Shoes").trim() || "Shoes";
  const brand = String(body.brand ?? "Puma").trim() || "Puma";

  const enteredAmount = Math.max(
    1,
    Math.round(Number(body.originalPrice ?? body.price) || 999)
  );
  const rawDiscount = String(body.discount ?? "0").trim();
  const pct = Math.min(
    99,
    Math.max(0, parseFloat(rawDiscount.replace(/[^0-9.]/g, "")) || 0)
  );
  const discount = `${pct}%`;
  const originalPrice = enteredAmount;
  const price =
    pct > 0
      ? Math.max(1, Math.round(enteredAmount * (1 - pct / 100)))
      : enteredAmount;

  const description = String(body.description ?? "").trim() || name;
  const sizes = Array.isArray(body.sizes)
    ? body.sizes.map(String).map((s) => s.trim()).filter(Boolean)
    : String(body.sizes ?? "7, 8, 9")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
  const colours = Array.isArray(body.colours)
    ? body.colours.map(String).map((c) => c.trim()).filter(Boolean)
    : String(body.colours ?? "Red, Blue")
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean);
  const thumbnailUrl =
    String(body.thumbnailUrl ?? "").trim() || DEFAULT_THUMBNAIL;
  const parsedGallery = Array.isArray(body.imageUrls)
    ? body.imageUrls.map(String).map((u) => u.trim()).filter(Boolean)
    : String(body.imageUrls ?? "")
        .split(",")
        .map((u) => u.trim())
        .filter(Boolean);

  const stockTotal = Math.max(
    0,
    Math.round(body.stockTotal !== undefined ? Number(body.stockTotal) || 0 : 25)
  );
  const soldCount = Math.min(
    stockTotal,
    Math.max(0, Math.round(Number(body.soldCount) || 0))
  );

  return {
    name,
    category,
    subcategory,
    brand,
    price,
    originalPrice,
    discount,
    description,
    sizes,
    colours,
    thumbnailUrl,
    imageUrls: parsedGallery.length > 0 ? parsedGallery : [thumbnailUrl],
    featured: Boolean(body.featured),
    stockTotal,
    soldCount,
  };
}

export async function GET() {
  try {
    const guard = await requireAdminDbUser();
    if (!guard.ok) {
      return NextResponse.json(
        { error: guard.error, user: guard.user },
        { status: guard.status }
      );
    }

    await ensureSchema();
    const [catalog, messagesRes, usersRes, logsRes] = await Promise.all([
      getCatalogData(),
      query<ShopkeeperMessage>(
        `SELECT m.id, m.user_id, m.clerk_id, m.product_id, m.product_title,
                m.selected_size, m.sender_role, m.message, m.created_at::text,
                u.name AS customer_name, u.email AS customer_email
         FROM shopkeeper_messages m
         LEFT JOIN users u ON u.clerk_id = m.clerk_id
         ORDER BY m.created_at DESC
         LIMIT 100`
      ),
      query<DbUser>(
        `SELECT id, clerk_id, email, name, image_url, role,
                created_at::text, updated_at::text
         FROM users
         ORDER BY created_at DESC`
      ),
      query<InventoryLog>(
        `SELECT l.id, l.product_id, l.action_type, l.quantity, l.note,
                l.actor_email, l.created_at::text,
                p.name AS product_name, p.sku AS product_sku
         FROM inventory_logs l
         LEFT JOIN products p ON p.id = l.product_id
         ORDER BY l.created_at DESC
         LIMIT 30`
      ),
    ]);

    return NextResponse.json({
      user: guard.user,
      catalog,
      messages: messagesRes.rows,
      users: usersRes.rows,
      inventoryLogs: logsRes.rows,
    });
  } catch (err) {
    console.error("Admin GET error:", err);
    return NextResponse.json(
      { error: "Failed to load admin dashboard" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const guard = await requireAdminDbUser();
    if (!guard.ok) {
      return NextResponse.json(
        { error: guard.error },
        { status: guard.status }
      );
    }

    await ensureSchema();
    const body = (await req.json()) as Record<string, unknown>;
    const type = String(body.type ?? "");

    if (type === "product") {
      const parsed = parseProductPayload(body);

      if (!parsed.name) {
        return NextResponse.json(
          { error: "Product name is required" },
          { status: 400 }
        );
      }

      const uniqueSuffix = Date.now().toString().slice(-4);
      const sku = `PRD-${uniqueSuffix}`;
      const slug = `${slugify(parsed.name)}-${uniqueSuffix}`;

      const { rows } = await query<Product>(
        `INSERT INTO products (
           sku, slug, name, description, category, subcategory, brand,
           sizes, colours, price, original_price, discount,
           thumbnail_url, image_urls, featured, stock_total, sold_count
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
         RETURNING id, sku, slug, name, description, category, subcategory, brand,
                   sizes, colours, price, original_price, discount,
                   thumbnail_url, image_urls, featured, stock_total, sold_count,
                   created_at::text`,
        [
          sku,
          slug,
          parsed.name,
          parsed.description,
          parsed.category,
          parsed.subcategory,
          parsed.brand,
          parsed.sizes,
          parsed.colours,
          parsed.price,
          parsed.originalPrice,
          parsed.discount,
          parsed.thumbnailUrl,
          parsed.imageUrls,
          parsed.featured,
          parsed.stockTotal,
          parsed.soldCount,
        ]
      );

      revalidateTag("catalog", "max");
      return NextResponse.json({ product: rows[0] }, { status: 201 });
    }

    if (type === "category") {
      const name = String(body.name ?? "").trim();
      if (!name) {
        return NextResponse.json({ error: "Name required" }, { status: 400 });
      }
      const imageUrl = String(body.imageUrl ?? "").trim() || null;
      const { rows } = await query(
        `INSERT INTO categories (name, slug, image_url)
         VALUES ($1, $2, $3)
         ON CONFLICT (name) DO UPDATE SET image_url = COALESCE(EXCLUDED.image_url, categories.image_url)
         RETURNING id, name, slug, image_url`,
        [name, slugify(name), imageUrl]
      );
      revalidateTag("catalog", "max");
      return NextResponse.json({ item: rows[0] }, { status: 201 });
    }

    if (type in SIMPLE_TABLES) {
      const table = SIMPLE_TABLES[type];
      const name = String(body.name ?? "").trim();
      if (!name) {
        return NextResponse.json({ error: "Name required" }, { status: 400 });
      }
      const { rows } = await query(
        `INSERT INTO ${table} (name) VALUES ($1) ON CONFLICT (name) DO NOTHING RETURNING id, name`,
        [name]
      );
      revalidateTag("catalog", "max");
      return NextResponse.json({ item: rows[0] ?? { name } }, { status: 201 });
    }

    if (type === "reply") {
      const targetClerkId = String(body.clerkId ?? "").trim();
      const message = String(body.message ?? "").trim();
      const productId =
        typeof body.productId === "number" ? body.productId : null;
      const productTitle =
        typeof body.productTitle === "string" ? body.productTitle : null;

      if (!targetClerkId || !message) {
        return NextResponse.json(
          { error: "Customer clerkId and reply message are required" },
          { status: 400 }
        );
      }

      const { rows } = await query<ShopkeeperMessage>(
        `INSERT INTO shopkeeper_messages (
           user_id, clerk_id, product_id, product_title, sender_role, message
         ) VALUES ($1, $2, $3, $4, 'admin', $5)
         RETURNING id, user_id, clerk_id, product_id, product_title, selected_size,
                   sender_role, message, created_at::text`,
        [guard.user.id, targetClerkId, productId, productTitle, message]
      );
      return NextResponse.json({ message: rows[0] }, { status: 201 });
    }

    return NextResponse.json({ error: "Unknown create type" }, { status: 400 });
  } catch (err) {
    console.error("Admin POST error:", err);
    return NextResponse.json(
      { error: "Failed to save item" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const guard = await requireAdminDbUser();
    if (!guard.ok) {
      return NextResponse.json(
        { error: guard.error },
        { status: guard.status }
      );
    }

    await ensureSchema();
    const body = (await req.json()) as Record<string, unknown>;
    const type = String(body.type ?? "");
    const id = Number(body.id);

    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "Invalid item id" }, { status: 400 });
    }

    if (type === "product") {
      const parsed = parseProductPayload(body);
      if (!parsed.name) {
        return NextResponse.json(
          { error: "Product name is required" },
          { status: 400 }
        );
      }

      const { rows } = await query<Product>(
        `UPDATE products
         SET name = $1,
             description = $2,
             category = $3,
             subcategory = $4,
             brand = $5,
             sizes = $6,
             colours = $7,
             price = $8,
             original_price = $9,
             discount = $10,
             thumbnail_url = $11,
             image_urls = $12,
             featured = $13,
             stock_total = $14,
             sold_count = $15
         WHERE id = $16
         RETURNING id, sku, slug, name, description, category, subcategory, brand,
                   sizes, colours, price, original_price, discount,
                   thumbnail_url, image_urls, featured, stock_total, sold_count,
                   created_at::text`,
        [
          parsed.name,
          parsed.description,
          parsed.category,
          parsed.subcategory,
          parsed.brand,
          parsed.sizes,
          parsed.colours,
          parsed.price,
          parsed.originalPrice,
          parsed.discount,
          parsed.thumbnailUrl,
          parsed.imageUrls,
          parsed.featured,
          parsed.stockTotal,
          parsed.soldCount,
          id,
        ]
      );

      if (!rows[0]) {
        return NextResponse.json({ error: "Product not found" }, { status: 404 });
      }
      revalidateTag("catalog", "max");
      return NextResponse.json({ product: rows[0] });
    }

    if (type === "category") {
      const name = String(body.name ?? "").trim();
      if (!name) {
        return NextResponse.json({ error: "Name required" }, { status: 400 });
      }
      const prevRes = await query<{ name: string }>(
        `SELECT name FROM categories WHERE id = $1 LIMIT 1`,
        [id]
      );
      if (!prevRes.rows[0]) {
        return NextResponse.json(
          { error: "Category not found" },
          { status: 404 }
        );
      }
      const previousName = prevRes.rows[0].name;
      const imageUrl = String(body.imageUrl ?? "").trim() || null;

      const { rows } = await query(
        `UPDATE categories
         SET name = $1, slug = $2, image_url = $3
         WHERE id = $4
         RETURNING id, name, slug, image_url`,
        [name, slugify(name), imageUrl, id]
      );

      if (previousName !== name) {
        await query(`UPDATE products SET category = $1 WHERE category = $2`, [
          name,
          previousName,
        ]);
      }

      revalidateTag("catalog", "max");
      return NextResponse.json({ item: rows[0] });
    }

    if (type in SIMPLE_TABLES) {
      const table = SIMPLE_TABLES[type];
      const name = String(body.name ?? "").trim();
      if (!name) {
        return NextResponse.json({ error: "Name required" }, { status: 400 });
      }
      const prevRes = await query<{ name: string }>(
        `SELECT name FROM ${table} WHERE id = $1 LIMIT 1`,
        [id]
      );
      if (!prevRes.rows[0]) {
        return NextResponse.json({ error: "Item not found" }, { status: 404 });
      }
      const previousName = prevRes.rows[0].name;

      const { rows } = await query(
        `UPDATE ${table} SET name = $1 WHERE id = $2 RETURNING id, name`,
        [name, id]
      );

      if (previousName !== name) {
        if (type === "subcategory") {
          await query(
            `UPDATE products SET subcategory = $1 WHERE subcategory = $2`,
            [name, previousName]
          );
        } else if (type === "brand") {
          await query(`UPDATE products SET brand = $1 WHERE brand = $2`, [
            name,
            previousName,
          ]);
        }
      }

      revalidateTag("catalog", "max");
      return NextResponse.json({ item: rows[0] });
    }

    return NextResponse.json({ error: "Unknown update type" }, { status: 400 });
  } catch (err) {
    console.error("Admin PATCH error:", err);
    return NextResponse.json(
      { error: "Failed to update item" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const guard = await requireAdminDbUser();
    if (!guard.ok) {
      return NextResponse.json(
        { error: guard.error },
        { status: guard.status }
      );
    }

    await ensureSchema();
    const type = req.nextUrl.searchParams.get("type") ?? "";
    const idParam = req.nextUrl.searchParams.get("id") ?? "";
    const id = Number(idParam);

    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "Invalid id" }, { status: 400 });
    }

    const tableMap: Record<string, string> = {
      products: "products",
      categories: "categories",
      subcategories: "subcategories",
      brands: "brands",
      sizes: "sizes",
      colours: "colours",
      chats: "shopkeeper_messages",
    };

    const table = tableMap[type];
    if (!table) {
      return NextResponse.json({ error: "Invalid entity type" }, { status: 400 });
    }

    await query(`DELETE FROM ${table} WHERE id = $1`, [id]);
    if (type !== "chats") {
      revalidateTag("catalog", "max");
    }
    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    console.error("Admin DELETE error:", err);
    return NextResponse.json(
      { error: "Failed to delete item" },
      { status: 500 }
    );
  }
}
