import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/modules/shared/infrastructure/require-admin";
import { decideVerification } from "@/modules/verification/verification-service";
import { getAdminVerification } from "@/modules/verification-engine";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: { id: string } },
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  try {
    const verification = await getAdminVerification(params.id);
    if (!verification) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ verification });
  } catch (e) {
    console.error("Get verification:", e);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}

const checkSchema = z.object({
  done: z.boolean(),
  notes: z.string().max(800).optional().default(""),
});
const flagsSchema = checkSchema.extend({
  flags: z.array(z.string()).optional().default([]),
});

const schema = z.object({
  approve: z.boolean(),
  notes: z.string().trim().max(800).optional(),
  checklist: z.record(z.string(), z.any()).optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } },
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }

    const raw = parsed.data.checklist;
    let checklist:
      | {
          schoolVerification: { done: boolean; notes: string };
          voucherVerification: { done: boolean; notes: string };
          guardianVerification: { done: boolean; notes: string };
          duplicateDetection: { done: boolean; notes: string; flags: string[] };
          fraudDetection: { done: boolean; notes: string; flags: string[] };
        }
      | {
          hospitalVerification: { done: boolean; notes: string };
          doctorVerification: { done: boolean; notes: string };
          medicalReportVerification: { done: boolean; notes: string };
          duplicateDetection: { done: boolean; notes: string; flags: string[] };
          fraudDetection: { done: boolean; notes: string; flags: string[] };
        }
      | undefined;

    if (raw && typeof raw === "object") {
      if ("hospitalVerification" in raw) {
        const m = z
          .object({
            hospitalVerification: checkSchema,
            doctorVerification: checkSchema,
            medicalReportVerification: checkSchema,
            duplicateDetection: flagsSchema,
            fraudDetection: flagsSchema,
          })
          .parse(raw);
        checklist = {
          hospitalVerification: {
            done: m.hospitalVerification.done,
            notes: m.hospitalVerification.notes || "",
          },
          doctorVerification: {
            done: m.doctorVerification.done,
            notes: m.doctorVerification.notes || "",
          },
          medicalReportVerification: {
            done: m.medicalReportVerification.done,
            notes: m.medicalReportVerification.notes || "",
          },
          duplicateDetection: {
            done: m.duplicateDetection.done,
            notes: m.duplicateDetection.notes || "",
            flags: m.duplicateDetection.flags || [],
          },
          fraudDetection: {
            done: m.fraudDetection.done,
            notes: m.fraudDetection.notes || "",
            flags: m.fraudDetection.flags || [],
          },
        };
      } else if ("schoolVerification" in raw) {
        const f = z
          .object({
            schoolVerification: checkSchema,
            voucherVerification: checkSchema,
            guardianVerification: checkSchema,
            duplicateDetection: flagsSchema,
            fraudDetection: flagsSchema,
          })
          .parse(raw);
        checklist = {
          schoolVerification: {
            done: f.schoolVerification.done,
            notes: f.schoolVerification.notes || "",
          },
          voucherVerification: {
            done: f.voucherVerification.done,
            notes: f.voucherVerification.notes || "",
          },
          guardianVerification: {
            done: f.guardianVerification.done,
            notes: f.guardianVerification.notes || "",
          },
          duplicateDetection: {
            done: f.duplicateDetection.done,
            notes: f.duplicateDetection.notes || "",
            flags: f.duplicateDetection.flags || [],
          },
          fraudDetection: {
            done: f.fraudDetection.done,
            notes: f.fraudDetection.notes || "",
            flags: f.fraudDetection.flags || [],
          },
        };
      }
    }

    const row = await decideVerification({
      campaignId: params.id,
      adminId: auth.user.id,
      approve: parsed.data.approve,
      notes: parsed.data.notes,
      checklist,
    });
    return NextResponse.json({ campaign: row, case: row });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Something went wrong";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
