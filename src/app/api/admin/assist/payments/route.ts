import { PaymentStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/modules/shared/infrastructure/require-admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  try {
    const payments = await prisma.payment.findMany({
      where: { status: PaymentStatus.UNDER_REVIEW },
      orderBy: { createdAt: "asc" },
      include: {
        donation: {
          include: {
            campaign: {
              select: {
                id: true,
                title: true,
                slug: true,
                type: true,
              },
            },
          },
        },
      },
    });
    return NextResponse.json({ payments });
  } catch (e) {
    console.error("Admin payments:", e);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
