import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { attachPaymentProof } from "@/modules/payment/payment-service";
import { enqueueNotification } from "@/modules/notification/notification-service";
import { FEEDBACK_TO_EMAIL } from "@/lib/config";

export const dynamic = "force-dynamic";

const schema = z.object({
  proofUrl: z.string().url(),
  reference: z.string().trim().max(120).optional(),
});

export async function POST(
  request: Request,
  { params }: { params: { id: string } },
) {
  try {
    const session = await getServerSession(authOptions);
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 },
      );
    }

    const payment = await attachPaymentProof({
      paymentId: params.id,
      proofUrl: parsed.data.proofUrl,
      reference: parsed.data.reference,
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
