import { NextResponse } from "next/server";
import { requireUser } from "@/modules/shared/infrastructure/require-admin";
import { saveUploadBuffer } from "@/lib/upload-storage";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const auth = await requireUser();
    if (auth.error) return auth.error;

    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "file is required" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const saved = await saveUploadBuffer({
      buffer,
      mimeType: file.type || "application/octet-stream",
      originalName: file.name,
    });

    return NextResponse.json({
      id: saved.id,
      url: saved.url,
      mimeType: saved.mimeType,
      size: saved.size,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Upload failed";
    const status =
      message.includes("Only image") || message.includes("under 3 MB")
        ? 400
        : 500;
    if (status === 500) console.error("Upload error:", e);
    return NextResponse.json({ error: message }, { status });
  }
}
