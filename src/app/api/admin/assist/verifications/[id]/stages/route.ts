import { NextResponse } from "next/server";
import { z } from "zod";
import {
  VerificationStageKind,
  VerificationStageResult,
} from "@prisma/client";
import { requireAdmin } from "@/modules/shared/infrastructure/require-admin";
import {
  completeVerificationStage,
  getAdminVerification,
  requestMoreInformation,
} from "@/modules/verification-engine";

export const dynamic = "force-dynamic";

const attachmentSchema = z.object({
  label: z.string().trim().max(200).optional(),
  url: z.string().trim().url().max(2000),
});

const schema = z.object({
  action: z
    .enum(["complete", "needs_info"])
    .optional()
    .default("complete"),
  stage: z.nativeEnum(VerificationStageKind).optional(),
  result: z.nativeEnum(VerificationStageResult).optional(),
  comment: z.string().trim().max(2000).optional(),
  publicComment: z.string().trim().max(500).optional(),
  attachments: z.array(attachmentSchema).max(10).optional(),
  advance: z.boolean().optional(),
});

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
    console.error("Get verification stages:", e);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}

export async function POST(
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

    const data = parsed.data;

    if (data.action === "needs_info") {
      const verification = await requestMoreInformation({
        campaignId: params.id,
        adminId: auth.user.id,
        comment: data.comment,
        attachments: data.attachments,
      });
      return NextResponse.json({ verification });
    }

    if (!data.stage || !data.result) {
      return NextResponse.json(
        { error: "stage and result are required" },
        { status: 400 },
      );
    }

    const result = await completeVerificationStage({
      campaignId: params.id,
      stage: data.stage,
      result: data.result,
      adminId: auth.user.id,
      comment: data.comment,
      publicComment: data.publicComment,
      attachments: data.attachments,
      advance: data.advance,
    });

    return NextResponse.json(result);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Something went wrong";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
