import { CampaignStatus, CampaignType, type Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  emptyMedicalChecklist,
  parseMedicalDetails,
  type MedicalVerificationChecklist,
} from "./types";

export type MedicalRiskReport = {
  duplicateFlags: string[];
  fraudFlags: string[];
  suggestedChecklist: MedicalVerificationChecklist;
};

export async function runMedicalRiskChecks(
  campaignId: string,
): Promise<MedicalRiskReport> {
  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
    include: {
      hospital: true,
      verification: { include: { documents: true } },
    },
  });
  if (!campaign || campaign.type !== CampaignType.MEDICAL) {
    return {
      duplicateFlags: [],
      fraudFlags: ["Not a medical campaign"],
      suggestedChecklist: emptyMedicalChecklist(),
    };
  }

  const details = parseMedicalDetails(campaign.details);
  const duplicateFlags: string[] = [];
  const fraudFlags: string[] = [];

  if (!details) {
    fraudFlags.push("Missing structured medical details");
  } else {
    if (details.requiredAmount !== campaign.goalAmount) {
      fraudFlags.push(
        `Goal (Rs ${campaign.goalAmount}) does not match required amount (Rs ${details.requiredAmount})`,
      );
    }
    if (details.requiredAmount > details.estimatedCost) {
      fraudFlags.push("Required amount exceeds estimated cost");
    }
    if (!details.doctorName) fraudFlags.push("Doctor name missing");
    if (!details.hospitalName) fraudFlags.push("Hospital name missing");

    const peers = await prisma.campaign.findMany({
      where: {
        id: { not: campaignId },
        type: CampaignType.MEDICAL,
        status: {
          notIn: [CampaignStatus.REJECTED, CampaignStatus.CANCELLED],
        },
      },
      select: { id: true, slug: true, details: true },
      take: 200,
    });

    for (const peer of peers) {
      const pd = parseMedicalDetails(peer.details);
      if (!pd) continue;
      if (
        details.patientCnic &&
        pd.patientCnic &&
        normalizeId(details.patientCnic) === normalizeId(pd.patientCnic)
      ) {
        duplicateFlags.push(`Same patient CNIC as ${peer.slug || peer.id}`);
      }
      if (
        namesMatch(details.patientName, pd.patientName) &&
        namesMatch(details.disease, pd.disease) &&
        namesMatch(details.hospitalName, pd.hospitalName)
      ) {
        duplicateFlags.push(
          `Same patient + disease + hospital as ${peer.slug || peer.id}`,
        );
      }
    }
  }

  const docs = campaign.verification?.documents ?? [];
  const kinds = new Set(docs.map((d) => String(d.kind)));
  if (!kinds.has("MEDICAL_REPORT") && !kinds.has("LAB_REPORT")) {
    fraudFlags.push("Medical/lab report document missing");
  }
  if (!kinds.has("HOSPITAL_LETTER")) {
    fraudFlags.push("Hospital letter missing");
  }
  if (!kinds.has("CNIC") && !kinds.has("GUARDIAN_CNIC")) {
    fraudFlags.push("CNIC document missing");
  }

  const suggested = emptyMedicalChecklist();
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

export function parseMedicalChecklist(
  raw: unknown,
): MedicalVerificationChecklist {
  const base = emptyMedicalChecklist();
  if (!raw || typeof raw !== "object") return base;
  const c = raw as Partial<MedicalVerificationChecklist>;
  return {
    hospitalVerification: {
      done: Boolean(c.hospitalVerification?.done),
      notes: String(c.hospitalVerification?.notes || ""),
    },
    doctorVerification: {
      done: Boolean(c.doctorVerification?.done),
      notes: String(c.doctorVerification?.notes || ""),
    },
    medicalReportVerification: {
      done: Boolean(c.medicalReportVerification?.done),
      notes: String(c.medicalReportVerification?.notes || ""),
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

export function medicalChecklistComplete(c: MedicalVerificationChecklist) {
  return (
    c.hospitalVerification.done &&
    c.doctorVerification.done &&
    c.medicalReportVerification.done &&
    c.duplicateDetection.done &&
    c.fraudDetection.done
  );
}

export function medicalChecklistToJson(
  c: MedicalVerificationChecklist,
): Prisma.InputJsonValue {
  return c as unknown as Prisma.InputJsonValue;
}

function normalizeId(value: string) {
  return value.replace(/[\s-]/g, "").toLowerCase();
}

function namesMatch(a: string, b: string) {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}
