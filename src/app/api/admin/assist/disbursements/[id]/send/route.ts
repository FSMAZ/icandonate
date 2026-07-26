import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/modules/shared/infrastructure/require-admin";
import { requirePlugin } from "@/modules/shared/registry";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const schema = z.object({
  amount: z.number().int().min(1).optional(),
  schoolAccount: z.string().trim().max(200).optional(),
  transferRef: z.string().trim().max(120).optional(),
  payeeType: z.enum(["HOSPITAL", "PHARMACY"]).optional(),
  payeeName: z.string().trim().max(160).optional(),
  payeeAccount: z.string().trim().max(200).optional(),
});

export async function POST(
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
    if (!plugin.markDisbursementSent) {
      return NextResponse.json(
        { error: "Disbursement not supported for this type" },
        { status: 400 },
      );
    }

    const body = await request.json().catch(() => ({}));
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }

    const row = await plugin.markDisbursementSent({
      campaignId: params.id,
      adminId: auth.user.id,
      amount: parsed.data.amount,
      schoolAccount: parsed.data.schoolAccount,
      transferRef: parsed.data.transferRef,
      payeeType: parsed.data.payeeType,
      payeeName: parsed.data.payeeName,
      payeeAccount: parsed.data.payeeAccount,
    });
    return NextResponse.json({ disbursement: row });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Something went wrong";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
