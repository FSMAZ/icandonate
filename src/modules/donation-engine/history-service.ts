import { PaymentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

/** Donor-facing transaction history across all campaigns. */
export async function getDonorTransactionHistory(input: {
  donorId?: string;
  donorEmail?: string;
  take?: number;
}) {
  if (!input.donorId && !input.donorEmail) {
    throw new Error("donorId or donorEmail required");
  }

  return prisma.donation.findMany({
    where: {
      OR: [
        ...(input.donorId ? [{ donorId: input.donorId }] : []),
        ...(input.donorEmail ? [{ donorEmail: input.donorEmail }] : []),
      ],
    },
    orderBy: { createdAt: "desc" },
    take: input.take ?? 50,
    include: {
      campaign: {
        select: { id: true, title: true, slug: true, type: true, status: true },
      },
      payments: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          gateway: true,
          amount: true,
          status: true,
          failureMessage: true,
          confirmedAt: true,
          failedAt: true,
          createdAt: true,
        },
      },
      receipts: {
        select: {
          id: true,
          kind: true,
          receiptNo: true,
          amount: true,
          taxYear: true,
          issuedAt: true,
        },
      },
      refunds: {
        select: {
          id: true,
          amount: true,
          status: true,
          createdAt: true,
          completedAt: true,
        },
      },
    },
  });
}

export async function listPendingPayments(take = 50) {
  return prisma.payment.findMany({
    where: {
      status: {
        in: [
          PaymentStatus.PENDING,
          PaymentStatus.CREATED,
          PaymentStatus.AWAITING_PROOF,
          PaymentStatus.UNDER_REVIEW,
        ],
      },
    },
    orderBy: { createdAt: "asc" },
    take,
    include: {
      donation: {
        include: {
          campaign: {
            select: { id: true, title: true, slug: true, type: true },
          },
        },
      },
    },
  });
}

export async function listFailedPayments(take = 50) {
  return prisma.payment.findMany({
    where: { status: PaymentStatus.FAILED },
    orderBy: { failedAt: "desc" },
    take,
    include: {
      donation: {
        include: {
          campaign: {
            select: { id: true, title: true, slug: true, type: true },
          },
        },
      },
    },
  });
}
