import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/modules/shared/infrastructure/require-admin";
import { getAdminRequestDetail } from "@/modules/admin/request-detail";
import {
  approveAssistRequest,
  claimAssistForReview,
  deleteAssistRequest,
} from "@/modules/admin/simple-assist-actions";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: { id: string } },
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  try {
    const detail = await getAdminRequestDetail(params.id);
    if (!detail) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json(detail);
  } catch (e) {
    console.error("Admin request detail:", e);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}

const patchSchema = z.object({
  action: z.enum(["review", "approve", "delete"]),
  reason: z.string().trim().max(800).optional(),
  notes: z.string().trim().max(800).optional(),
});

/**
 * Simple admin flow:
 * - review  → pending → under review (user sees Under review)
 * - approve → publish live
 * - delete  → reject/cancel with required reason
 */
export async function PATCH(
  request: Request,
  { params }: { params: { id: string } },
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  try {
    const body = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }

    const { action, reason, notes } = parsed.data;
    let result;

    if (action === "review") {
      result = await claimAssistForReview({
        campaignId: params.id,
        adminId: auth.user.id,
      });
    } else if (action === "approve") {
      result = await approveAssistRequest({
        campaignId: params.id,
        adminId: auth.user.id,
        notes,
      });
    } else {
      result = await deleteAssistRequest({
        campaignId: params.id,
        adminId: auth.user.id,
        reason: reason || "",
      });
    }

    const detail = await getAdminRequestDetail(params.id);
    return NextResponse.json({ ok: true, campaign: result, detail });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Something went wrong";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
