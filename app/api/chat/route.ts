import { NextRequest, NextResponse } from "next/server";
import { syncCurrentClerkUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { ensureSchema } from "@/lib/ensure-schema";
import type { ShopkeeperMessage } from "@/lib/types";

export async function GET(req: NextRequest) {
  try {
    const user = await syncCurrentClerkUser();
    if (!user) {
      return NextResponse.json(
        { error: "Sign in required to chat with shopkeeper" },
        { status: 401 }
      );
    }

    await ensureSchema();
    const productIdParam = req.nextUrl.searchParams.get("productId");
    const productId = productIdParam && /^\d+$/.test(productIdParam)
      ? Number(productIdParam)
      : null;

    const { rows } = await query<ShopkeeperMessage>(
      productId
        ? `SELECT id, user_id, clerk_id, product_id, product_title, selected_size,
                  sender_role, message, created_at::text
           FROM shopkeeper_messages
           WHERE clerk_id = $1 AND (product_id = $2 OR product_id IS NULL)
           ORDER BY created_at ASC`
        : `SELECT id, user_id, clerk_id, product_id, product_title, selected_size,
                  sender_role, message, created_at::text
           FROM shopkeeper_messages
           WHERE clerk_id = $1
           ORDER BY created_at ASC`,
      productId ? [user.clerk_id, productId] : [user.clerk_id]
    );

    return NextResponse.json({ user, messages: rows });
  } catch (err) {
    console.error("Chat GET error:", err);
    return NextResponse.json(
      { error: "Failed to fetch chat messages" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await syncCurrentClerkUser();
    if (!user) {
      return NextResponse.json(
        { error: "Sign in required to chat with shopkeeper" },
        { status: 401 }
      );
    }

    await ensureSchema();
    const body = (await req.json()) as {
      productId?: number | null;
      productTitle?: string | null;
      selectedSize?: string | null;
      message?: string;
    };

    const trimmed = (body.message ?? "").trim();
    if (!trimmed) {
      return NextResponse.json(
        { error: "Message cannot be empty" },
        { status: 400 }
      );
    }

    const { rows } = await query<ShopkeeperMessage>(
      `INSERT INTO shopkeeper_messages (
         user_id, clerk_id, product_id, product_title, selected_size, sender_role, message
       ) VALUES ($1, $2, $3, $4, $5, 'customer', $6)
       RETURNING id, user_id, clerk_id, product_id, product_title, selected_size,
                 sender_role, message, created_at::text`,
      [
        user.id,
        user.clerk_id,
        body.productId ?? null,
        body.productTitle ?? null,
        body.selectedSize ?? null,
        trimmed,
      ]
    );

    return NextResponse.json({ message: rows[0] }, { status: 201 });
  } catch (err) {
    console.error("Chat POST error:", err);
    return NextResponse.json(
      { error: "Failed to send message" },
      { status: 500 }
    );
  }
}
