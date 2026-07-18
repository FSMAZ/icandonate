import { NextResponse } from "next/server";
import { z } from "zod";
import { FEEDBACK_TO_EMAIL } from "@/lib/config";
import { normalizePakistanPhone, sendAppEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

const schema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  phone: z.string().min(10).max(20),
  city: z.string().min(2).max(80),
  area: z.string().min(2).max(120),
  address: z.string().max(200).optional(),
  hoursPerWeek: z.enum([
    "1-3",
    "4-6",
    "7-10",
    "10+",
  ]),
  mode: z.enum(["on_ground", "digital", "both"]),
  notes: z.string().max(1000).optional(),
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

    const data = parsed.data;
    const phone = normalizePakistanPhone(data.phone);
    if (!phone) {
      return NextResponse.json(
        { error: "Enter a valid Pakistani mobile (3XXXXXXXXX)" },
        { status: 400 },
      );
    }

    const modeLabel =
      data.mode === "on_ground"
        ? "On ground"
        : data.mode === "digital"
          ? "Digital"
          : "Both (on ground + digital)";

    const hoursLabel = `${data.hoursPerWeek} hours / week`;

    const html = `
      <div style="font-family:Arial,sans-serif;line-height:1.5;color:#2a1c12">
        <h2>New volunteer interest - icandonate</h2>
        <p><strong>Name:</strong> ${escapeHtml(data.name)}</p>
        <p><strong>Email:</strong> ${escapeHtml(data.email)}</p>
        <p><strong>Phone:</strong> ${escapeHtml(phone)}</p>
        <p><strong>City:</strong> ${escapeHtml(data.city)}</p>
        <p><strong>Area:</strong> ${escapeHtml(data.area)}</p>
        ${
          data.address?.trim()
            ? `<p><strong>Address:</strong> ${escapeHtml(data.address.trim())}</p>`
            : ""
        }
        <p><strong>Time available:</strong> ${escapeHtml(hoursLabel)}</p>
        <p><strong>Mode:</strong> ${escapeHtml(modeLabel)}</p>
        ${
          data.notes?.trim()
            ? `<p><strong>Notes:</strong></p><p style="white-space:pre-wrap">${escapeHtml(data.notes.trim())}</p>`
            : ""
        }
      </div>
    `;

    const result = await sendAppEmail({
      to: FEEDBACK_TO_EMAIL,
      subject: `Volunteer: ${data.name} (${data.city})`,
      html,
    });

    if (!result.sent) {
      console.info("[volunteer interest]", { ...data, phone });
    }

    return NextResponse.json({ ok: true, emailed: result.sent });
  } catch (error) {
    console.error("Volunteer form error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 },
    );
  }
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
