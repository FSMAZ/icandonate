import { NextResponse } from "next/server";
import { processProviderWebhook } from "@/modules/donation-engine";

export const dynamic = "force-dynamic";

/** Provider-independent webhook endpoint: /api/webhooks/payments/stripe etc. */
export async function POST(
  request: Request,
  { params }: { params: { gateway: string } },
) {
  try {
    const rawBody = await request.text();
    const result = await processProviderWebhook({
      gateway: params.gateway,
      headers: request.headers,
      rawBody,
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Webhook failed";
    console.error("Payment webhook:", params.gateway, msg);
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
