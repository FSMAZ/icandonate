import { PaymentGateway, PaymentStatus } from "@prisma/client";
import type {
  NormalizedWebhookEvent,
  PaymentIntent,
  PaymentProvider,
} from "../payment-provider";

export class StripeAdapter implements PaymentProvider {
  readonly gateway = PaymentGateway.STRIPE;
  readonly capabilities = {
    supportsProofUpload: false,
    supportsWebhook: true,
    supportsRefund: true,
    supportsRecurring: true,
    supportsCheckoutRedirect: true,
  };

  private get configured() {
    return Boolean(process.env.STRIPE_SECRET_KEY);
  }

  async createIntent(input: {
    paymentId: string;
    amount: number;
    currency?: string;
  }): Promise<PaymentIntent> {
    if (!this.configured) {
      return {
        paymentId: input.paymentId,
        gateway: this.gateway,
        amount: input.amount,
        status: PaymentStatus.PENDING,
        instructions: {
          title: "Stripe",
          lines: [
            "Stripe is registered but not configured.",
            "Set STRIPE_SECRET_KEY to enable Checkout / PaymentIntents.",
          ],
        },
      };
    }
    return {
      paymentId: input.paymentId,
      gateway: this.gateway,
      amount: input.amount,
      status: PaymentStatus.PENDING,
      externalId: `pi_stub_${input.paymentId}`,
      checkoutUrl: `/api/payments/redirect/stripe?paymentId=${input.paymentId}`,
      providerPayload: { currency: input.currency || "pkr" },
    };
  }

  async parseWebhook(input: {
    headers: Headers;
    rawBody: string;
  }): Promise<NormalizedWebhookEvent> {
    const body = JSON.parse(input.rawBody || "{}") as {
      id?: string;
      type?: string;
      data?: { object?: { id?: string; metadata?: { paymentId?: string }; amount?: number; amount_received?: number } };
    };
    const obj = body.data?.object;
    const type = body.type || "stripe.event";
    let outcome: NormalizedWebhookEvent["outcome"] = "ignored";
    if (type.includes("succeeded") || type === "checkout.session.completed") {
      outcome = "succeeded";
    } else if (type.includes("failed") || type.includes("payment_failed")) {
      outcome = "failed";
    } else if (type.includes("refund")) {
      outcome = "refunded";
    }
    return {
      externalEventId: String(body.id || `stripe-${Date.now()}`),
      eventType: type,
      paymentExternalId: obj?.id,
      paymentId: obj?.metadata?.paymentId,
      amount: obj?.amount_received ?? obj?.amount,
      outcome,
      raw: body,
    };
  }

  async initiateRefund(input: { paymentId: string; amount: number }) {
    return {
      externalId: `re_stub_${input.paymentId}`,
      status: "processing" as const,
    };
  }
}

export const stripeProvider = new StripeAdapter();
