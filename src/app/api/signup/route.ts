import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { MAIL_FROM_NOREPLY, MAIL_HELLO } from "@/lib/config";
import {
  createEmailVerifyToken,
  normalizePakistanPhone,
  sendAppEmail,
  welcomeVerifyEmailHtml,
} from "@/lib/email";

export const dynamic = "force-dynamic";

const signupSchema = z
  .object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.string().email("Valid email required"),
    phone: z.string().min(10, "Phone required"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = signupSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }

    const { name, email, phone, password } = parsed.data;
    const normalizedEmail = email.toLowerCase().trim();
    const normalizedPhone = normalizePakistanPhone(phone);

    if (!normalizedPhone) {
      return NextResponse.json(
        { error: "Phone must be a valid Pakistani mobile (e.g. 3XXXXXXXXX)" },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Email already registered" },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const token = createEmailVerifyToken();
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        phone: normalizedPhone,
        passwordHash,
        emailVerifyToken: token,
        emailVerifyExpires: expires,
      },
      select: { id: true, name: true, email: true },
    });

    const base =
      process.env.NEXTAUTH_URL?.replace(/\/$/, "") || "http://localhost:3000";
    const verifyUrl = `${base}/api/auth/verify-email?token=${token}`;

    const mail = await sendAppEmail({
      to: normalizedEmail,
      from: MAIL_FROM_NOREPLY,
      replyTo: MAIL_HELLO,
      subject: "Welcome to icandonate. Confirm your email",
      html: welcomeVerifyEmailHtml(user.name, verifyUrl),
    });

    if (!mail.sent) {
      console.error("[signup verification email not sent]", {
        email: normalizedEmail,
      });
    }

    return NextResponse.json(
      {
        user,
        needsVerification: true,
        emailSent: mail.sent,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Signup error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 }
    );
  }
}
