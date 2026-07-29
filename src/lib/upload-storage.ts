import { randomUUID } from "crypto";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";

const UPLOAD_ROOT = path.join(process.cwd(), "storage", "uploads");

const MIME_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export type StoredUpload = {
  id: string;
  fileName: string;
  mimeType: string;
  size: number;
  url: string;
};

export function uploadPublicUrl(id: string) {
  return `/api/uploads/${id}`;
}

export function isStoredUploadUrl(url: string) {
  return /^\/api\/uploads\/[a-zA-Z0-9_-]+$/.test(url.trim());
}

export function uploadIdFromUrl(url: string): string | null {
  const m = url.trim().match(/^\/api\/uploads\/([a-zA-Z0-9_-]+)$/);
  return m?.[1] ?? null;
}

export async function saveUploadBuffer(input: {
  buffer: Buffer;
  mimeType: string;
  originalName?: string;
}): Promise<StoredUpload> {
  const mime = input.mimeType.toLowerCase();
  if (!mime.startsWith("image/")) {
    throw new Error("Only image uploads are allowed");
  }
  if (input.buffer.length > 3 * 1024 * 1024) {
    throw new Error("Image must be under 3 MB");
  }

  const ext =
    MIME_EXT[mime] ||
    (input.originalName?.split(".").pop()?.toLowerCase() || "bin");
  const id = randomUUID().replace(/-/g, "");
  const fileName = `${id}.${ext}`;

  await mkdir(UPLOAD_ROOT, { recursive: true });
  await writeFile(path.join(UPLOAD_ROOT, fileName), input.buffer);

  // Sidecar metadata for mime lookup on serve
  await writeFile(
    path.join(UPLOAD_ROOT, `${id}.json`),
    JSON.stringify({
      id,
      fileName,
      mimeType: mime,
      size: input.buffer.length,
      originalName: input.originalName || "",
      createdAt: new Date().toISOString(),
    }),
  );

  return {
    id,
    fileName,
    mimeType: mime,
    size: input.buffer.length,
    url: uploadPublicUrl(id),
  };
}

export async function readUpload(id: string): Promise<{
  buffer: Buffer;
  mimeType: string;
  fileName: string;
} | null> {
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) return null;
  try {
    const metaRaw = await readFile(
      path.join(UPLOAD_ROOT, `${id}.json`),
      "utf8",
    );
    const meta = JSON.parse(metaRaw) as {
      fileName: string;
      mimeType: string;
    };
    const buffer = await readFile(path.join(UPLOAD_ROOT, meta.fileName));
    return {
      buffer,
      mimeType: meta.mimeType || "application/octet-stream",
      fileName: meta.fileName,
    };
  } catch {
    return null;
  }
}
