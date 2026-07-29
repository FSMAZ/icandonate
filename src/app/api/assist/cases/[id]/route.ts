import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/modules/shared/infrastructure/require-admin";
import { getCampaignForCreator } from "@/modules/shared/application/campaign-create-service";
import {
  creatorCancelCampaign,
  creatorCompleteCampaign,
} from "@/modules/assist/creator-campaign-actions";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: { id: string } },
) {
  try {
    const auth = await requireUser();
    if (auth.error) return auth.error;
    const row = await getCampaignForCreator(params.id, auth.userId);
    if (!row) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ case: row, campaign: row });
  } catch (e) {
    console.error("Get assist campaign:", e);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}

const patchSchema = z.object({
  action: z.enum(["complete", "delete"]),
  reason: z.string().trim().max(500).optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } },
) {
  try {
    const auth = await requireUser();
    if (auth.error) return auth.error;

    const body = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }

    const row =
      parsed.data.action === "complete"
        ? await creatorCompleteCampaign({
            campaignId: params.id,
            creatorId: auth.userId,
          })
        : await creatorCancelCampaign({
            campaignId: params.id,
            creatorId: auth.userId,
            reason: parsed.data.reason,
          });

    return NextResponse.json({ ok: true, campaign: row, case: row });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Something went wrong";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
