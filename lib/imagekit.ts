export interface ImageKitUploadResult {
  fileId: string;
  name: string;
  url: string;
  thumbnailUrl: string;
}

export async function uploadFileToImageKit(
  file: File,
  folder = "/verdant-step"
): Promise<ImageKitUploadResult> {
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
  if (!privateKey) {
    throw new Error("IMAGEKIT_PRIVATE_KEY is not configured.");
  }

  const formData = new FormData();
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_") || "upload.jpg";
  formData.append("file", file, safeName);
  formData.append("fileName", `${Date.now()}-${safeName}`);
  formData.append("folder", folder);
  formData.append("useUniqueFileName", "true");

  const authHeader =
    "Basic " + Buffer.from(`${privateKey}:`).toString("base64");

  const response = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
    method: "POST",
    headers: {
      Authorization: authHeader,
    },
    body: formData,
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`ImageKit upload failed (${response.status}): ${errText}`);
  }

  const data = (await response.json()) as {
    fileId: string;
    name: string;
    url: string;
    thumbnailUrl?: string;
  };

  return {
    fileId: data.fileId,
    name: data.name,
    url: data.url,
    thumbnailUrl: data.thumbnailUrl ?? data.url,
  };
}
