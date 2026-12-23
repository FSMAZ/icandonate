import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import {
  FEEDBACK_TO_EMAIL,
  RESEARCH_APPLICANT_ROLES,
  RESEARCH_SCHOOL_GENDERS,
  RESEARCH_SCHOOL_LEVELS,
  RESEARCH_SCHOOL_SHIFTS,
  RESEARCH_SCHOOL_TYPES,
  SCHOOL_BOARDS,
} from "@/lib/config";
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
  applicantRole: z.enum(RESEARCH_APPLICANT_ROLES),
  schoolName: z.string().min(2).max(160),
  schoolCampus: z.string().max(120).optional(),
  schoolType: z.enum(RESEARCH_SCHOOL_TYPES),
  schoolBoard: z.enum(SCHOOL_BOARDS),
  schoolLevel: z.enum(RESEARCH_SCHOOL_LEVELS),
  schoolGender: z.enum(RESEARCH_SCHOOL_GENDERS),
  schoolShift: z.enum(RESEARCH_SCHOOL_SHIFTS),
  schoolCity: z.string().min(2).max(80),
  schoolDistrict: z.string().min(2).max(80),
  schoolArea: z.string().min(2).max(120),
  schoolAddress: z.string().min(4).max(200),
  schoolLandmark: z.string().min(2).max(160),
  schoolPhone: z.string().max(20).optional(),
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

function schoolLocationLabel(parts: {
  schoolArea: string;
  schoolDistrict: string;
  schoolCity: string;
}) {
  return [parts.schoolArea, parts.schoolDistrict, parts.schoolCity]
    .map((item) => item.trim())
    .filter(Boolean)
    .join(", ");
}

function normalizeSchoolPhone(input: string) {
  const raw = input.trim();
  if (!raw) return "";
  const mobile = normalizePakistanPhone(raw);
  if (mobile) return mobile;
  const digits = raw.replace(/[^\d+]/g, "");
  if (digits.replace(/\D/g, "").length >= 7) return raw;
  return null;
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
          applicantRole: true,
          schoolName: true,
          schoolCampus: true,
          schoolLocation: true,
          schoolCity: true,
          schoolDistrict: true,
          schoolArea: true,
          schoolAddress: true,
          schoolLandmark: true,
          schoolPhone: true,
          schoolType: true,
          schoolBoard: true,
          schoolLevel: true,
          schoolGender: true,
          schoolShift: true,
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
            schoolPhone: application.schoolPhone.startsWith("+92")
              ? phoneDigits(application.schoolPhone)
              : application.schoolPhone,
            schoolAddress:
              application.schoolAddress || application.schoolLocation || "",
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

    const schoolPhone = normalizeSchoolPhone(data.schoolPhone || "");
    if (schoolPhone === null) {
      return NextResponse.json(
        { error: "Enter a valid school phone, or leave it empty" },
        { status: 400 },
      );
    }

    const name = data.name.trim();
    const email = data.email.trim().toLowerCase();
    const applicantRole = data.applicantRole;
    const schoolName = data.schoolName.trim();
    const schoolCampus = (data.schoolCampus || "").trim();
    const schoolCity = data.schoolCity.trim();
    const schoolDistrict = data.schoolDistrict.trim();
    const schoolArea = data.schoolArea.trim();
    const schoolAddress = data.schoolAddress.trim();
    const schoolLandmark = data.schoolLandmark.trim();
    const schoolType = data.schoolType;
    const schoolBoard = data.schoolBoard;
    const schoolLevel = data.schoolLevel;
    const schoolGender = data.schoolGender;
    const schoolShift = data.schoolShift;
    const schoolLocation = schoolLocationLabel({
      schoolArea,
      schoolDistrict,
      schoolCity,
    });

    const existing = await prisma.teacherApplication.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });

    const payload = {
      userId: user.id,
      name,
      email,
      phone,
      applicantRole,
      schoolName,
      schoolCampus,
      schoolLocation,
      schoolCity,
      schoolDistrict,
      schoolArea,
      schoolAddress,
      schoolLandmark,
      schoolPhone,
      schoolType,
      schoolBoard,
      schoolLevel,
      schoolGender,
      schoolShift,
      subjects: "",
    };

    const application = existing
      ? await prisma.teacherApplication.update({
          where: { id: existing.id },
          data: payload,
        })
      : await prisma.teacherApplication.create({ data: payload });

    const html = `
      <h2 style="margin:0 0 12px;font-size:20px;color:#654321;">Teacher researcher application</h2>
      <p style="margin:0 0 14px;">${existing ? "An applicant updated" : "An applicant sent"} an application for the 10-day teacher researcher role.</p>
      <p style="margin:0 0 6px;"><strong>Name:</strong> ${escapeHtml(name)}</p>
      <p style="margin:0 0 6px;"><strong>Email:</strong> ${escapeHtml(email)}</p>
      <p style="margin:0 0 6px;"><strong>Phone:</strong> ${escapeHtml(phone)}</p>
      <p style="margin:0 0 6px;"><strong>Role at school:</strong> ${escapeHtml(applicantRole)}</p>
      <p style="margin:0 0 6px;"><strong>School:</strong> ${escapeHtml(schoolName)}</p>
      <p style="margin:0 0 6px;"><strong>Campus / branch:</strong> ${escapeHtml(schoolCampus || "Not shared")}</p>
      <p style="margin:0 0 6px;"><strong>School type:</strong> ${escapeHtml(schoolType)}</p>
      <p style="margin:0 0 6px;"><strong>Board:</strong> ${escapeHtml(schoolBoard)}</p>
      <p style="margin:0 0 6px;"><strong>Level:</strong> ${escapeHtml(schoolLevel)}</p>
      <p style="margin:0 0 6px;"><strong>Gender:</strong> ${escapeHtml(schoolGender)}</p>
      <p style="margin:0 0 6px;"><strong>Shift:</strong> ${escapeHtml(schoolShift)}</p>
      <p style="margin:0 0 6px;"><strong>City:</strong> ${escapeHtml(schoolCity)}</p>
      <p style="margin:0 0 6px;"><strong>District:</strong> ${escapeHtml(schoolDistrict)}</p>
      <p style="margin:0 0 6px;"><strong>Area:</strong> ${escapeHtml(schoolArea)}</p>
      <p style="margin:0 0 6px;"><strong>School address:</strong> ${escapeHtml(schoolAddress)}</p>
      <p style="margin:0 0 6px;"><strong>Landmark:</strong> ${escapeHtml(schoolLandmark)}</p>
      <p style="margin:0 0 6px;"><strong>School phone:</strong> ${escapeHtml(schoolPhone || "Not shared")}</p>
    `;

    const result = await sendAppEmail({
      to: FEEDBACK_TO_EMAIL,
      replyTo: email,
      subject: `Teacher researcher: ${name} · ${schoolName}`,
      html: brandedEmailHtml(html),
    });

    if (!result.sent) {
      console.error("[teacher researcher application saved, email not sent]", {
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
