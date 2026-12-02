import { NextResponse } from "next/server";
import { getCatalogData } from "@/lib/catalog";

export async function GET() {
  try {
    const data = await getCatalogData();
    return NextResponse.json(data);
  } catch (err) {
    console.error("Catalog GET error:", err);
    return NextResponse.json(
      { error: "Failed to load catalog" },
      { status: 500 }
    );
  }
}
