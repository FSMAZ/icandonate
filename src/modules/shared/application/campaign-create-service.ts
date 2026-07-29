import {
  CampaignStatus,
  CampaignType,
  TimelineEventType,
  VerificationDocumentKind,
  type Prisma,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { uniqueSlug } from "@/modules/shared/domain/slug";
import { writeAuditLog } from "./audit";

export type CreateCampaignInput = {
  type: CampaignType;
  creatorId: string;
  title: string;
  summary?: string;
  story?: string;
  goalAmount: number;
  areaId?: string | null;
  schoolId?: string | null;
  hospitalName?: string | null;
  beneficiaryName: string;
  beneficiaryPhone?: string;
  zakatEligible?: boolean;
  sadaqahEligible?: boolean;
  allowPartialDonations?: boolean;
  allowAnonymousDonations?: boolean;
  allowRecurringDonations?: boolean;
  expiresAt?: Date | null;
  details?: Record<string, unknown>;
  documents?: { kind: string; label?: string; url: string }[];
};

function parseDocKind(raw: string): VerificationDocumentKind {
  const upper = raw.trim().toUpperCase();
  if (upper === "BILL") return VerificationDocumentKind.HOSPITAL_BILL;
  if (upper === "REPORT") return VerificationDocumentKind.MEDICAL_REPORT;
  if (upper === "CHALLAN") return VerificationDocumentKind.FEE_VOUCHER;
  if (upper === "B_FORM" || upper === "BFORM") {
    return VerificationDocumentKind.STUDENT_B_FORM;
  }
  if (upper === "PATIENT_CNIC") return VerificationDocumentKind.CNIC;
  if (
    upper === "MARKSHEET" ||
    upper === "RESULT" ||
    upper === "RESULT_CARD"
  ) {
    return VerificationDocumentKind.RESULT_CARD;
  }
  if (
    (Object.values(VerificationDocumentKind) as string[]).includes(upper)
  ) {
    return upper as VerificationDocumentKind;
  }
  return VerificationDocumentKind.OTHER;
}

export async function createCampaign(input: CreateCampaignInput) {
  const slug = uniqueSlug(input.title);
  const category = await prisma.campaignCategory.findFirst({
    where: { type: input.type, isActive: true },
    orderBy: { sortOrder: "asc" },
  });

  let hospitalId: string | null = null;
  if (input.hospitalName?.trim()) {
    const name = input.hospitalName.trim();
    const existing = await prisma.hospital.findFirst({
      where: { name: { equals: name, mode: "insensitive" } },
    });
    if (existing) {
      hospitalId = existing.id;
    } else {
      const created = await prisma.hospital.create({
        data: { name, areaId: input.areaId || null },
      });
      hospitalId = created.id;
    }
  }

  const beneficiary = await prisma.beneficiary.create({
    data: {
      fullName: input.beneficiaryName.trim(),
      phone: input.beneficiaryPhone?.trim() || "",
      areaId: input.areaId || null,
    },
  });

  const campaign = await prisma.campaign.create({
    data: {
      type: input.type,
      status: CampaignStatus.DRAFT,
      categoryId: category?.id ?? null,
      title: input.title.trim(),
      summary: input.summary?.trim() || "",
      story: input.story?.trim() || "",
      details: (input.details ?? undefined) as Prisma.InputJsonValue | undefined,
      slug,
      goalAmount: input.goalAmount,
      raisedAmount: 0,
      allowPartialDonations:
        input.allowPartialDonations ??
        (input.type === CampaignType.EDUCATION_FEES ? false : true),
      allowAnonymousDonations: input.allowAnonymousDonations ?? true,
      allowRecurringDonations: input.allowRecurringDonations ?? false,
      zakatEligible: input.zakatEligible ?? false,
      sadaqahEligible: input.sadaqahEligible ?? true,
      areaId: input.areaId || null,
      schoolId: input.schoolId || null,
      hospitalId,
      beneficiaryId: beneficiary.id,
      creatorId: input.creatorId,
      expiresAt: input.expiresAt ?? null,
      timeline: {
        create: {
          eventType: TimelineEventType.CREATED,
          title: "Campaign created",
          body: "Draft saved.",
        },
      },
      verification: {
        create: {
          status: "PENDING",
          documents: input.documents?.length
            ? {
                create: input.documents.map((d) => ({
                  kind: parseDocKind(d.kind),
                  label: d.label?.trim() || "",
                  url: d.url.trim(),
                })),
              }
            : undefined,
        },
      },
    },
    include: {
      beneficiary: true,
      hospital: true,
      school: true,
      verification: { include: { documents: true } },
      category: true,
    },
  });

  await writeAuditLog({
    entityType: "CAMPAIGN",
    entityId: campaign.id,
    action: "campaign.created",
    actorId: input.creatorId,
    after: { type: campaign.type, status: campaign.status },
  });

  return campaign;
}

export async function getCampaignForCreator(
  campaignId: string,
  creatorId: string,
) {
  return prisma.campaign.findFirst({
    where: { id: campaignId, creatorId },
    include: {
      beneficiary: true,
      hospital: true,
      school: true,
      category: true,
      verification: { include: { documents: true } },
      timeline: { orderBy: { createdAt: "desc" }, take: 20 },
    },
  });
}

export async function listCampaignsForCreator(
  creatorId: string,
  type?: CampaignType,
) {
  return prisma.campaign.findMany({
    where: {
      creatorId,
      ...(type ? { type } : {}),
    },
    orderBy: { createdAt: "desc" },
    include: {
      beneficiary: true,
      category: true,
      verification: true,
    },
  });
}
