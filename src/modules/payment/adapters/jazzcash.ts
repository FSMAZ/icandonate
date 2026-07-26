import { PaymentGateway, PaymentStatus } from "@prisma/client";
import type {
  NormalizedWebhookEvent,
  PaymentIntent,
  PaymentProvider,
} from "../payment-provider";

/**
 * JazzCash adapter — wire credentials via env when ready.
 * Interface is production-shaped; createIntent returns a pending checkout stub.
 */
export class JazzCashAdapter implements PaymentProvider {
  readonly gateway = PaymentGateway.JAZZCASH;
  readonly capabilities = {
    supportsProofUpload: false,
    supportsWebhook: true,
    supportsRefund: true,
    supportsRecurring: false,
    supportsCheckoutRedirect: true,
  };

  private get configured() {
    return Boolean(process.env.JAZZCASH_MERCHANT_ID);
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
          title: "JazzCash",
          lines: [
            "JazzCash is registered but not configured in this environment.",
            "Set JAZZCASH_MERCHANT_ID (and related secrets) to enable checkout.",
          ],
        },
      };
    }
    const externalId = `JC-${input.paymentId}`;
    return {
      paymentId: input.paymentId,
      gateway: this.gateway,
      amount: input.amount,
      status: PaymentStatus.PENDING,
      externalId,
      checkoutUrl: `/api/payments/redirect/jazzcash?paymentId=${input.paymentId}`,
      providerPayload: { stub: true },
    };
  }

  async parseWebhook(input: {
    headers: Headers;
    rawBody: string;
  }): Promise<NormalizedWebhookEvent> {
    const body = JSON.parse(input.rawBody || "{}") as Record<string, unknown>;
    const externalEventId = String(
      body.txnRef || body.externalEventId || `jc-${Date.now()}`,
    );
    const outcome =
      body.status === "success" || body.status === "succeeded"
        ? "succeeded"
        : body.status === "failed"
          ? "failed"
          : "ignored";
    return {
      externalEventId,
      eventType: String(body.eventType || "jazzcash.payment"),
      paymentExternalId: String(body.txnRef || ""),
      paymentId: body.paymentId ? String(body.paymentId) : undefined,
      amount: body.amount ? Number(body.amount) : undefined,
      outcome,
      raw: body,
      failureMessage:
        outcome === "failed" ? String(body.message || "JazzCash failed") : undefined,
    };
  }

  async initiateRefund(input: {
    paymentId: string;
    amount: number;
  }) {
    return {
      externalId: `JC-REF-${input.paymentId}`,
      status: "processing" as const,
    };
  }
}

export const jazzCashProvider = new JazzCashAdapter();
