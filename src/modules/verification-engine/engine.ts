import {
  CampaignStatus,
  TimelineEventType,
  VerificationStageKind,
  VerificationStageResult,
  VerificationStatus,
  type Prisma,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { publishCampaign } from "@/modules/campaign/campaign-service";
import { enqueueNotification } from "@/modules/notification/notification-service";
import { writeAuditLog } from "@/modules/shared/application/audit";
import {
  isTerminalStage,
  nextProgressiveStage,
  PROGRESSIVE_STAGES,
  STAGE_LABELS,
} from "./stages";

export type StageAttachmentInput = { label?: string; url: string };

async function logActivity(input: {
  verificationId: string;
  stage?: VerificationStageKind | null;
  action: string;
  message?: string;
  actorId?: string | null;
  meta?: Prisma.InputJsonValue;
}) {
  return prisma.verificationActivityLog.create({
    data: {
      verificationId: input.verificationId,
      stage: input.stage ?? null,
      action: input.action,
      message: input.message || "",
      actorId: input.actorId || null,
      meta: input.meta,
    },
  });
}

async function upsertStage(input: {
  verificationId: string;
  stage: VerificationStageKind;
  result: VerificationStageResult;
  reviewerId?: string | null;
  comment?: string;
  publicComment?: string;
  visibleToPublic?: boolean;
  attachments?: StageAttachmentInput[];
}) {
  const completedAt =
    input.result === VerificationStageResult.PENDING ? null : new Date();

  const entry = await prisma.verificationStageEntry.upsert({
    where: {
      verificationId_stage: {
        verificationId: input.verificationId,
        stage: input.stage,
      },
    },
    create: {
      verificationId: input.verificationId,
      stage: input.stage,
      result: input.result,
      reviewerId: input.reviewerId || null,
      comment: input.comment?.trim() || "",
      publicComment:
        input.publicComment?.trim() || STAGE_LABELS[input.stage],
      completedAt,
      visibleToPublic: Boolean(input.visibleToPublic),
      attachments: input.attachments?.length
        ? {
            create: input.attachments.map((a) => ({
              label: a.label?.trim() || "",
              url: a.url.trim(),
            })),
          }
        : undefined,
    },
    update: {
      result: input.result,
      reviewerId: input.reviewerId || null,
      comment: input.comment?.trim() || "",
      publicComment:
        input.publicComment?.trim() || STAGE_LABELS[input.stage],
      completedAt,
      visibleToPublic: Boolean(input.visibleToPublic),
      ...(input.attachments?.length
        ? {
            attachments: {
              create: input.attachments.map((a) => ({
                label: a.label?.trim() || "",
                url: a.url.trim(),
              })),
            },
          }
        : {}),
    },
    include: { attachments: true, reviewer: { select: { id: true, name: true } } },
  });

  return entry;
}

/** Start universal pipeline when a campaign is submitted. */
export async function startVerificationPipeline(input: {
  campaignId: string;
  actorId?: string | null;
  hasDocuments: boolean;
  notes?: string;
  checklist?: Prisma.InputJsonValue;
}) {
  const now = new Date();
  const verification = await prisma.verification.upsert({
    where: { campaignId: input.campaignId },
    create: {
      campaignId: input.campaignId,
      status: VerificationStatus.PENDING,
      currentStage: VerificationStageKind.SUBMITTED,
      submittedAt: now,
      notes: input.notes || "Submitted for review",
      checklist: input.checklist,
    },
    update: {
      status: VerificationStatus.PENDING,
      currentStage: VerificationStageKind.SUBMITTED,
      submittedAt: now,
      notes: input.notes || "Submitted for review",
      checklist: input.checklist,
      decidedAt: null,
    },
  });

  await upsertStage({
    verificationId: verification.id,
    stage: VerificationStageKind.SUBMITTED,
    result: VerificationStageResult.PASSED,
    reviewerId: input.actorId,
    comment: "Campaign submitted for verification",
    publicComment: "Request submitted",
    visibleToPublic: false,
  });

  await logActivity({
    verificationId: verification.id,
    stage: VerificationStageKind.SUBMITTED,
    action: "pipeline.started",
    message: "Universal verification pipeline started",
    actorId: input.actorId,
  });

  if (input.hasDocuments) {
    await upsertStage({
      verificationId: verification.id,
      stage: VerificationStageKind.DOCUMENTS_RECEIVED,
      result: VerificationStageResult.PASSED,
      reviewerId: input.actorId,
      comment: "Documents received with submission",
      publicComment: "Supporting documents received",
      visibleToPublic: false,
    });
    await prisma.verification.update({
      where: { id: verification.id },
      data: {
        currentStage: VerificationStageKind.DOCUMENTS_RECEIVED,
        status: VerificationStatus.IN_PROGRESS,
      },
    });
    await logActivity({
      verificationId: verification.id,
      stage: VerificationStageKind.DOCUMENTS_RECEIVED,
      action: "stage.passed",
      message: "Documents received",
      actorId: input.actorId,
    });
  } else {
    await upsertStage({
      verificationId: verification.id,
      stage: VerificationStageKind.DOCUMENTS_RECEIVED,
      result: VerificationStageResult.PENDING,
      publicComment: "Awaiting documents",
    });
  }

  // Seed remaining progressive stages as pending placeholders for admin UI
  for (const stage of PROGRESSIVE_STAGES.slice(2)) {
    await prisma.verificationStageEntry.upsert({
      where: {
        verificationId_stage: {
          verificationId: verification.id,
          stage,
        },
      },
      create: {
        verificationId: verification.id,
        stage,
        result: VerificationStageResult.PENDING,
        publicComment: STAGE_LABELS[stage],
      },
      update: {},
    });
  }

  return prisma.verification.findUnique({
    where: { id: verification.id },
    include: adminVerificationInclude,
  });
}

const adminVerificationInclude = {
  stages: {
    orderBy: { createdAt: "asc" as const },
    include: {
      reviewer: { select: { id: true, name: true, email: true } },
      attachments: true,
    },
  },
  activityLogs: {
    orderBy: { createdAt: "desc" as const },
    take: 100,
    include: {
      actor: { select: { id: true, name: true, email: true } },
    },
  },
  documents: true,
  reviewer: { select: { id: true, name: true, email: true } },
  campaign: {
    select: {
      id: true,
      title: true,
      slug: true,
      type: true,
      status: true,
      creator: { select: { id: true, name: true, email: true } },
    },
  },
};

/** Admin completes / advances a stage. */
export async function completeVerificationStage(input: {
  campaignId: string;
  stage: VerificationStageKind;
  result: VerificationStageResult;
  adminId: string;
  comment?: string;
  publicComment?: string;
  attachments?: StageAttachmentInput[];
  advance?: boolean;
}) {
  if (isTerminalStage(input.stage) && input.stage !== VerificationStageKind.NEEDS_MORE_INFORMATION) {
    throw new Error("Use finalizeVerification for APPROVED / REJECTED");
  }

  const verification = await prisma.verification.findUnique({
    where: { campaignId: input.campaignId },
  });
  if (!verification) throw new Error("Verification not found");

  const entry = await upsertStage({
    verificationId: verification.id,
    stage: input.stage,
    result: input.result,
    reviewerId: input.adminId,
    comment: input.comment,
    publicComment: input.publicComment,
    attachments: input.attachments,
    visibleToPublic: false,
  });

  await logActivity({
    verificationId: verification.id,
    stage: input.stage,
    action: `stage.${input.result.toLowerCase()}`,
    message: input.comment || STAGE_LABELS[input.stage],
    actorId: input.adminId,
  });

  let currentStage = input.stage;
  if (
    input.advance !== false &&
    input.result === VerificationStageResult.PASSED
  ) {
    const next = nextProgressiveStage(input.stage);
    if (next) currentStage = next;
  }

  if (input.result === VerificationStageResult.INFO_REQUESTED) {
    return requestMoreInformation({
      campaignId: input.campaignId,
      adminId: input.adminId,
      comment: input.comment,
      attachments: input.attachments,
    });
  }

  await prisma.verification.update({
    where: { id: verification.id },
    data: {
      currentStage,
      status: VerificationStatus.IN_PROGRESS,
      reviewerId: input.adminId,
    },
  });

  await prisma.campaign.update({
    where: { id: input.campaignId },
    data: {
      status: CampaignStatus.UNDER_REVIEW,
      timeline: {
        create: {
          eventType: TimelineEventType.STATUS_CHANGED,
          title: STAGE_LABELS[input.stage],
          body: input.publicComment || input.comment || "",
        },
      },
    },
  });

  return { entry, verification: await getAdminVerification(input.campaignId) };
}

export async function requestMoreInformation(input: {
  campaignId: string;
  adminId: string;
  comment?: string;
  attachments?: StageAttachmentInput[];
}) {
  const verification = await prisma.verification.findUnique({
    where: { campaignId: input.campaignId },
    include: { campaign: { include: { creator: true } } },
  });
  if (!verification) throw new Error("Verification not found");

  await upsertStage({
    verificationId: verification.id,
    stage: VerificationStageKind.NEEDS_MORE_INFORMATION,
    result: VerificationStageResult.INFO_REQUESTED,
    reviewerId: input.adminId,
    comment: input.comment,
    publicComment: "Additional information requested",
    attachments: input.attachments,
    visibleToPublic: false,
  });

  await prisma.verification.update({
    where: { id: verification.id },
    data: {
      currentStage: VerificationStageKind.NEEDS_MORE_INFORMATION,
      status: VerificationStatus.NEEDS_MORE_INFORMATION,
      reviewerId: input.adminId,
      notes: input.comment?.trim() || verification.notes,
    },
  });

  await prisma.campaign.update({
    where: { id: input.campaignId },
    data: {
      status: CampaignStatus.UNDER_REVIEW,
      timeline: {
        create: {
          eventType: TimelineEventType.STATUS_CHANGED,
          title: "Needs more information",
          body: "The verification team requested additional documents or details.",
        },
      },
    },
  });

  await logActivity({
    verificationId: verification.id,
    stage: VerificationStageKind.NEEDS_MORE_INFORMATION,
    action: "stage.info_requested",
    message: input.comment || "More information requested",
    actorId: input.adminId,
  });

  await enqueueNotification({
    eventType: "verification.needs_info",
    recipient: verification.campaign.creator.email,
    subject: "More information needed for your campaign",
    body: `“${verification.campaign.title}” needs more information.${input.comment ? ` Note: ${input.comment}` : ""}`,
  });

  return getAdminVerification(input.campaignId);
}

/** Finalize pipeline: APPROVED or REJECTED. */
export async function finalizeVerification(input: {
  campaignId: string;
  adminId: string;
  approve: boolean;
  comment?: string;
  attachments?: StageAttachmentInput[];
}) {
  const verification = await prisma.verification.findUnique({
    where: { campaignId: input.campaignId },
    include: { campaign: { include: { creator: true } }, stages: true },
  });
  if (!verification) throw new Error("Verification not found");

  const terminal = input.approve
    ? VerificationStageKind.APPROVED
    : VerificationStageKind.REJECTED;

  // Ensure every progressive stage has a completed record before terminal outcome
  if (input.approve) {
    for (const stage of PROGRESSIVE_STAGES) {
      const existing = verification.stages.find((s) => s.stage === stage);
      if (
        !existing ||
        existing.result === VerificationStageResult.PENDING ||
        existing.result === VerificationStageResult.INFO_REQUESTED
      ) {
        await upsertStage({
          verificationId: verification.id,
          stage,
          result: VerificationStageResult.PASSED,
          reviewerId: input.adminId,
          comment: existing?.comment || "Completed during final approval",
          publicComment: STAGE_LABELS[stage],
          visibleToPublic: false,
        });
      }
    }
  }

  await upsertStage({
    verificationId: verification.id,
    stage: terminal,
    result: input.approve
      ? VerificationStageResult.PASSED
      : VerificationStageResult.FAILED,
    reviewerId: input.adminId,
    comment: input.comment,
    publicComment: input.approve
      ? "Verified and approved"
      : "Verification was not approved",
    attachments: input.attachments,
    visibleToPublic: input.approve,
  });

  // Publish progressive stage timeline to public (labels only / publicComment)
  if (input.approve) {
    await prisma.verificationStageEntry.updateMany({
      where: {
        verificationId: verification.id,
        stage: { in: PROGRESSIVE_STAGES },
        result: VerificationStageResult.PASSED,
      },
      data: { visibleToPublic: true },
    });
    await prisma.verificationStageEntry.update({
      where: {
        verificationId_stage: {
          verificationId: verification.id,
          stage: VerificationStageKind.APPROVED,
        },
      },
      data: { visibleToPublic: true },
    });
  }

  await prisma.verification.update({
    where: { id: verification.id },
    data: {
      currentStage: terminal,
      status: input.approve
        ? VerificationStatus.APPROVED
        : VerificationStatus.REJECTED,
      reviewerId: input.adminId,
      decidedAt: new Date(),
      notes: input.comment?.trim() || verification.notes,
    },
  });

  const nextCampaignStatus = input.approve
    ? CampaignStatus.APPROVED
    : CampaignStatus.REJECTED;

  await prisma.campaign.update({
    where: { id: input.campaignId },
    data: {
      status: nextCampaignStatus,
      cancelledAt: input.approve ? null : new Date(),
      timeline: {
        create: {
          eventType: input.approve
            ? TimelineEventType.VERIFIED
            : TimelineEventType.STATUS_CHANGED,
          title: input.approve ? "Verified" : "Rejected",
          body: input.approve
            ? "Verification approved."
            : input.comment?.trim() || "Verification rejected.",
        },
      },
    },
  });

  await logActivity({
    verificationId: verification.id,
    stage: terminal,
    action: input.approve ? "pipeline.approved" : "pipeline.rejected",
    message: input.comment || STAGE_LABELS[terminal],
    actorId: input.adminId,
  });

  await writeAuditLog({
    entityType: "VERIFICATION",
    entityId: verification.id,
    action: input.approve ? "verification.approved" : "verification.rejected",
    actorId: input.adminId,
    after: { stage: terminal },
  });

  if (input.approve) {
    await publishCampaign(input.campaignId, input.adminId);
    await enqueueNotification({
      eventType: "campaign.verified",
      recipient: verification.campaign.creator.email,
      subject: "Campaign verified",
      body: `“${verification.campaign.title}” was verified and is now published for donations.`,
    });
  } else {
    await enqueueNotification({
      eventType: "campaign.rejected",
      recipient: verification.campaign.creator.email,
      subject: "Campaign not approved",
      body: `“${verification.campaign.title}” was not approved.${input.comment ? ` Note: ${input.comment}` : ""}`,
    });
  }

  return getAdminVerification(input.campaignId);
}

export async function getAdminVerification(campaignId: string) {
  return prisma.verification.findUnique({
    where: { campaignId },
    include: adminVerificationInclude,
  });
}

/** Public-safe timeline: only stages marked visibleToPublic after approval. */
export async function getPublicVerificationTimeline(campaignId: string) {
  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
    select: { status: true },
  });
  const publicStatuses: CampaignStatus[] = [
    CampaignStatus.PUBLISHED,
    CampaignStatus.FUNDED,
    CampaignStatus.COMPLETED,
    CampaignStatus.APPROVED,
  ];
  if (!campaign || !publicStatuses.includes(campaign.status)) {
    return [];
  }

  const verification = await prisma.verification.findUnique({
    where: { campaignId },
    select: { id: true, status: true },
  });
  if (!verification || verification.status !== VerificationStatus.APPROVED) {
    return [];
  }

  const stages = await prisma.verificationStageEntry.findMany({
    where: {
      verificationId: verification.id,
      visibleToPublic: true,
      result: {
        in: [VerificationStageResult.PASSED, VerificationStageResult.SKIPPED],
      },
    },
    orderBy: { completedAt: "asc" },
    select: {
      id: true,
      stage: true,
      publicComment: true,
      completedAt: true,
      result: true,
      // no internal comment, no attachments, no reviewer PII for public
    },
  });

  return stages.map((s) => ({
    id: s.id,
    stage: s.stage,
    title: STAGE_LABELS[s.stage],
    body: s.publicComment || STAGE_LABELS[s.stage],
    completedAt: s.completedAt,
    result: s.result,
  }));
}

export async function listAdminVerifications(type?: string) {
  return prisma.campaign.findMany({
    where: {
      status: {
        in: [
          CampaignStatus.PENDING_VERIFICATION,
          CampaignStatus.UNDER_REVIEW,
        ],
      },
      ...(type ? { type: type as never } : {}),
    },
    orderBy: { createdAt: "asc" },
    include: {
      creator: { select: { id: true, name: true, email: true } },
      beneficiary: true,
      hospital: true,
      school: { select: { id: true, name: true } },
      area: { select: { id: true, name: true, town: true } },
      category: true,
      verification: {
        include: {
          documents: true,
          stages: {
            orderBy: { createdAt: "asc" },
            include: {
              reviewer: { select: { id: true, name: true } },
              attachments: true,
            },
          },
          activityLogs: {
            orderBy: { createdAt: "desc" },
            take: 20,
            include: {
              actor: { select: { id: true, name: true } },
            },
          },
        },
      },
    },
  });
}
