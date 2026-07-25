import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { FEEDBACK_TO_EMAIL } from "@/lib/config";
import { normalizePakistanPhone, sendAppEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const schema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  phone: z.string().min(10).max(20),
  city: z.string().min(2).max(80),
  areaId: z.string().min(1, "Select your area"),
  address: z.string().max(200).optional(),
  hoursPerWeek: z.enum(["1-3", "4-6", "7-10", "10+"]),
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

    const area = await prisma.area.findFirst({
      where: { id: data.areaId, isActive: true },
      select: { id: true, name: true, district: true },
    });
    if (!area) {
      return NextResponse.json(
        { error: "Select a valid area" },
        { status: 400 },
      );
    }

    const session = await getServerSession(authOptions);
    const userId = session?.user?.id ?? null;

    const modeLabel =
      data.mode === "on_ground"
        ? "On ground"
        : data.mode === "digital"
          ? "Digital"
          : "Both (on ground + digital)";

    const hoursLabel = `${data.hoursPerWeek} hours / week`;
    const areaLabel = `${area.name} (${area.district})`;

    const interest = await prisma.volunteerInterest.create({
      data: {
        userId,
        name: data.name.trim(),
        email: data.email.trim().toLowerCase(),
        phone,
        city: data.city.trim(),
        areaId: area.id,
        areaName: areaLabel,
        address: data.address?.trim() || "",
        hoursPerWeek: data.hoursPerWeek,
        mode: data.mode,
        notes: data.notes?.trim() || "",
      },
    });

    const html = `
      <div style="font-family:Arial,sans-serif;line-height:1.5;color:#2a1c12">
        <h2>New volunteer interest - icandonate</h2>
        <p><strong>Name:</strong> ${escapeHtml(data.name)}</p>
        <p><strong>Email:</strong> ${escapeHtml(data.email)}</p>
        <p><strong>Phone:</strong> ${escapeHtml(phone)}</p>
        <p><strong>City:</strong> ${escapeHtml(data.city)}</p>
        <p><strong>Area:</strong> ${escapeHtml(areaLabel)}</p>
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
        <p style="margin-top:16px;color:#666;font-size:12px">Also saved in admin: /admin/volunteers (id ${escapeHtml(interest.id)})</p>
      </div>
    `;

    const result = await sendAppEmail({
      to: FEEDBACK_TO_EMAIL,
      subject: `Volunteer: ${data.name} (${area.name})`,
      html,
    });

    if (!result.sent) {
      console.info("[volunteer interest]", {
        id: interest.id,
        email: data.email,
        area: areaLabel,
        phone,
      });
    }

    return NextResponse.json({ ok: true, emailed: result.sent, id: interest.id });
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
