import { NextResponse } from "next/server";
import { requireAdmin } from "@/modules/shared/infrastructure/require-admin";
import { confirmPayment } from "@/modules/payment/payment-service";
import { enqueueNotification } from "@/modules/notification/notification-service";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function POST(
  _request: Request,
  { params }: { params: { id: string } },
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  try {
    const payment = await confirmPayment({
      paymentId: params.id,
      adminId: auth.user.id,
    });

    const full = await prisma.payment.findUnique({
      where: { id: params.id },
      include: {
        donation: {
          include: {
            campaign: true,
            donor: { select: { email: true } },
          },
        },
      },
    });

    const email =
      full?.donation.donorEmail || full?.donation.donor?.email || "";
    if (email) {
      await enqueueNotification({
        eventType: "payment.confirmed",
        recipient: email,
        subject: "Donation confirmed - thank you",
        body: `Your donation of Rs ${full?.amount} toward “${full?.donation.campaign.title}” was confirmed.`,
      });
    }

    return NextResponse.json({ payment });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Something went wrong";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
