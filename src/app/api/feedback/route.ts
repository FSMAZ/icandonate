import { NextResponse } from "next/server";
import { z } from "zod";
import {
  FEEDBACK_TO_EMAIL,
  MAIL_CONTACT,
  MAIL_FROM_CONTACT,
} from "@/lib/config";
import { sendAppEmail, brandedEmailHtml } from "@/lib/email";

export const dynamic = "force-dynamic";

const schema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  message: z.string().min(10).max(2000),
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

    const { name, email, message } = parsed.data;
    const isContact = message.startsWith("[Contact Us]");
    const html = `
      <div style="font-family:Arial,sans-serif;line-height:1.5;color:#2a1c12">
        <h2>${isContact ? "New contact message" : "New feedback"} from icandonate</h2>
        <p><strong>Name:</strong> ${escapeHtml(name)}</p>
        <p><strong>Email:</strong> ${escapeHtml(email)}</p>
        <p><strong>Message:</strong></p>
        <p style="white-space:pre-wrap">${escapeHtml(message)}</p>
      </div>
    `;

    const result = await sendAppEmail({
      to: FEEDBACK_TO_EMAIL,
      from: MAIL_FROM_CONTACT,
      replyTo: email.trim(),
      subject: `${isContact ? "Contact" : "Feedback"} from ${name}`,
      html: brandedEmailHtml(html),
    });

    if (!result.sent) {
      console.error("[feedback email not sent]", { name, email });
      return NextResponse.json(
        {
          error:
            `Could not send your message right now. Please email ${MAIL_CONTACT} directly.`,
        },
        { status: 502 },
      );
    }

    return NextResponse.json({ ok: true, emailed: true });
  } catch (error) {
    console.error("Feedback error:", error);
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
