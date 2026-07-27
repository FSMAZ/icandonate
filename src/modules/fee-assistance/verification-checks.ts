import { CampaignStatus, CampaignType, type Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  emptyFeeChecklist,
  feeGoalAmount,
  parseEducationFeeDetails,
  type FeeVerificationChecklist,
} from "./types";

export type RiskReport = {
  duplicateFlags: string[];
  fraudFlags: string[];
  suggestedChecklist: FeeVerificationChecklist;
};

export async function runFeeRiskChecks(campaignId: string): Promise<RiskReport> {
  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
    include: {
      school: true,
      verification: { include: { documents: true } },
    },
  });
  if (!campaign || campaign.type !== CampaignType.EDUCATION_FEES) {
    return {
      duplicateFlags: [],
      fraudFlags: ["Not an education fee campaign"],
      suggestedChecklist: emptyFeeChecklist(),
    };
  }

  const details = parseEducationFeeDetails(campaign.details);
  const duplicateFlags: string[] = [];
  const fraudFlags: string[] = [];

  if (!details) {
    fraudFlags.push("Missing structured fee details");
  } else {
    const goal = feeGoalAmount(details);
    if (goal !== campaign.goalAmount) {
      fraudFlags.push(
        `Goal (Rs ${campaign.goalAmount}) does not match fee breakdown (Rs ${goal})`,
      );
    }
    if (details.familyIncome > 0 && details.monthlyFee > details.familyIncome * 0.6) {
      fraudFlags.push("Monthly fee is unusually high vs stated family income");
    }
    if (details.outstandingFee > details.monthlyFee * 18 && details.monthlyFee > 0) {
      fraudFlags.push("Outstanding fee exceeds 18 months of monthly fee");
    }
    if (!details.schoolContact) {
      fraudFlags.push("School contact missing");
    }

    const peers = await prisma.campaign.findMany({
      where: {
        id: { not: campaignId },
        type: CampaignType.EDUCATION_FEES,
        status: {
          notIn: [CampaignStatus.REJECTED, CampaignStatus.CANCELLED],
        },
      },
      select: { id: true, slug: true, title: true, details: true, schoolId: true },
      take: 200,
    });

    for (const peer of peers) {
      const pd = parseEducationFeeDetails(peer.details);
      if (!pd) continue;
      if (
        details.guardianCnic &&
        pd.guardianCnic &&
        normalizeId(details.guardianCnic) === normalizeId(pd.guardianCnic)
      ) {
        duplicateFlags.push(
          `Same guardian CNIC as campaign ${peer.slug || peer.id}`,
        );
      }
      if (
        details.studentBForm &&
        details.studentBForm !== "N/A" &&
        pd.studentBForm &&
        pd.studentBForm !== "N/A" &&
        normalizeId(details.studentBForm) === normalizeId(pd.studentBForm)
      ) {
        duplicateFlags.push(
          `Same student B-Form as campaign ${peer.slug || peer.id}`,
        );
      }
      if (
        campaign.schoolId &&
        peer.schoolId === campaign.schoolId &&
        namesMatch(details.studentName, pd.studentName) &&
        namesMatch(details.classGrade, pd.classGrade)
      ) {
        duplicateFlags.push(
          `Same school + student + class as ${peer.slug || peer.id}`,
        );
      }
    }
  }

  const docs = campaign.verification?.documents ?? [];
  const kinds = new Set(docs.map((d) => d.kind));
  if (!kinds.has("FEE_VOUCHER") && !kinds.has("CHALLAN")) {
    fraudFlags.push("Fee voucher document missing");
  }
  if (!kinds.has("RESULT_CARD") && !kinds.has("ENROLLMENT")) {
    fraudFlags.push("Result card document missing");
  }

  const suggested = emptyFeeChecklist();
  suggested.duplicateDetection = {
    done: duplicateFlags.length === 0,
    notes:
      duplicateFlags.length === 0
        ? "No duplicate signals found"
        : "Review possible duplicates",
    flags: duplicateFlags,
  };
  suggested.fraudDetection = {
    done: fraudFlags.length === 0,
    notes:
      fraudFlags.length === 0
        ? "No fraud signals found"
        : "Review fraud signals before approval",
    flags: fraudFlags,
  };

  return { duplicateFlags, fraudFlags, suggestedChecklist: suggested };
}

export function parseFeeChecklist(raw: unknown): FeeVerificationChecklist {
  const base = emptyFeeChecklist();
  if (!raw || typeof raw !== "object") return base;
  const c = raw as Partial<FeeVerificationChecklist>;
  return {
    schoolVerification: {
      done: Boolean(c.schoolVerification?.done),
      notes: String(c.schoolVerification?.notes || ""),
    },
    voucherVerification: {
      done: Boolean(c.voucherVerification?.done),
      notes: String(c.voucherVerification?.notes || ""),
    },
    guardianVerification: {
      done: Boolean(c.guardianVerification?.done),
      notes: String(c.guardianVerification?.notes || ""),
    },
    duplicateDetection: {
      done: Boolean(c.duplicateDetection?.done),
      notes: String(c.duplicateDetection?.notes || ""),
      flags: Array.isArray(c.duplicateDetection?.flags)
        ? c.duplicateDetection!.flags.map(String)
        : [],
    },
    fraudDetection: {
      done: Boolean(c.fraudDetection?.done),
      notes: String(c.fraudDetection?.notes || ""),
      flags: Array.isArray(c.fraudDetection?.flags)
        ? c.fraudDetection!.flags.map(String)
        : [],
    },
  };
}

export function feeChecklistComplete(c: FeeVerificationChecklist) {
  return (
    c.schoolVerification.done &&
    c.voucherVerification.done &&
    c.guardianVerification.done &&
    c.duplicateDetection.done &&
    c.fraudDetection.done
  );
}

export function checklistToJson(
  c: FeeVerificationChecklist,
): Prisma.InputJsonValue {
  return c as unknown as Prisma.InputJsonValue;
}

function normalizeId(value: string) {
  return value.replace(/[\s-]/g, "").toLowerCase();
}

function namesMatch(a: string, b: string) {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}
