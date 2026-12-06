import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { requireAdminDbUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { ensureSchema } from "@/lib/ensure-schema";
import type { InventoryAction, InventoryLog, Product } from "@/lib/types";

type InventoryMutationAction = "sell" | "restock" | "undo_sale" | "set";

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
    const body = (await req.json()) as {
      action?: InventoryMutationAction;
      productId?: number;
      quantity?: number;
      stockTotal?: number;
      soldCount?: number;
      note?: string;
    };

    const action = body.action;
    const productId = Number(body.productId);
    const note = typeof body.note === "string" ? body.note.trim() : null;

    if (!Number.isInteger(productId) || productId <= 0) {
      return NextResponse.json(
        { error: "Valid productId is required" },
        { status: 400 }
      );
    }

    let updatedProduct: Product | undefined;
    let logType: InventoryAction = "adjust";
    let logQty = 0;

    if (action === "sell") {
      const qty = Math.max(1, Math.round(Number(body.quantity) || 1));
      const { rows } = await query<Product>(
        `UPDATE products
         SET sold_count = sold_count + $1
         WHERE id = $2 AND (stock_total - sold_count) >= $1
         RETURNING id, sku, slug, name, description, category, subcategory, brand,
                   sizes, colours, price, original_price, discount,
                   thumbnail_url, image_urls, featured, stock_total, sold_count,
                   created_at::text`,
        [qty, productId]
      );

      if (!rows[0]) {
        const exists = await query<{ stock_total: number; sold_count: number }>(
          `SELECT stock_total, sold_count FROM products WHERE id = $1`,
          [productId]
        );
        if (!exists.rows[0]) {
          return NextResponse.json(
            { error: "Product not found" },
            { status: 404 }
          );
        }
        return NextResponse.json(
          { error: "Not enough remaining stock to record this sale" },
          { status: 409 }
        );
      }

      updatedProduct = rows[0];
      logType = "sale";
      logQty = qty;
    } else if (action === "restock") {
      const qty = Math.max(1, Math.round(Number(body.quantity) || 1));
      const { rows } = await query<Product>(
        `UPDATE products
         SET stock_total = stock_total + $1
         WHERE id = $2
         RETURNING id, sku, slug, name, description, category, subcategory, brand,
                   sizes, colours, price, original_price, discount,
                   thumbnail_url, image_urls, featured, stock_total, sold_count,
                   created_at::text`,
        [qty, productId]
      );
      if (!rows[0]) {
        return NextResponse.json(
          { error: "Product not found" },
          { status: 404 }
        );
      }
      updatedProduct = rows[0];
      logType = "restock";
      logQty = qty;
    } else if (action === "undo_sale") {
      const qty = Math.max(1, Math.round(Number(body.quantity) || 1));
      const { rows } = await query<Product>(
        `UPDATE products
         SET sold_count = GREATEST(0, sold_count - $1)
         WHERE id = $2 AND sold_count > 0
         RETURNING id, sku, slug, name, description, category, subcategory, brand,
                   sizes, colours, price, original_price, discount,
                   thumbnail_url, image_urls, featured, stock_total, sold_count,
                   created_at::text`,
        [qty, productId]
      );
      if (!rows[0]) {
        return NextResponse.json(
          { error: "Sold count is already 0" },
          { status: 409 }
        );
      }
      updatedProduct = rows[0];
      logType = "adjust";
      logQty = qty;
    } else if (action === "set") {
      const nextTotal = Math.max(0, Math.round(Number(body.stockTotal) || 0));
      const nextSold = Math.min(
        nextTotal,
        Math.max(0, Math.round(Number(body.soldCount) || 0))
      );
      const { rows } = await query<Product>(
        `UPDATE products
         SET stock_total = $1, sold_count = $2
         WHERE id = $3
         RETURNING id, sku, slug, name, description, category, subcategory, brand,
                   sizes, colours, price, original_price, discount,
                   thumbnail_url, image_urls, featured, stock_total, sold_count,
                   created_at::text`,
        [nextTotal, nextSold, productId]
      );
      if (!rows[0]) {
        return NextResponse.json(
          { error: "Product not found" },
          { status: 404 }
        );
      }
      updatedProduct = rows[0];
      logType = "adjust";
      logQty = Math.max(0, nextTotal - nextSold);
    } else {
      return NextResponse.json(
        { error: "Unsupported inventory action" },
        { status: 400 }
      );
    }

    const { rows: logRows } = await query<InventoryLog>(
      `INSERT INTO inventory_logs (product_id, action_type, quantity, note, actor_email)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, product_id, action_type, quantity, note, actor_email, created_at::text`,
      [
        productId,
        logType,
        logQty,
        note ??
          (action === "sell"
            ? "Shopkeeper recorded sale"
            : action === "restock"
              ? "Shopkeeper added stock"
              : action === "undo_sale"
                ? "Reverted 1 sold unit"
                : "Manual stock adjustment"),
        guard.user.email,
      ]
    );

    revalidateTag("catalog", "max");
    return NextResponse.json({
      product: updatedProduct,
      log: {
        ...logRows[0],
        product_name: updatedProduct.name,
        product_sku: updatedProduct.sku,
      },
    });
  } catch (err) {
    console.error("Inventory POST error:", err);
    return NextResponse.json(
      { error: "Failed to update inventory" },
      { status: 500 }
    );
  }
}
