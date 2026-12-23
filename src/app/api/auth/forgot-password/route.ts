import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { MAIL_FROM_NOREPLY, MAIL_HELLO } from "@/lib/config";
import {
  createEmailVerifyToken,
  passwordResetEmailHtml,
  sendAppEmail,
} from "@/lib/email";

export const dynamic = "force-dynamic";

const schema = z.object({
  email: z.string().email("Valid email required"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 },
      );
    }

    const email = parsed.data.email.toLowerCase().trim();
    const user = await prisma.user.findFirst({
      where: { email, deletedAt: null },
      select: { id: true, name: true, email: true, passwordHash: true },
    });

    // Always look successful so we do not leak which emails exist.
    const okMessage =
      "If an account exists for that email, we sent a reset link. Check your inbox.";

    if (!user || !user.passwordHash) {
      return NextResponse.json({ ok: true, message: okMessage });
    }

    const token = createEmailVerifyToken();
    const expires = new Date(Date.now() + 60 * 60 * 1000);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordResetToken: token,
        passwordResetExpires: expires,
      },
    });

    const base =
      process.env.NEXTAUTH_URL?.replace(/\/$/, "") || "http://localhost:3000";
    const resetUrl = `${base}/reset-password?token=${token}`;

    const mail = await sendAppEmail({
      to: user.email,
      from: MAIL_FROM_NOREPLY,
      replyTo: MAIL_HELLO,
      subject: "Reset your icandonate password",
      html: passwordResetEmailHtml(user.name, resetUrl),
    });

    if (!mail.sent) {
      console.error("[password reset email not sent]", { email: user.email });
      return NextResponse.json(
        {
          error:
            "Could not send the reset email right now. Please try again in a few minutes.",
        },
        { status: 502 },
      );
    }

    return NextResponse.json({
      ok: true,
      message: okMessage,
      emailSent: true,
    });
  } catch (error) {
    console.error("Forgot password error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 },
    );
  }
}
