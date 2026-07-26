import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/modules/shared/infrastructure/require-admin";
import {
  listAdminHospitals,
  upsertAdminHospital,
} from "@/modules/admin/directory-admin";

export const dynamic = "force-dynamic";

const schema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1).max(200),
  address: z.string().trim().max(500).optional(),
  phone: z.string().trim().max(40).optional(),
  city: z.string().trim().max(80).optional(),
  areaId: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
});

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  try {
    const hospitals = await listAdminHospitals();
    return NextResponse.json({ hospitals });
  } catch (e) {
    console.error("Admin hospitals:", e);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  try {
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }
    const hospital = await upsertAdminHospital(parsed.data);
    return NextResponse.json({ hospital });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Something went wrong";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
