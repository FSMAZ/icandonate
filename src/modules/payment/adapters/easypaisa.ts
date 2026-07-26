import { PaymentGateway, PaymentStatus } from "@prisma/client";
import type {
  NormalizedWebhookEvent,
  PaymentIntent,
  PaymentProvider,
} from "../payment-provider";

export class EasyPaisaAdapter implements PaymentProvider {
  readonly gateway = PaymentGateway.EASYPAISA;
  readonly capabilities = {
    supportsProofUpload: false,
    supportsWebhook: true,
    supportsRefund: true,
    supportsRecurring: false,
    supportsCheckoutRedirect: true,
  };

  private get configured() {
    return Boolean(process.env.EASYPAISA_STORE_ID);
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
          title: "EasyPaisa",
          lines: [
            "EasyPaisa is registered but not configured.",
            "Set EASYPAISA_STORE_ID to enable checkout.",
          ],
        },
      };
    }
    return {
      paymentId: input.paymentId,
      gateway: this.gateway,
      amount: input.amount,
      status: PaymentStatus.PENDING,
      externalId: `EP-${input.paymentId}`,
      checkoutUrl: `/api/payments/redirect/easypaisa?paymentId=${input.paymentId}`,
    };
  }

  async parseWebhook(input: {
    headers: Headers;
    rawBody: string;
  }): Promise<NormalizedWebhookEvent> {
    const body = JSON.parse(input.rawBody || "{}") as Record<string, unknown>;
    const externalEventId = String(
      body.transactionId || body.externalEventId || `ep-${Date.now()}`,
    );
    const outcome =
      body.status === "success" || body.status === "PAID"
        ? "succeeded"
        : body.status === "failed" || body.status === "FAILED"
          ? "failed"
          : "ignored";
    return {
      externalEventId,
      eventType: String(body.eventType || "easypaisa.payment"),
      paymentExternalId: String(body.transactionId || ""),
      paymentId: body.paymentId ? String(body.paymentId) : undefined,
      amount: body.amount ? Number(body.amount) : undefined,
      outcome,
      raw: body,
    };
  }

  async initiateRefund(input: { paymentId: string; amount: number }) {
    return {
      externalId: `EP-REF-${input.paymentId}`,
      status: "processing" as const,
    };
  }
}

export const easyPaisaProvider = new EasyPaisaAdapter();
