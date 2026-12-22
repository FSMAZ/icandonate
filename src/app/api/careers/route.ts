import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { FEEDBACK_TO_EMAIL, TEACHER_SUBJECTS } from "@/lib/config";
import {
  brandedEmailHtml,
  normalizePakistanPhone,
  sendAppEmail,
} from "@/lib/email";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const schema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  phone: z.string().min(10).max(20),
  schoolName: z.string().min(2).max(160),
  schoolLocation: z.string().min(2).max(160),
  subjects: z.array(z.enum(TEACHER_SUBJECTS)).min(1).max(TEACHER_SUBJECTS.length),
});

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function phoneDigits(phone: string) {
  const normalized = normalizePakistanPhone(phone);
  return normalized ? normalized.slice(3) : "";
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ authenticated: false, application: null });
    }

    const [user, application] = await Promise.all([
      prisma.user.findFirst({
        where: { id: session.user.id, deletedAt: null },
        select: { name: true, email: true, phone: true },
      }),
      prisma.teacherApplication.findUnique({
        where: { userId: session.user.id },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          schoolName: true,
          schoolLocation: true,
          subjects: true,
          status: true,
          createdAt: true,
        },
      }),
    ]);

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    return NextResponse.json({
      authenticated: true,
      profile: {
        name: user.name,
        email: user.email,
        phone: phoneDigits(user.phone),
      },
      application: application
        ? {
            ...application,
            phone: phoneDigits(application.phone),
            subjects: application.subjects
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean),
          }
        : null,
    });
  } catch (error) {
    console.error("Career GET error:", error);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Login or create an account to apply" },
        { status: 401 },
      );
    }

    const user = await prisma.user.findFirst({
      where: { id: session.user.id, deletedAt: null },
      select: { id: true },
    });
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const phone = normalizePakistanPhone(data.phone);
    if (!phone) {
      return NextResponse.json(
        { error: "Enter a valid Pakistani mobile (3XXXXXXXXX)" },
        { status: 400 },
      );
    }

    const name = data.name.trim();
    const email = data.email.trim().toLowerCase();
    const schoolName = data.schoolName.trim();
    const schoolLocation = data.schoolLocation.trim();
    const subjects = data.subjects.join(", ");

    const existing = await prisma.teacherApplication.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });

    const payload = {
      userId: user.id,
      name,
      email,
      phone,
      schoolName,
      schoolLocation,
      subjects,
    };

    const application = existing
      ? await prisma.teacherApplication.update({
          where: { id: existing.id },
          data: payload,
        })
      : await prisma.teacherApplication.create({ data: payload });

    const html = `
      <h2 style="margin:0 0 12px;font-size:20px;color:#654321;">Teacher application</h2>
      <p style="margin:0 0 14px;">${existing ? "A teacher updated" : "A teacher sent"} an application for the remote 15-day teacher role.</p>
      <p style="margin:0 0 6px;"><strong>Name:</strong> ${escapeHtml(name)}</p>
      <p style="margin:0 0 6px;"><strong>Email:</strong> ${escapeHtml(email)}</p>
      <p style="margin:0 0 6px;"><strong>Phone:</strong> ${escapeHtml(phone)}</p>
      <p style="margin:0 0 6px;"><strong>School:</strong> ${escapeHtml(schoolName)}</p>
      <p style="margin:0 0 6px;"><strong>School location:</strong> ${escapeHtml(schoolLocation)}</p>
      <p style="margin:0 0 6px;"><strong>Subjects:</strong> ${escapeHtml(subjects)}</p>
    `;

    const result = await sendAppEmail({
      to: FEEDBACK_TO_EMAIL,
      replyTo: email,
      subject: `Teacher application: ${name} · ${schoolName}`,
      html: brandedEmailHtml(html),
    });

    if (!result.sent) {
      console.error("[teacher application saved, email not sent]", {
        id: application.id,
        name,
        email,
        schoolName,
      });
    }

    return NextResponse.json({ ok: true, updated: Boolean(existing) });
  } catch (error) {
    console.error("Career application error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 },
    );
  }
}
