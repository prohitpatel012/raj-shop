import { NextRequest, NextResponse } from "next/server";
import { requireAdminDbUser } from "@/lib/auth";
import { uploadFileToImageKit } from "@/lib/imagekit";

export async function POST(req: NextRequest) {
  try {
    const guard = await requireAdminDbUser();
    if (!guard.ok) {
      return NextResponse.json(
        { error: guard.error },
        { status: guard.status }
      );
    }

    const formData = await req.formData();
    const entries = formData.getAll("files");
    const single = formData.get("file");

    const files: File[] = [];
    for (const item of entries) {
      if (item instanceof File && item.size > 0) {
        files.push(item);
      }
    }
    if (single instanceof File && single.size > 0) {
      files.push(single);
    }

    if (files.length === 0) {
      return NextResponse.json(
        { error: "No image file provided" },
        { status: 400 }
      );
    }

    const folder =
      typeof formData.get("folder") === "string"
        ? (formData.get("folder") as string)
        : "/verdant-step/products";

    const uploaded = await Promise.all(
      files.map((file) => uploadFileToImageKit(file, folder))
    );

    return NextResponse.json({ files: uploaded }, { status: 201 });
  } catch (err) {
    console.error("ImageKit upload error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "ImageKit upload failed",
      },
      { status: 500 }
    );
  }
}
