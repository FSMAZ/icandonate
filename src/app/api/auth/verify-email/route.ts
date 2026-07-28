import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token")?.trim();
  const base =
    process.env.NEXTAUTH_URL?.replace(/\/$/, "") || "http://localhost:3000";

  if (!token) {
    return NextResponse.redirect(`${base}/email-verified?status=missing`);
  }

  const user = await prisma.user.findFirst({
    where: {
      emailVerifyToken: token,
      deletedAt: null,
    },
  });

  if (
    !user ||
    !user.emailVerifyExpires ||
    user.emailVerifyExpires.getTime() < Date.now()
  ) {
    return NextResponse.redirect(`${base}/email-verified?status=invalid`);
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      emailVerifiedAt: new Date(),
      emailVerifyToken: null,
      emailVerifyExpires: null,
    },
  });

  return NextResponse.redirect(`${base}/email-verified?status=ok`);
}
