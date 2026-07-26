import { NextResponse } from "next/server";
import { requireAdmin } from "@/modules/shared/infrastructure/require-admin";
import { saveVerificationChecklist } from "@/modules/verification/verification-service";
import { requirePlugin } from "@/modules/shared/registry";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: { id: string } },
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  try {
    const campaign = await prisma.campaign.findUnique({
      where: { id: params.id },
      select: { type: true },
    });
    if (!campaign) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    const plugin = requirePlugin(campaign.type);
    const verification = await prisma.verification.findUnique({
      where: { campaignId: params.id },
    });

    const risk = plugin.runRiskChecks
      ? await plugin.runRiskChecks(params.id)
      : { duplicateFlags: [], fraudFlags: [], suggestedChecklist: {} };

    return NextResponse.json({
      type: campaign.type,
      risk,
      checklist: verification?.checklist ?? risk.suggestedChecklist,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Something went wrong";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } },
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  try {
    const campaign = await prisma.campaign.findUnique({
      where: { id: params.id },
      select: { type: true },
    });
    if (!campaign) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const plugin = requirePlugin(campaign.type);
    if (!plugin.checklistBodySchema) {
      return NextResponse.json(
        { error: "Checklist not supported for this type" },
        { status: 400 },
      );
    }

    const body = await request.json();
    const parsed = plugin.checklistBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid checklist" }, { status: 400 });
    }

    const data = parsed.data as {
      checklist: unknown;
      markUnderReview?: boolean;
    };
    const checklist = await saveVerificationChecklist({
      campaignId: params.id,
      adminId: auth.user.id,
      checklist: data.checklist,
      markUnderReview: data.markUnderReview,
    });
    return NextResponse.json({ type: campaign.type, checklist });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Something went wrong";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
