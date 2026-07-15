import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const schema = z.object({
  email: z.string().email(),
});

/** Soft check used after failed login to hint unverified accounts. */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ status: "unknown" });
    }

    const email = parsed.data.email.toLowerCase().trim();
    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        deletedAt: true,
        emailVerifiedAt: true,
        passwordHash: true,
      },
    });

    if (!user || user.deletedAt || !user.passwordHash) {
      return NextResponse.json({ status: "unknown" });
    }

    if (!user.emailVerifiedAt) {
      return NextResponse.json({ status: "unverified" });
    }

    return NextResponse.json({ status: "ok" });
  } catch {
    return NextResponse.json({ status: "unknown" });
  }
}
