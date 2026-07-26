import { PaymentGateway } from "@prisma/client";
import type { PaymentProvider } from "./payment-provider";
import { bankTransferProvider } from "./adapters/bank-transfer";
import { jazzCashProvider } from "./adapters/jazzcash";
import { easyPaisaProvider } from "./adapters/easypaisa";
import { stripeProvider } from "./adapters/stripe";
import { payFastProvider } from "./adapters/payfast";

const providers = new Map<PaymentGateway, PaymentProvider>();

function bootstrap() {
  if (providers.size > 0) return;
  for (const p of [
    bankTransferProvider,
    jazzCashProvider,
    easyPaisaProvider,
    stripeProvider,
    payFastProvider,
  ]) {
    providers.set(p.gateway, p);
  }
}

/** Register or replace a payment provider (future gateways). */
export function registerPaymentProvider(provider: PaymentProvider) {
  bootstrap();
  providers.set(provider.gateway, provider);
}

export function getPaymentProvider(gateway: PaymentGateway): PaymentProvider {
  bootstrap();
  const provider = providers.get(gateway);
  if (!provider) {
    throw new Error(`No payment provider registered for ${gateway}`);
  }
  return provider;
}

export function listPaymentProviders() {
  bootstrap();
  return Array.from(providers.values()).map((p) => ({
    gateway: p.gateway,
    capabilities: p.capabilities,
  }));
}

export function resolveGateway(raw?: PaymentGateway | string): PaymentGateway {
  bootstrap();
  if (!raw) return PaymentGateway.BANK_TRANSFER;
  const upper = String(raw).toUpperCase();
  if ((Object.values(PaymentGateway) as string[]).includes(upper)) {
    return upper as PaymentGateway;
  }
  throw new Error(`Unsupported payment gateway: ${raw}`);
}
