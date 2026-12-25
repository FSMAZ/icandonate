import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import {
  FEEDBACK_TO_EMAIL,
  MAIL_FROM_HR,
  MAIL_HR,
  getSiteUrl,
} from "@/lib/config";
import {
  brandedEmailHtml,
  normalizePakistanPhone,
  sendAppEmail,
} from "@/lib/email";
import { prisma } from "@/lib/prisma";
import {
  isStoredUploadUrl,
  readUpload,
  uploadIdFromUrl,
} from "@/lib/upload-storage";

export const dynamic = "force-dynamic";

const schema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  phone: z.string().min(10).max(20),
  schoolName: z.string().min(2).max(160),
  schoolCity: z.string().min(2).max(80),
  schoolDistrict: z.string().min(2).max(80),
  schoolArea: z.string().min(2).max(120),
  schoolAddress: z.string().min(4).max(200),
  cvUrl: z.string().min(1).optional(),
  cvFileName: z.string().max(180).optional(),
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
          schoolCity: true,
          schoolDistrict: true,
          schoolArea: true,
          schoolAddress: true,
          cvUrl: true,
          cvFileName: true,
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

    const existing = await prisma.teacherApplication.findUnique({
      where: { userId: user.id },
      select: { id: true, cvUrl: true, cvFileName: true },
    });

    const cvUrl = (data.cvUrl || existing?.cvUrl || "").trim();
    const cvFileName = (data.cvFileName || existing?.cvFileName || "").trim();
    if (!cvUrl || !isStoredUploadUrl(cvUrl)) {
      return NextResponse.json({ error: "Upload your CV" }, { status: 400 });
    }
    const cvId = uploadIdFromUrl(cvUrl);
    const cvFile = cvId ? await readUpload(cvId) : null;
    if (!cvFile) {
      return NextResponse.json(
        { error: "Upload your CV again" },
        { status: 400 },
      );
    }

    const name = data.name.trim();
    const email = data.email.trim().toLowerCase();
    const schoolName = data.schoolName.trim();
    const schoolCity = data.schoolCity.trim();
    const schoolDistrict = data.schoolDistrict.trim();
    const schoolArea = data.schoolArea.trim();
    const schoolAddress = data.schoolAddress.trim();
    const schoolLocation = schoolLocationLabel({
      schoolArea,
      schoolDistrict,
      schoolCity,
    });

    const payload = {
      userId: user.id,
      name,
      email,
      phone,
      schoolName,
      schoolLocation,
      schoolCity,
      schoolDistrict,
      schoolArea,
      schoolAddress,
      cvUrl,
      cvFileName: cvFileName || cvFile.fileName,
      subjects: "",
    };

    const application = existing
      ? await prisma.teacherApplication.update({
          where: { id: existing.id },
          data: payload,
        })
      : await prisma.teacherApplication.create({ data: payload });

    const cvLink = `${getSiteUrl()}${cvUrl}`;
    const html = `
      <h2 style="margin:0 0 12px;font-size:20px;color:#654321;">Teacher researcher application</h2>
      <p style="margin:0 0 14px;">${existing ? "An applicant updated" : "An applicant sent"} an application for the 10-day teacher researcher role.</p>
      <p style="margin:0 0 6px;"><strong>Name:</strong> ${escapeHtml(name)}</p>
      <p style="margin:0 0 6px;"><strong>Email:</strong> ${escapeHtml(email)}</p>
      <p style="margin:0 0 6px;"><strong>Phone:</strong> ${escapeHtml(phone)}</p>
      <p style="margin:0 0 6px;"><strong>School:</strong> ${escapeHtml(schoolName)}</p>
      <p style="margin:0 0 6px;"><strong>City:</strong> ${escapeHtml(schoolCity)}</p>
      <p style="margin:0 0 6px;"><strong>District:</strong> ${escapeHtml(schoolDistrict)}</p>
      <p style="margin:0 0 6px;"><strong>Area:</strong> ${escapeHtml(schoolArea)}</p>
      <p style="margin:0 0 6px;"><strong>School address:</strong> ${escapeHtml(schoolAddress)}</p>
      <p style="margin:0 0 6px;"><strong>CV:</strong> ${escapeHtml(payload.cvFileName)} · <a href="${cvLink}">Open CV</a></p>
    `;

    const result = await sendAppEmail({
      to: FEEDBACK_TO_EMAIL,
      from: MAIL_FROM_HR,
      replyTo: email,
      subject: `Teacher researcher: ${name} · ${schoolName}`,
      html: brandedEmailHtml(html),
      attachments: [
        {
          filename: payload.cvFileName,
          content: cvFile.buffer,
          mimeType: cvFile.mimeType,
        },
      ],
    });

    if (!result.sent) {
      console.error("[teacher researcher application saved, email not sent]", {
        id: application.id,
        name,
        email,
        schoolName,
      });
    }

    // Confirm first-time applications only, so edits do not send repeat mail.
    if (!existing) {
      const confirmation = await sendAppEmail({
        to: email,
        from: MAIL_FROM_HR,
        replyTo: MAIL_HR,
        subject: "We received your application · Teacher Researcher",
        html: brandedEmailHtml(`
          <h2 style="margin:0 0 12px;font-size:20px;color:#654321;">We received your application</h2>
          <p style="margin:0 0 14px;">Hi ${escapeHtml(name)}, thank you for applying for the Teacher Researcher role at icandonate.</p>
          <p style="margin:0 0 14px;">Our team will review your details and CV. If there is a fit, we will contact you by email or phone.</p>
          <p style="margin:0 0 6px;"><strong>School:</strong> ${escapeHtml(schoolName)}</p>
          <p style="margin:0 0 14px;"><strong>Location:</strong> ${escapeHtml(schoolLocation)}</p>
          <p style="margin:0;">Have a question? Reply to this email or write to <a href="mailto:${MAIL_HR}" style="color:#654321;">${MAIL_HR}</a>.</p>
        `),
      }).catch((error) => {
        console.error("Career confirmation email error:", error);
        return { sent: false };
      });
      if (!confirmation.sent) {
        console.error("[career confirmation email not sent]", {
          id: application.id,
          email,
        });
      }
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
