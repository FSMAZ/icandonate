import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { MAIL_FROM_HELLO } from "@/lib/config";
import { sendAppEmail, brandedEmailHtml } from "@/lib/email";

export type NotifyEvent = {
  eventType: string;
  recipient: string;
  subject: string;
  body: string;
  payload?: Record<string, unknown>;
};

/** Enqueue + best-effort send. Engines never talk to Resend directly. */
export async function enqueueNotification(event: NotifyEvent) {
  const row = await prisma.notificationOutbox.create({
    data: {
      eventType: event.eventType,
      channel: "email",
      recipient: event.recipient,
      subject: event.subject,
      body: event.body,
      payload:
        event.payload === undefined
          ? undefined
          : (event.payload as Prisma.InputJsonValue),
      status: "PENDING",
    },
  });

  try {
    const result = await sendAppEmail({
      to: event.recipient,
      from: MAIL_FROM_HELLO,
      subject: event.subject,
      html: brandedEmailHtml(
        `<p style="margin:0;">${event.body.replace(/\n/g, "<br/>")}</p>`,
      ),
    });
    await prisma.notificationOutbox.update({
      where: { id: row.id },
      data: {
        status: result.sent ? "SENT" : "FAILED",
        attempts: 1,
        processedAt: new Date(),
        lastError: result.sent ? "" : "Email provider not configured or send failed",
      },
    });
  } catch (e) {
    await prisma.notificationOutbox.update({
      where: { id: row.id },
      data: {
        status: "FAILED",
        attempts: 1,
        processedAt: new Date(),
        lastError: e instanceof Error ? e.message : "send failed",
      },
    });
  }

  return row;
}
