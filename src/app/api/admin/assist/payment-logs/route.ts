import { PaymentGateway } from "@prisma/client";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/modules/shared/infrastructure/require-admin";
import { listPaymentLogs } from "@/modules/donation-engine";
import {
  listFailedPayments,
  listPendingPayments,
} from "@/modules/donation-engine";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  try {
    const url = new URL(request.url);
    const paymentId = url.searchParams.get("paymentId") || undefined;
    const donationId = url.searchParams.get("donationId") || undefined;
    const gatewayRaw = url.searchParams.get("gateway");
    const gateway =
      gatewayRaw &&
      (Object.values(PaymentGateway) as string[]).includes(gatewayRaw)
        ? (gatewayRaw as PaymentGateway)
        : undefined;

    const [logs, pending, failed] = await Promise.all([
      listPaymentLogs({ paymentId, donationId, gateway, take: 100 }),
      listPendingPayments(40),
      listFailedPayments(40),
    ]);

    return NextResponse.json({ logs, pending, failed });
  } catch (e) {
    console.error("Payment logs:", e);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
