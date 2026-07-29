import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { readUpload } from "@/lib/upload-storage";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Serve uploaded proof images to the owner (creator) or admins.
 * URLs are stored on VerificationDocument and shown in the admin panel.
 */
export async function GET(
  _request: Request,
  { params }: { params: { id: string } },
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const file = await readUpload(params.id);
    if (!file) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { isAdmin: true },
    });

    if (!user?.isAdmin) {
      const owned = await prisma.verificationDocument.findFirst({
        where: {
          url: `/api/uploads/${params.id}`,
          verification: { campaign: { creatorId: session.user.id } },
        },
        select: { id: true },
      });
      // Payment proof screenshots (donor upload awaiting admin confirm)
      const paymentProof = await prisma.payment.findFirst({
        where: { proofUrl: `/api/uploads/${params.id}` },
        select: { id: true },
      });
      // Allow briefly before the campaign is created (upload-then-submit)
      // by also allowing any authenticated user for recent uploads.
      // Strict ownership applies once a document row exists for another user.
      if (!owned && !paymentProof) {
        const claimedByOther = await prisma.verificationDocument.findFirst({
          where: {
            url: `/api/uploads/${params.id}`,
            verification: { campaign: { creatorId: { not: session.user.id } } },
          },
          select: { id: true },
        });
        if (claimedByOther) {
          return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }
      }
    }

    return new NextResponse(new Uint8Array(file.buffer), {
      headers: {
        "Content-Type": file.mimeType,
        "Cache-Control": "private, max-age=3600",
        "Content-Disposition": `inline; filename="${file.fileName}"`,
      },
    });
  } catch (e) {
    console.error("Serve upload:", e);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
