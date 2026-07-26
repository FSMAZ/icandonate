import { PaymentGateway, PaymentStatus } from "@prisma/client";
import type {
  NormalizedWebhookEvent,
  PaymentIntent,
  PaymentProvider,
} from "../payment-provider";

export class PayFastAdapter implements PaymentProvider {
  readonly gateway = PaymentGateway.PAYFAST;
  readonly capabilities = {
    supportsProofUpload: false,
    supportsWebhook: true,
    supportsRefund: true,
    supportsRecurring: true,
    supportsCheckoutRedirect: true,
  };

  private get configured() {
    return Boolean(process.env.PAYFAST_MERCHANT_ID);
  }

  async createIntent(input: {
    paymentId: string;
    amount: number;
  }): Promise<PaymentIntent> {
    if (!this.configured) {
      return {
        paymentId: input.paymentId,
        gateway: this.gateway,
        amount: input.amount,
        status: PaymentStatus.PENDING,
        instructions: {
          title: "PayFast",
          lines: [
            "PayFast is registered but not configured.",
            "Set PAYFAST_MERCHANT_ID to enable checkout.",
          ],
        },
      };
    }
    return {
      paymentId: input.paymentId,
      gateway: this.gateway,
      amount: input.amount,
      status: PaymentStatus.PENDING,
      externalId: `PF-${input.paymentId}`,
      checkoutUrl: `/api/payments/redirect/payfast?paymentId=${input.paymentId}`,
    };
  }

  async parseWebhook(input: {
    headers: Headers;
    rawBody: string;
  }): Promise<NormalizedWebhookEvent> {
    const body = JSON.parse(input.rawBody || "{}") as Record<string, unknown>;
    const externalEventId = String(
      body.pf_payment_id || body.externalEventId || `pf-${Date.now()}`,
    );
    const outcome =
      body.payment_status === "COMPLETE" || body.status === "success"
        ? "succeeded"
        : body.payment_status === "FAILED" || body.status === "failed"
          ? "failed"
          : "ignored";
    return {
      externalEventId,
      eventType: String(body.eventType || "payfast.itn"),
      paymentExternalId: String(body.pf_payment_id || ""),
      paymentId: body.m_payment_id ? String(body.m_payment_id) : undefined,
      amount: body.amount_gross ? Number(body.amount_gross) : undefined,
      outcome,
      raw: body,
    };
  }

  async initiateRefund(input: { paymentId: string; amount: number }) {
    return {
      externalId: `PF-REF-${input.paymentId}`,
      status: "processing" as const,
    };
  }
}

export const payFastProvider = new PayFastAdapter();
