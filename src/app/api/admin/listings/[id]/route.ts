import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/modules/shared/infrastructure/require-admin";
import { updateListingStatus } from "@/modules/admin/directory-admin";

export const dynamic = "force-dynamic";

const schema = z.object({
  status: z.enum(["active", "closed", "expired", "draft"]),
});

export async function PATCH(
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
    const listing = await updateListingStatus(params.id, parsed.data.status);
    return NextResponse.json({ listing });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Something went wrong";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
