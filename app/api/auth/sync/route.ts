import { NextResponse } from "next/server";
import { syncCurrentClerkUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await syncCurrentClerkUser();
    return NextResponse.json({ user });
  } catch (err) {
    console.error("Auth sync GET error:", err);
    return NextResponse.json(
      { error: "Failed to sync user" },
      { status: 500 }
    );
  }
}

export async function POST() {
  try {
    const user = await syncCurrentClerkUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ user });
  } catch (err) {
    console.error("Auth sync POST error:", err);
    return NextResponse.json(
      { error: "Failed to sync user" },
      { status: 500 }
    );
  }
}
