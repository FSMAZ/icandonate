import {
  CampaignStatus,
  DonationStatus,
  PaymentGateway,
  PaymentLogLevel,
  PaymentStatus,
  TimelineEventType,
  type Prisma,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  getPaymentProvider,
  listPaymentProviders,
  registerPaymentProvider,
} from "./registry";
import { enqueueNotification } from "@/modules/notification/notification-service";
import { writeAuditLog } from "@/modules/shared/application/audit";
import { logPaymentEvent } from "@/modules/donation-engine/payment-log";
import {
  issueDonationReceipt,
  issueTaxReceipt,
} from "@/modules/donation-engine/receipt-service";

export { registerPaymentProvider };

export async function createPaymentForDonation(input: {
  donationId: string;
  amount: number;
  gateway?: PaymentGateway;
  currency?: string;
  metadata?: Record<string, string>;
}) {
  const gateway = input.gateway || PaymentGateway.BANK_TRANSFER;
  const provider = getPaymentProvider(gateway);

  const payment = await prisma.payment.create({
    data: {
      donationId: input.donationId,
      gateway,
      amount: input.amount,
      status: PaymentStatus.CREATED,
    },
  });

  try {
    const intent = await provider.createIntent({
      paymentId: payment.id,
      amount: input.amount,
      currency: input.currency,
      metadata: { ...input.metadata, donationId: input.donationId },
    });

    const updated = await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: intent.status || PaymentStatus.PENDING,
        externalId: intent.externalId || "",
        checkoutUrl: intent.checkoutUrl || "",
        providerPayload: (intent.providerPayload ||
          undefined) as Prisma.InputJsonValue | undefined,
      },
    });

    await logPaymentEvent({
      paymentId: payment.id,
      donationId: input.donationId,
      gateway,
      event: "payment.intent_created",
      message: `Intent created via ${gateway}`,
      payload: {
        checkoutUrl: intent.checkoutUrl || null,
        externalId: intent.externalId || null,
      },
    });

    return { payment: updated, intent, provider };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Intent creation failed";
    await markPaymentFailed({
      paymentId: payment.id,
      failureCode: "INTENT_FAILED",
      failureMessage: message,
    });
    throw e;
  }
}

export async function attachPaymentProof(input: {
  paymentId: string;
  proofUrl: string;
  reference?: string;
  notifyEmail?: string;
}) {
  const payment = await prisma.payment.findUnique({
    where: { id: input.paymentId },
    include: { donation: { include: { campaign: true } } },
  });
  if (!payment) throw new Error("Payment not found");
  if (payment.status === PaymentStatus.CONFIRMED) {
    throw new Error("Payment already confirmed");
  }

  const provider = getPaymentProvider(payment.gateway);
  if (!provider.capabilities.supportsProofUpload || !provider.attachProof) {
    throw new Error(`${payment.gateway} does not accept manual proof upload`);
  }

  await provider.attachProof({
    paymentId: payment.id,
    proofUrl: input.proofUrl,
    reference: input.reference,
  });

  await logPaymentEvent({
    paymentId: payment.id,
    donationId: payment.donationId,
    gateway: payment.gateway,
    event: "payment.proof_attached",
    message: "Proof uploaded for review",
  });

  if (input.notifyEmail) {
    await enqueueNotification({
      eventType: "payment.under_review",
      recipient: input.notifyEmail,
      subject: "Donation proof received — under review",
      body: `We received your transfer proof for Rs ${payment.amount} toward “${payment.donation.campaign.title}”. An admin will confirm shortly.`,
    });
  }

  return prisma.payment.findUnique({ where: { id: payment.id } });
}

/** Shared success path for admin confirm + provider webhooks. */
export async function applyPaymentSucceeded(input: {
  paymentId: string;
  adminId?: string;
  externalId?: string;
  source?: string;
}) {
  const result = await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { id: input.paymentId },
      include: { donation: { include: { campaign: true } } },
    });
    if (!payment) throw new Error("Payment not found");
    if (payment.status === PaymentStatus.CONFIRMED) return payment;

    await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: PaymentStatus.CONFIRMED,
        confirmedById: input.adminId || null,
        confirmedAt: new Date(),
        ...(input.externalId ? { externalId: input.externalId } : {}),
      },
    });

    const amountPaid = payment.donation.amountPaid + payment.amount;
    const donationStatus =
      amountPaid >= payment.donation.amount
        ? DonationStatus.CONFIRMED
        : DonationStatus.PARTIAL;

    await tx.donation.update({
      where: { id: payment.donationId },
      data: { amountPaid, status: donationStatus },
    });

    const campaign = await tx.campaign.update({
      where: { id: payment.donation.campaignId },
      data: {
        raisedAmount: { increment: payment.amount },
        timeline: {
          create: {
            eventType: TimelineEventType.DONATION_RECEIVED,
            title: "Donation received",
            body: `Rs ${payment.amount} confirmed${input.source ? ` (${input.source})` : ""}.`,
          },
        },
      },
    });

    if (campaign.raisedAmount >= campaign.goalAmount) {
      await tx.campaign.update({
        where: { id: campaign.id },
        data: {
          status: CampaignStatus.FUNDED,
          fundedAt: new Date(),
          timeline: {
            create: {
              eventType: TimelineEventType.FUNDED,
              title: "Goal reached",
              body: "Campaign funded.",
            },
          },
        },
      });
    }

    return payment;
  });

  await issueDonationReceipt({
    donationId: result.donationId,
    paymentId: result.id,
    amount: result.amount,
  });

  const donation = await prisma.donation.findUnique({
    where: { id: result.donationId },
  });
  if (donation && !donation.isAnonymous) {
    try {
      await issueTaxReceipt({
        donationId: donation.id,
        paymentId: result.id,
        amount: result.amount,
      });
    } catch {
      // tax receipt optional if donor incomplete
    }
  }

  await logPaymentEvent({
    paymentId: result.id,
    donationId: result.donationId,
    gateway: result.gateway,
    event: "payment.confirmed",
    message: `Payment confirmed via ${input.source || "manual"}`,
  });

  if (input.adminId) {
    await writeAuditLog({
      entityType: "PAYMENT",
      entityId: result.id,
      action: "payment.confirmed",
      actorId: input.adminId,
      after: { amount: result.amount, status: PaymentStatus.CONFIRMED },
    });
  }

  return prisma.payment.findUnique({ where: { id: result.id } });
}

export async function markPaymentFailed(input: {
  paymentId: string;
  failureCode?: string;
  failureMessage?: string;
}) {
  const payment = await prisma.payment.update({
    where: { id: input.paymentId },
    data: {
      status: PaymentStatus.FAILED,
      failureCode: input.failureCode || "",
      failureMessage: input.failureMessage || "Payment failed",
      failedAt: new Date(),
    },
  });

  await prisma.donation.update({
    where: { id: payment.donationId },
    data: { status: DonationStatus.FAILED },
  });

  await logPaymentEvent({
    paymentId: payment.id,
    donationId: payment.donationId,
    gateway: payment.gateway,
    event: "payment.failed",
    level: PaymentLogLevel.ERROR,
    message: input.failureMessage || "Payment failed",
    payload: { failureCode: input.failureCode || null },
  });

  return payment;
}

/** Admin confirms bank / manual payment. */
export async function confirmPayment(input: {
  paymentId: string;
  adminId: string;
}) {
  return applyPaymentSucceeded({
    paymentId: input.paymentId,
    adminId: input.adminId,
    source: "admin",
  });
}

/** List registered providers for UI. */
export function listAvailableGateways() {
  return listPaymentProviders();
}
