import {
  CampaignStatus,
  CampaignType,
  VerificationStatus,
  type Prisma,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { normalizeCampaignType } from "@/modules/shared/domain/campaign-type";

const listInclude = {
  creator: { select: { id: true, name: true, email: true } },
  beneficiary: { select: { id: true, fullName: true } },
  school: { select: { id: true, name: true } },
  hospital: { select: { id: true, name: true } },
  verification: {
    select: {
      id: true,
      status: true,
      currentStage: true,
    },
  },
} satisfies Prisma.CampaignInclude;

export type AdminCampaignListFilter = {
  status?: string | string[];
  type?: string;
  pending?: boolean;
  approved?: boolean;
  take?: number;
  skip?: number;
};

function parseStatuses(raw?: string | string[]): CampaignStatus[] | undefined {
  if (!raw) return undefined;
  const list = Array.isArray(raw) ? raw : raw.split(",");
  const valid = list
    .map((s) => s.trim().toUpperCase())
    .filter((s): s is CampaignStatus =>
      Object.values(CampaignStatus).includes(s as CampaignStatus),
    );
  return valid.length ? valid : undefined;
}

export async function listAdminCampaigns(filter: AdminCampaignListFilter = {}) {
  const where: Prisma.CampaignWhereInput = {};

  if (filter.pending) {
    where.OR = [
      {
        status: {
          in: [
            CampaignStatus.PENDING_VERIFICATION,
            CampaignStatus.UNDER_REVIEW,
          ],
        },
      },
      {
        verification: {
          status: VerificationStatus.NEEDS_MORE_INFORMATION,
        },
      },
    ];
  } else if (filter.approved) {
    where.status = {
      in: [
        CampaignStatus.APPROVED,
        CampaignStatus.PUBLISHED,
        CampaignStatus.FUNDED,
        CampaignStatus.COMPLETED,
      ],
    };
  } else {
    const statuses = parseStatuses(filter.status);
    if (statuses) where.status = { in: statuses };
  }

  const type = filter.type ? normalizeCampaignType(filter.type) : null;
  if (type) where.type = type;

  const take = Math.min(filter.take ?? 50, 100);
  const skip = filter.skip ?? 0;

  const [total, campaigns] = await Promise.all([
    prisma.campaign.count({ where }),
    prisma.campaign.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take,
      skip,
      include: listInclude,
    }),
  ]);

  return { campaigns, total, take, skip };
}

export async function listAdminCampaignsByType(type: CampaignType) {
  return listAdminCampaigns({ type });
}
