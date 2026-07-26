import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { requestRefund } from "@/modules/donation-engine";

export const dynamic = "force-dynamic";

const schema = z.object({
  amount: z.number().int().min(1).optional(),
  reason: z.string().trim().max(500).optional(),
});

export async function POST(
  request: Request,
  { params }: { params: { id: string } },
) {
  try {
    const session = await getServerSession(authOptions);
    const body = await request.json().catch(() => ({}));
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }
    const refund = await requestRefund({
      paymentId: params.id,
      amount: parsed.data.amount,
      reason: parsed.data.reason,
      requestedById: session?.user?.id,
    });
    return NextResponse.json({ refund }, { status: 201 });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Something went wrong";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
