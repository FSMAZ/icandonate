import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/modules/shared/infrastructure/require-admin";
import { requirePlugin } from "@/modules/shared/registry";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const receiptSchema = z.object({
  receiptUrl: z.string().url().optional(),
  receiptNote: z.string().trim().max(800).optional(),
  notes: z.string().trim().max(800).optional(),
  documents: z
    .array(
      z.object({
        kind: z.string().min(2),
        label: z.string().optional(),
        url: z.string().url(),
      }),
    )
    .optional(),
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
    if (!plugin.attachDisbursementReceipt) {
      return NextResponse.json(
        { error: "Receipt upload not supported for this type" },
        { status: 400 },
      );
    }

    const body = await request.json();
    const parsed = receiptSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid receipt payload" }, { status: 400 });
    }

    const row = await plugin.attachDisbursementReceipt({
      campaignId: params.id,
      adminId: auth.user.id,
      receiptUrl: parsed.data.receiptUrl,
      notes: parsed.data.receiptNote || parsed.data.notes,
      documents: parsed.data.documents,
    });
    return NextResponse.json({ disbursement: row });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Something went wrong";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
