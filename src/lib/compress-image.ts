/**
 * Compress images in the browser before upload for faster transfer.
 */
export async function compressImageForUpload(
  file: File,
  opts?: { maxEdge?: number; quality?: number; maxBytes?: number },
): Promise<File> {
  const maxEdge = opts?.maxEdge ?? 1400;
  const maxBytes = opts?.maxBytes ?? 400_000;

  if (!file.type.startsWith("image/")) {
    throw new Error("Please choose an image file");
  }
  if (file.size <= 160_000 && file.type === "image/jpeg") {
    return file;
  }

  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);

    let quality = opts?.quality ?? 0.7;
    let blob: Blob | null = null;

    for (let i = 0; i < 5; i++) {
      blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob((b) => resolve(b), "image/jpeg", quality);
      });
      if (!blob) break;
      if (blob.size <= maxBytes || quality <= 0.45) break;
      quality -= 0.1;
    }

    if (!blob || blob.size >= file.size) return file;

    const base = file.name.replace(/\.[^.]+$/, "") || "proof";
    return new File([blob], `${base}.jpg`, {
      type: "image/jpeg",
      lastModified: Date.now(),
    });
  } finally {
    bitmap.close();
  }
}
