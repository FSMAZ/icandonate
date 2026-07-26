import {
  DonationStatus,
  PaymentStatus,
  ReceiptStatus,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getAssistAdminStats } from "@/modules/admin/admin-stats";

export async function listAdminReceipts(take = 50) {
  const receipts = await prisma.receipt.findMany({
    where: { status: ReceiptStatus.ISSUED },
    orderBy: { issuedAt: "desc" },
    take,
    include: {
      donation: {
        select: {
          id: true,
          donorName: true,
          isAnonymous: true,
          campaignId: true,
          campaign: { select: { id: true, title: true, type: true } },
        },
      },
      payment: { select: { id: true, gateway: true, status: true } },
    },
  });

  const schoolDisb = await prisma.schoolDisbursement.findMany({
    where: { receiptUrl: { not: "" } },
    orderBy: { updatedAt: "desc" },
    take: 30,
    include: {
      campaign: { select: { id: true, title: true, type: true } },
    },
  });

  return {
    donationReceipts: receipts.map((r) => ({
      ...r,
      donorName: r.donation.isAnonymous
        ? "Anonymous"
        : r.donation.donorName,
    })),
    disbursementReceipts: schoolDisb.map((d) => ({
      id: d.id,
      kind: "SCHOOL_DISBURSEMENT",
      amount: d.amount,
      pdfUrl: d.receiptUrl,
      issuedAt: d.updatedAt,
      campaign: d.campaign,
    })),
  };
}

export async function listAdminHospitals() {
  return prisma.hospital.findMany({
    orderBy: { name: "asc" },
    include: {
      area: { select: { id: true, name: true, town: true } },
      _count: { select: { campaigns: true } },
    },
  });
}

export async function upsertAdminHospital(input: {
  id?: string;
  name: string;
  address?: string;
  phone?: string;
  city?: string;
  areaId?: string | null;
  isActive?: boolean;
}) {
  const data = {
    name: input.name.trim(),
    address: input.address?.trim() || "",
    phone: input.phone?.trim() || "",
    city: input.city?.trim() || "Karachi",
    areaId: input.areaId || null,
    isActive: input.isActive ?? true,
  };
  if (!data.name) throw new Error("Name is required");

  if (input.id) {
    return prisma.hospital.update({ where: { id: input.id }, data });
  }
  return prisma.hospital.create({ data });
}

export async function listAdminBeneficiaries() {
  return prisma.beneficiary.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      area: { select: { id: true, name: true } },
      campaigns: {
        select: { id: true, title: true, type: true, status: true },
        take: 5,
        orderBy: { createdAt: "desc" },
      },
      _count: { select: { campaigns: true } },
    },
  });
}

export async function listAdminDonors() {
  const donations = await prisma.donation.findMany({
    where: {
      status: {
        in: [DonationStatus.CONFIRMED, DonationStatus.PARTIAL],
      },
    },
    select: {
      donorId: true,
      donorName: true,
      donorEmail: true,
      isAnonymous: true,
      amountPaid: true,
      amount: true,
      createdAt: true,
      campaign: { select: { id: true, title: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 500,
  });

  type Agg = {
    key: string;
    name: string;
    email: string;
    donorId: string | null;
    totalAmount: number;
    giftCount: number;
    lastGiftAt: Date;
    campaigns: { id: string; title: string }[];
  };

  const map = new Map<string, Agg>();
  for (const d of donations) {
    const key =
      d.donorId ||
      d.donorEmail?.toLowerCase() ||
      `${d.donorName}|anon:${d.isAnonymous}`;
    const existing = map.get(key);
    const amount = d.amountPaid || d.amount;
    if (!existing) {
      map.set(key, {
        key,
        name: d.isAnonymous ? "Anonymous" : d.donorName || "Donor",
        email: d.isAnonymous ? "" : d.donorEmail || "",
        donorId: d.donorId,
        totalAmount: amount,
        giftCount: 1,
        lastGiftAt: d.createdAt,
        campaigns: d.campaign ? [d.campaign] : [],
      });
    } else {
      existing.totalAmount += amount;
      existing.giftCount += 1;
      if (d.createdAt > existing.lastGiftAt) existing.lastGiftAt = d.createdAt;
      if (
        d.campaign &&
        !existing.campaigns.some((c) => c.id === d.campaign.id)
      ) {
        existing.campaigns.push(d.campaign);
      }
    }
  }

  return Array.from(map.values()).sort(
    (a, b) => b.totalAmount - a.totalAmount,
  );
}

export async function listAdminAuditLogs(take = 80, skip = 0) {
  const [total, logs] = await Promise.all([
    prisma.auditLog.count(),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take,
      skip,
      include: {
        actor: { select: { id: true, name: true, email: true } },
      },
    }),
  ]);
  return { logs, total, take, skip };
}

export async function listAdminListings(status?: string) {
  return prisma.listing.findMany({
    where: status ? { status } : undefined,
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      user: { select: { id: true, name: true, email: true } },
      schoolRef: { select: { id: true, name: true } },
      _count: { select: { messages: true, views: true } },
    },
  });
}

export async function updateListingStatus(id: string, status: string) {
  const allowed = ["active", "closed", "expired", "draft"];
  if (!allowed.includes(status)) throw new Error("Invalid status");
  return prisma.listing.update({
    where: { id },
    data: { status },
  });
}

export async function getAdminReports() {
  const stats = await getAssistAdminStats();
  const [byType, pendingPayments, listingsActive, schoolsPending, hospitals] =
    await Promise.all([
      prisma.campaign.groupBy({ by: ["type"], _count: true }),
      prisma.payment.count({
        where: { status: PaymentStatus.UNDER_REVIEW },
      }),
      prisma.listing.count({ where: { status: "active" } }),
      prisma.school.count({ where: { status: "PENDING" } }),
      prisma.hospital.count({ where: { isActive: true } }),
    ]);

  return {
    ...stats,
    campaignsByType: Object.fromEntries(
      byType.map((r) => [r.type, r._count]),
    ),
    pendingPayments,
    listingsActive,
    schoolsPending,
    activeHospitals: hospitals,
  };
}

export async function listAdminSchools(pendingOnly?: boolean) {
  return prisma.school.findMany({
    where: pendingOnly ? { status: "PENDING" } : undefined,
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      area: { select: { id: true, name: true, district: true, town: true } },
      submittedBy: { select: { id: true, name: true, email: true } },
      _count: { select: { campaigns: true } },
    },
  });
}
