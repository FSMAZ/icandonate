import { NextResponse } from "next/server";
import { requireAdmin } from "@/modules/shared/infrastructure/require-admin";
import { listFundedForDisbursement } from "@/modules/fee-assistance/disbursement-service";
import { listFundedMedicalForDisbursement } from "@/modules/medical-assistance/disbursement-service";
import { getPlugin } from "@/modules/shared/registry";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  try {
    const [fee, medical] = await Promise.all([
      listFundedForDisbursement(),
      listFundedMedicalForDisbursement(),
    ]);
    const campaigns = [...fee, ...medical].map((c) => ({
      ...c,
      disbursementUi: getPlugin(c.type)?.disbursementUi ?? "school",
    }));
    return NextResponse.json({
      campaigns,
      fee,
      medical,
    });
  } catch (e) {
    console.error("List disbursements:", e);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
