import { ReceiptKind, ReceiptStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

function receiptNumber(prefix: string, paymentId: string) {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${paymentId.slice(-4).toUpperCase()}`;
}

export async function issueDonationReceipt(input: {
  donationId: string;
  paymentId: string;
  amount: number;
}) {
  return prisma.receipt.upsert({
    where: {
      paymentId_kind: {
        paymentId: input.paymentId,
        kind: ReceiptKind.DONATION,
      },
    },
    create: {
      donationId: input.donationId,
      paymentId: input.paymentId,
      kind: ReceiptKind.DONATION,
      receiptNo: receiptNumber("RCPT", input.paymentId),
      amount: input.amount,
      status: ReceiptStatus.ISSUED,
      meta: { type: "donation" },
    },
    update: {
      amount: input.amount,
      status: ReceiptStatus.ISSUED,
    },
  });
}

/** Tax receipt for corporate / identified donors (NTN optional). */
export async function issueTaxReceipt(input: {
  donationId: string;
  paymentId: string;
  amount: number;
  taxYear?: number;
}) {
  const donation = await prisma.donation.findUnique({
    where: { id: input.donationId },
  });
  if (!donation) throw new Error("Donation not found");
  if (donation.isAnonymous) {
    throw new Error("Tax receipts require a non-anonymous donor");
  }

  const year = input.taxYear ?? new Date().getFullYear();
  return prisma.receipt.upsert({
    where: {
      paymentId_kind: {
        paymentId: input.paymentId,
        kind: ReceiptKind.TAX,
      },
    },
    create: {
      donationId: input.donationId,
      paymentId: input.paymentId,
      kind: ReceiptKind.TAX,
      receiptNo: receiptNumber("TAX", input.paymentId),
      amount: input.amount,
      taxYear: year,
      status: ReceiptStatus.ISSUED,
      meta: {
        type: "tax",
        donorName: donation.isCorporate
          ? donation.organizationName || donation.donorName
          : donation.donorName,
        donorEmail: donation.donorEmail,
        organizationName: donation.organizationName,
        taxId: donation.taxId,
        isCorporate: donation.isCorporate,
      },
    },
    update: {
      amount: input.amount,
      taxYear: year,
      status: ReceiptStatus.ISSUED,
    },
  });
}

export async function getReceiptById(receiptId: string) {
  return prisma.receipt.findUnique({
    where: { id: receiptId },
    include: {
      donation: {
        include: {
          campaign: {
            select: { id: true, title: true, slug: true, type: true },
          },
        },
      },
      payment: {
        select: {
          id: true,
          gateway: true,
          status: true,
          amount: true,
          confirmedAt: true,
        },
      },
    },
  });
}

export async function listReceiptsForDonor(input: {
  donorId?: string;
  donorEmail?: string;
  kind?: ReceiptKind;
}) {
  return prisma.receipt.findMany({
    where: {
      ...(input.kind ? { kind: input.kind } : {}),
      donation: {
        OR: [
          ...(input.donorId ? [{ donorId: input.donorId }] : []),
          ...(input.donorEmail
            ? [{ donorEmail: input.donorEmail }]
            : []),
        ],
      },
    },
    orderBy: { issuedAt: "desc" },
    include: {
      donation: {
        select: {
          id: true,
          amount: true,
          isCorporate: true,
          organizationName: true,
          campaign: { select: { title: true, slug: true } },
        },
      },
    },
    take: 50,
  });
}
