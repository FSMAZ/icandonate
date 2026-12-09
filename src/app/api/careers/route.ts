import { NextResponse } from "next/server";
import { z } from "zod";
import {
  FEEDBACK_TO_EMAIL,
  TEACHER_EXPERIENCE,
  TEACHER_GRADES,
  TEACHER_MODES,
  TEACHER_SUBJECTS,
} from "@/lib/config";
import {
  brandedEmailHtml,
  normalizePakistanPhone,
  sendAppEmail,
} from "@/lib/email";

export const dynamic = "force-dynamic";

const experienceValues = TEACHER_EXPERIENCE.map((item) => item.value) as [
  (typeof TEACHER_EXPERIENCE)[number]["value"],
  ...(typeof TEACHER_EXPERIENCE)[number]["value"][],
];

const modeValues = TEACHER_MODES.map((item) => item.value) as [
  (typeof TEACHER_MODES)[number]["value"],
  ...(typeof TEACHER_MODES)[number]["value"][],
];

const schema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  phone: z.string().min(10).max(20),
  city: z.string().min(2).max(80),
  subjects: z.array(z.enum(TEACHER_SUBJECTS)).min(1).max(TEACHER_SUBJECTS.length),
  grades: z.array(z.enum(TEACHER_GRADES)).min(1).max(TEACHER_GRADES.length),
  qualification: z.string().min(2).max(160),
  experience: z.enum(experienceValues),
  mode: z.enum(modeValues),
  about: z.string().min(20).max(2000),
});

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function labelFor<T extends { value: string; label: string }>(
  options: readonly T[],
  value: string,
) {
  return options.find((item) => item.value === value)?.label ?? value;
}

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
    const city = data.city.trim();
    const qualification = data.qualification.trim();
    const about = data.about.trim();
    const experience = labelFor(TEACHER_EXPERIENCE, data.experience);
    const mode = labelFor(TEACHER_MODES, data.mode);

    const html = `
      <h2 style="margin:0 0 12px;font-size:20px;color:#654321;">Teacher application</h2>
      <p style="margin:0 0 14px;">Someone applied for the teacher role on icandonate.</p>
      <p style="margin:0 0 6px;"><strong>Name:</strong> ${escapeHtml(name)}</p>
      <p style="margin:0 0 6px;"><strong>Email:</strong> ${escapeHtml(email)}</p>
      <p style="margin:0 0 6px;"><strong>Phone:</strong> ${escapeHtml(phone)}</p>
      <p style="margin:0 0 6px;"><strong>City:</strong> ${escapeHtml(city)}</p>
      <p style="margin:0 0 6px;"><strong>Subjects:</strong> ${escapeHtml(data.subjects.join(", "))}</p>
      <p style="margin:0 0 6px;"><strong>Classes:</strong> ${escapeHtml(data.grades.join(", "))}</p>
      <p style="margin:0 0 6px;"><strong>Qualification:</strong> ${escapeHtml(qualification)}</p>
      <p style="margin:0 0 6px;"><strong>Experience:</strong> ${escapeHtml(experience)}</p>
      <p style="margin:0 0 6px;"><strong>How they can teach:</strong> ${escapeHtml(mode)}</p>
      <p style="margin:14px 0 6px;"><strong>About them:</strong></p>
      <p style="margin:0;white-space:pre-wrap;">${escapeHtml(about)}</p>
    `;

    const result = await sendAppEmail({
      to: FEEDBACK_TO_EMAIL,
      replyTo: email,
      subject: `Teacher application: ${name}`,
      html: brandedEmailHtml(html),
    });

    if (!result.sent) {
      console.error("[teacher application not emailed]", { name, email, phone });
      return NextResponse.json(
        {
          error:
            "Could not send your application right now. Please try again in a few minutes.",
        },
        { status: 502 },
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Career application error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 },
    );
  }
}
