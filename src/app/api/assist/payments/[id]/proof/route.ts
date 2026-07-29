import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { attachPaymentProof } from "@/modules/payment/payment-service";
import { enqueueNotification } from "@/modules/notification/notification-service";
import { FEEDBACK_TO_EMAIL } from "@/lib/config";
import { saveUploadBuffer } from "@/lib/upload-storage";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function isValidProofUrl(v: string) {
  const url = v.trim();
  if (url.startsWith("/api/uploads/") && url.length > 14) return true;
  try {
    // eslint-disable-next-line no-new
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

const jsonSchema = z.object({
  proofUrl: z
    .string()
    .min(8)
    .refine(isValidProofUrl, { message: "Invalid proof URL" }),
  reference: z.string().trim().max(120).optional(),
});

export async function POST(
  request: Request,
  { params }: { params: { id: string } },
) {
  try {
    const session = await getServerSession(authOptions);
    const contentType = request.headers.get("content-type") || "";

    let proofUrl = "";
    let reference: string | undefined;

    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("file");
      const refRaw = form.get("reference");
      reference =
        typeof refRaw === "string" && refRaw.trim()
          ? refRaw.trim().slice(0, 120)
          : undefined;

      if (!(file instanceof File)) {
        return NextResponse.json(
          { error: "Screenshot file is required" },
          { status: 400 },
        );
      }

      const saved = await saveUploadBuffer({
        buffer: Buffer.from(await file.arrayBuffer()),
        mimeType: file.type || "application/octet-stream",
        originalName: file.name,
      });
      proofUrl = saved.url;
    } else {
      const body = await request.json();
      const parsed = jsonSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Invalid input" },
          { status: 400 },
        );
      }
      proofUrl = parsed.data.proofUrl.trim();
      reference = parsed.data.reference;
    }

    const payment = await attachPaymentProof({
      paymentId: params.id,
      proofUrl,
      reference,
      notifyEmail: session?.user?.email || undefined,
    });

    await enqueueNotification({
      eventType: "payment.needs_review",
      recipient: FEEDBACK_TO_EMAIL,
      subject: "Donation proof awaiting confirmation",
      body: `Payment ${params.id} has proof uploaded and needs admin confirmation.`,
    });

    return NextResponse.json({ payment });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Something went wrong";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
