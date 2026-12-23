import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { MAIL_FROM_NOREPLY, MAIL_HELLO } from "@/lib/config";
import {
  createEmailVerifyToken,
  sendAppEmail,
  welcomeVerifyEmailHtml,
} from "@/lib/email";

export const dynamic = "force-dynamic";

const schema = z.object({
  email: z.string().email(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Enter the email you signed up with" },
        { status: 400 },
      );
    }

    const email = parsed.data.email.toLowerCase().trim();
    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        emailVerifiedAt: true,
        passwordHash: true,
      },
    });

    if (!user?.passwordHash || user.emailVerifiedAt) {
      return NextResponse.json({
        ok: true,
        message: "If that account still needs verification, we sent a new link.",
      });
    }

    const token = createEmailVerifyToken();
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await prisma.user.update({
      where: { id: user.id },
      data: { emailVerifyToken: token, emailVerifyExpires: expires },
    });

    const base =
      process.env.NEXTAUTH_URL?.replace(/\/$/, "") || "http://localhost:3000";
    const verifyUrl = `${base}/api/auth/verify-email?token=${token}`;
    const mail = await sendAppEmail({
      to: user.email,
      from: MAIL_FROM_NOREPLY,
      replyTo: MAIL_HELLO,
      subject: "Welcome to icandonate. Confirm your email",
      html: welcomeVerifyEmailHtml(user.name, verifyUrl),
    });

    if (!mail.sent) {
      console.error("[resend verification email not sent]", { email });
      return NextResponse.json(
        {
          error:
            "Could not send the verification email right now. Please try again in a few minutes.",
        },
        { status: 502 },
      );
    }

    return NextResponse.json({
      ok: true,
      message: "Verification email sent. Check your inbox and spam folder.",
    });
  } catch (error) {
    console.error("Resend verification error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 },
    );
  }
}
