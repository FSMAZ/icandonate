import { PaymentGateway, PaymentStatus } from "@prisma/client";
import { SUPPORT_BANK } from "@/lib/config";
import { prisma } from "@/lib/prisma";
import type { PaymentProvider, PaymentIntent } from "../payment-provider";

export class BankTransferAdapter implements PaymentProvider {
  readonly gateway = PaymentGateway.BANK_TRANSFER;
  readonly capabilities = {
    supportsProofUpload: true,
    supportsWebhook: false,
    supportsRefund: false,
    supportsRecurring: false,
    supportsCheckoutRedirect: false,
  };

  async createIntent(input: {
    paymentId: string;
    amount: number;
  }): Promise<PaymentIntent> {
    return {
      paymentId: input.paymentId,
      gateway: this.gateway,
      amount: input.amount,
      status: PaymentStatus.AWAITING_PROOF,
      instructions: {
        title: "Bank transfer",
        lines: [
          `Account title: ${SUPPORT_BANK.name}`,
          `IBAN: ${SUPPORT_BANK.iban}`,
          `Branch: ${SUPPORT_BANK.branch}`,
          `Amount: Rs ${input.amount}`,
          "After transfer, upload proof (screenshot or receipt URL) so an admin can confirm.",
        ],
      },
    };
  }

  async attachProof(input: {
    paymentId: string;
    proofUrl: string;
    reference?: string;
  }): Promise<void> {
    await prisma.payment.update({
      where: { id: input.paymentId },
      data: {
        proofUrl: input.proofUrl.trim(),
        reference: input.reference?.trim() || "",
        status: PaymentStatus.UNDER_REVIEW,
      },
    });
  }
}

export const bankTransferProvider = new BankTransferAdapter();
