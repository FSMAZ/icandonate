import { DonationFrequency, PaymentGateway } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { startDonation } from "@/modules/donation-engine";
import { listPaymentProviders } from "@/modules/payment/registry";

export const dynamic = "force-dynamic";

const schema = z.object({
  campaignId: z.string().min(1),
  amount: z.number().int().min(100),
  donorName: z.string().trim().max(120).optional(),
  donorEmail: z.string().trim().email().optional().or(z.literal("")),
  donorPhone: z.string().trim().max(20).optional(),
  message: z.string().trim().max(400).optional(),
  gateway: z.nativeEnum(PaymentGateway).optional(),
  isAnonymous: z.boolean().optional(),
  isCorporate: z.boolean().optional(),
  organizationName: z.string().trim().max(160).optional(),
  taxId: z.string().trim().max(40).optional(),
  isZakat: z.boolean().optional(),
  isSadaqah: z.boolean().optional(),
  frequency: z.nativeEnum(DonationFrequency).optional(),
});

export async function GET() {
  return NextResponse.json({ gateways: listPaymentProviders() });
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 },
      );
    }

    const result = await startDonation({
      campaignId: parsed.data.campaignId,
      amount: parsed.data.amount,
      donorId: session?.user?.id,
      donorName: parsed.data.donorName || session?.user?.name || undefined,
      donorEmail: parsed.data.donorEmail || session?.user?.email || undefined,
      donorPhone: parsed.data.donorPhone,
      message: parsed.data.message,
      gateway: parsed.data.gateway,
      isAnonymous: parsed.data.isAnonymous,
      isCorporate: parsed.data.isCorporate,
      organizationName: parsed.data.organizationName,
      taxId: parsed.data.taxId,
      isZakat: parsed.data.isZakat,
      isSadaqah: parsed.data.isSadaqah,
      frequency: parsed.data.frequency,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Something went wrong";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
