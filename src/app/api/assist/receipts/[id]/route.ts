import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getReceiptById } from "@/modules/donation-engine";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: { id: string } },
) {
  try {
    const session = await getServerSession(authOptions);
    const receipt = await getReceiptById(params.id);
    if (!receipt) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    const isOwner =
      session?.user?.id &&
      (receipt.donation.donorId === session.user.id ||
        receipt.donation.donorEmail === session.user.email);
    // Public donation receipts are viewable with the link; tax receipts require owner
    if (receipt.kind === "TAX" && !isOwner) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json({ receipt });
  } catch (e) {
    console.error("Get receipt:", e);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
