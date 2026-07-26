import type { PaymentGateway, PaymentStatus } from "@prisma/client";

export type PaymentIntent = {
  paymentId: string;
  gateway: PaymentGateway;
  amount: number;
  /** Hosted checkout URL when provider supports redirects */
  checkoutUrl?: string;
  externalId?: string;
  instructions?: {
    title: string;
    lines: string[];
  };
  /** Initial status after intent creation */
  status?: PaymentStatus;
  providerPayload?: Record<string, unknown>;
};

export type ProviderCapabilities = {
  supportsProofUpload: boolean;
  supportsWebhook: boolean;
  supportsRefund: boolean;
  supportsRecurring: boolean;
  supportsCheckoutRedirect: boolean;
};

export type NormalizedWebhookEvent = {
  externalEventId: string;
  eventType: string;
  paymentExternalId?: string;
  paymentId?: string;
  amount?: number;
  outcome: "pending" | "succeeded" | "failed" | "refunded" | "ignored";
  failureCode?: string;
  failureMessage?: string;
  raw: unknown;
};

export interface PaymentProvider {
  readonly gateway: PaymentGateway;
  readonly capabilities: ProviderCapabilities;
  createIntent(input: {
    paymentId: string;
    amount: number;
    currency?: string;
    metadata?: Record<string, string>;
  }): Promise<PaymentIntent>;
  attachProof?(input: {
    paymentId: string;
    proofUrl: string;
    reference?: string;
  }): Promise<void>;
  parseWebhook?(input: {
    headers: Headers;
    rawBody: string;
  }): Promise<NormalizedWebhookEvent>;
  initiateRefund?(input: {
    paymentId: string;
    amount: number;
    reason?: string;
    externalId?: string;
  }): Promise<{ externalId: string; status: "processing" | "completed" }>;
}
