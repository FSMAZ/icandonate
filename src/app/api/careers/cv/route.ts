import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { saveCvUploadBuffer } from "@/lib/upload-storage";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Login or create an account to apply" },
        { status: 401 },
      );
    }

    const user = await prisma.user.findFirst({
      where: { id: session.user.id, deletedAt: null },
      select: { id: true },
    });
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Upload your CV" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const saved = await saveCvUploadBuffer({
      buffer,
      mimeType: file.type || "application/octet-stream",
      originalName: file.name,
    });

    return NextResponse.json({
      url: saved.url,
      fileName: file.name,
      mimeType: saved.mimeType,
      size: saved.size,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload failed";
    const status =
      message.includes("PDF or Word") || message.includes("under 5 MB")
        ? 400
        : 500;
    if (status === 500) console.error("CV upload error:", error);
    return NextResponse.json({ error: message }, { status });
  }
}
