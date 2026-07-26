import {
  CampaignStatus,
  DonationStatus,
  PaymentStatus,
  RefundStatus,
  TimelineEventType,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getPaymentProvider } from "@/modules/payment/registry";
import { logPaymentEvent } from "./payment-log";
import { writeAuditLog } from "@/modules/shared/application/audit";

export async function requestRefund(input: {
  paymentId: string;
  amount?: number;
  reason?: string;
  requestedById?: string | null;
}) {
  const payment = await prisma.payment.findUnique({
    where: { id: input.paymentId },
    include: { donation: true },
  });
  if (!payment) throw new Error("Payment not found");
  if (payment.status !== PaymentStatus.CONFIRMED) {
    throw new Error("Only confirmed payments can be refunded");
  }

  const amount = input.amount ?? payment.amount;
  if (amount <= 0 || amount > payment.amount) {
    throw new Error("Invalid refund amount");
  }

  const existing = await prisma.refund.findFirst({
    where: {
      paymentId: payment.id,
      status: {
        in: [
          RefundStatus.REQUESTED,
          RefundStatus.APPROVED,
          RefundStatus.PROCESSING,
          RefundStatus.COMPLETED,
        ],
      },
    },
  });
  if (existing?.status === RefundStatus.COMPLETED) {
    throw new Error("Payment already refunded");
  }
  if (
    existing &&
    (existing.status === RefundStatus.REQUESTED ||
      existing.status === RefundStatus.APPROVED ||
      existing.status === RefundStatus.PROCESSING)
  ) {
    throw new Error("A refund is already in progress");
  }

  const refund = await prisma.refund.create({
    data: {
      paymentId: payment.id,
      donationId: payment.donationId,
      amount,
      reason: input.reason?.trim() || "",
      status: RefundStatus.REQUESTED,
      requestedById: input.requestedById || null,
    },
  });

  await logPaymentEvent({
    paymentId: payment.id,
    donationId: payment.donationId,
    gateway: payment.gateway,
    event: "refund.requested",
    message: `Refund requested for Rs ${amount}`,
  });

  return refund;
}

/** Admin approves and processes refund through the provider when supported. */
export async function processRefund(input: {
  refundId: string;
  adminId: string;
  approve: boolean;
}) {
  const refund = await prisma.refund.findUnique({
    where: { id: input.refundId },
    include: { payment: { include: { donation: true } } },
  });
  if (!refund) throw new Error("Refund not found");
  if (refund.status !== RefundStatus.REQUESTED) {
    throw new Error(`Refund cannot be processed from status ${refund.status}`);
  }

  if (!input.approve) {
    const rejected = await prisma.refund.update({
      where: { id: refund.id },
      data: {
        status: RefundStatus.REJECTED,
        processedById: input.adminId,
      },
    });
    await logPaymentEvent({
      paymentId: refund.paymentId,
      donationId: refund.donationId,
      gateway: refund.payment.gateway,
      event: "refund.rejected",
      message: "Refund rejected by admin",
    });
    return rejected;
  }

  await prisma.refund.update({
    where: { id: refund.id },
    data: {
      status: RefundStatus.PROCESSING,
      processedById: input.adminId,
    },
  });

  const provider = getPaymentProvider(refund.payment.gateway);
  let externalId = "";
  if (provider.capabilities.supportsRefund && provider.initiateRefund) {
    const result = await provider.initiateRefund({
      paymentId: refund.paymentId,
      amount: refund.amount,
      reason: refund.reason,
      externalId: refund.payment.externalId,
    });
    externalId = result.externalId;
  }

  const completed = await prisma.$transaction(async (tx) => {
    const row = await tx.refund.update({
      where: { id: refund.id },
      data: {
        status: RefundStatus.COMPLETED,
        externalId,
        completedAt: new Date(),
        processedById: input.adminId,
      },
    });

    await tx.payment.update({
      where: { id: refund.paymentId },
      data: { status: PaymentStatus.REFUNDED },
    });

    const donation = await tx.donation.update({
      where: { id: refund.donationId },
      data: {
        amountPaid: { decrement: refund.amount },
        status: DonationStatus.REFUNDED,
      },
    });

    const campaign = await tx.campaign.update({
      where: { id: donation.campaignId },
      data: {
        raisedAmount: { decrement: refund.amount },
        timeline: {
          create: {
            eventType: TimelineEventType.NOTE,
            title: "Donation refunded",
            body: `Rs ${refund.amount.toLocaleString()} refunded.`,
          },
        },
      },
    });

    if (
      campaign.status === CampaignStatus.FUNDED &&
      campaign.raisedAmount < campaign.goalAmount
    ) {
      await tx.campaign.update({
        where: { id: campaign.id },
        data: { status: CampaignStatus.PUBLISHED, fundedAt: null },
      });
    }

    return row;
  });

  await logPaymentEvent({
    paymentId: refund.paymentId,
    donationId: refund.donationId,
    gateway: refund.payment.gateway,
    event: "refund.completed",
    message: `Refund completed for Rs ${refund.amount}`,
  });

  await writeAuditLog({
    entityType: "PAYMENT",
    entityId: refund.paymentId,
    action: "refund.completed",
    actorId: input.adminId,
    after: { refundId: refund.id, amount: refund.amount },
  });

  return completed;
}
