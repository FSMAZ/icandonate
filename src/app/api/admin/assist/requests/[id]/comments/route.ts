import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/modules/shared/infrastructure/require-admin";
import {
  addAdminComment,
  listAdminComments,
} from "@/modules/admin/request-detail";

export const dynamic = "force-dynamic";

const schema = z.object({
  body: z.string().trim().min(1).max(4000),
});

export async function GET(
  _request: Request,
  { params }: { params: { id: string } },
) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  try {
    const comments = await listAdminComments(params.id);
    return NextResponse.json({ comments });
  } catch (e) {
    console.error("Admin comments list:", e);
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
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }
    const comment = await addAdminComment({
      campaignId: params.id,
      authorId: auth.user.id,
      body: parsed.data.body,
    });
    return NextResponse.json({ comment });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Something went wrong";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
