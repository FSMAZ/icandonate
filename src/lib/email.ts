import crypto from "crypto";
import { getSiteUrl } from "@/lib/config";

export function createEmailVerifyToken() {
  return crypto.randomBytes(32).toString("hex");
}

export function normalizePakistanPhone(input: string): string | null {
  const raw = input.replace(/[\s-]/g, "").trim();
  const digits = raw.startsWith("+92")
    ? raw.slice(3)
    : raw.startsWith("92") && raw.length >= 12
      ? raw.slice(2)
      : raw.startsWith("0")
        ? raw.slice(1)
        : raw;

  if (!/^3\d{9}$/.test(digits)) return null;
  return `+92${digits}`;
}

export type EmailAttachment = {
  filename: string;
  content: Buffer;
  mimeType: string;
};

type ParsedFrom = { name: string; address: string };

function parseFromAddress(raw: string): ParsedFrom {
  const value = raw.trim();
  const named = value.match(/^(.*)<([^>]+)>$/);
  if (named) {
    return {
      name: named[1].trim().replace(/^["']|["']$/g, "") || "icandonate",
      address: named[2].trim(),
    };
  }
  return { name: "icandonate", address: value };
}

function defaultFrom(from?: string): ParsedFrom {
  return parseFromAddress(
    from?.trim() ||
      process.env.EMAIL_FROM?.trim() ||
      "icandonate <hello@icandonate.com>",
  );
}

function htmlToText(html: string) {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<\/h[1-6]>/gi, "\n\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

async function sendViaCloudflare(input: {
  to: string;
  subject: string;
  html: string;
  from?: string;
  replyTo?: string;
  attachments?: EmailAttachment[];
}): Promise<boolean> {
  const token = process.env.CLOUDFLARE_API_TOKEN?.trim();
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
  if (!token || !accountId) return false;

  const from = defaultFrom(input.from);
  const body: Record<string, unknown> = {
    to: input.to,
    from: { address: from.address, name: from.name },
    subject: input.subject,
    html: input.html,
    text: htmlToText(input.html) || input.subject,
  };
  if (input.replyTo) {
    body.reply_to = { address: input.replyTo };
  }
  if (input.attachments?.length) {
    body.attachments = input.attachments.map((file) => ({
      content: file.content.toString("base64"),
      filename: file.filename,
      type: file.mimeType,
      disposition: "attachment",
    }));
  }

  const res = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/email/sending/send`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    },
  );
  const payload = (await res.json().catch(() => null)) as
    | { success?: boolean; errors?: unknown }
    | null;
  if (!res.ok || !payload?.success) {
    console.error("Cloudflare email send failed:", payload ?? res.status);
    return false;
  }
  return true;
}

async function sendViaResend(input: {
  to: string;
  subject: string;
  html: string;
  from?: string;
  replyTo?: string;
  attachments?: EmailAttachment[];
}): Promise<boolean> {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) return false;

  const from = defaultFrom(input.from);
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: `${from.name} <${from.address}>`,
      to: input.to,
      subject: input.subject,
      html: input.html,
      ...(input.replyTo ? { reply_to: input.replyTo } : {}),
      ...(input.attachments?.length
        ? {
            attachments: input.attachments.map((file) => ({
              filename: file.filename,
              content: file.content.toString("base64"),
            })),
          }
        : {}),
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    console.error("Email send failed:", text);
    return false;
  }
  return true;
}

export async function sendAppEmail({
  to,
  subject,
  html,
  from,
  replyTo,
  attachments,
}: {
  to: string;
  subject: string;
  html: string;
  from?: string;
  replyTo?: string;
  attachments?: EmailAttachment[];
}): Promise<{ sent: boolean; previewHtml?: string }> {
  const cloudflareReady = Boolean(
    process.env.CLOUDFLARE_API_TOKEN?.trim() &&
      process.env.CLOUDFLARE_ACCOUNT_ID?.trim(),
  );

  if (cloudflareReady) {
    const sent = await sendViaCloudflare({
      to,
      subject,
      html,
      from,
      replyTo,
      attachments,
    });
    if (sent) return { sent: true };
  }

  if (process.env.RESEND_API_KEY?.trim()) {
    const sent = await sendViaResend({
      to,
      subject,
      html,
      from,
      replyTo,
      attachments,
    });
    if (sent) return { sent: true };
    return { sent: false, previewHtml: html };
  }

  console.info("[icandonate email: configure Cloudflare Email Sending]", {
    to,
    subject,
  });
  console.info(html);
  return { sent: false, previewHtml: html };
}

function emailShell(inner: string) {
  const site = getSiteUrl();
  const logoUrl = `${site}/images/logo_light.png`;
  return `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /></head>
<body style="margin:0;padding:0;background:#F3EBE0;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#F3EBE0;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#FFF9F1;border:1px solid #E5D9C8;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="padding:24px 28px 16px;background:#654321;">
              <a href="${site}" style="text-decoration:none;">
                <img src="${logoUrl}" alt="icandonate" width="180" height="auto" style="display:block;max-width:180px;height:auto;border:0;" />
              </a>
              <p style="margin:10px 0 0;font-family:Arial,sans-serif;font-size:13px;color:#E8DCC8;">Sharing is Caring. Verified. Trusted. Local.</p>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#2A1F14;">
              ${inner}
            </td>
          </tr>
          <tr>
            <td style="padding:0 28px 28px;font-family:Arial,sans-serif;font-size:12px;line-height:1.5;color:#8A7460;">
              <p style="margin:0;">You're receiving this because you joined <a href="${site}" style="color:#654321;text-decoration:none;">icandonate.com</a>.</p>
              <p style="margin:8px 0 0;">Questions? Reply to this email or write to <a href="mailto:hello@icandonate.com" style="color:#654321;text-decoration:none;">hello@icandonate.com</a>.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/** Wrap any email body in the branded shell (logo header). */
export function brandedEmailHtml(inner: string) {
  return emailShell(inner);
}

/** Signup welcome + email verification in one clean message. */
export function welcomeVerifyEmailHtml(name: string, verifyUrl: string) {
  const first = name.trim().split(/\s+/)[0] || "there";
  return emailShell(`
    <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;letter-spacing:-0.02em;color:#654321;">Welcome, ${escapeHtml(first)}</h1>
    <p style="margin:0 0 14px;">Thanks for joining icandonate. Give books a second life with neighbours you can trust.</p>
    <p style="margin:0 0 18px;">One quick step: confirm your email so you can list books, browse, and message safely.</p>
    <p style="margin:0 0 22px;">
      <a href="${verifyUrl}" style="display:inline-block;background:#654321;color:#F3EBE0;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:600;font-size:15px;">
        Confirm my email
      </a>
    </p>
    <p style="margin:0 0 8px;font-size:13px;color:#6B5745;">Or copy this link:</p>
    <p style="margin:0 0 16px;font-size:12px;word-break:break-all;color:#6B5745;">${verifyUrl}</p>
    <p style="margin:0;font-size:13px;color:#6B5745;">This link expires in 24 hours.</p>
  `);
}

/** Welcome for Google sign-up (already verified). */
export function welcomeEmailHtml(name: string) {
  const first = name.trim().split(/\s+/)[0] || "there";
  const site = getSiteUrl();
  return emailShell(`
    <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;letter-spacing:-0.02em;color:#654321;">Welcome, ${escapeHtml(first)}</h1>
    <p style="margin:0 0 14px;">You're in. icandonate helps you buy, sell, or donate used books with a verified local community in Karachi.</p>
    <p style="margin:0 0 8px;font-weight:600;color:#654321;">What you can do next</p>
    <ul style="margin:0 0 18px;padding-left:18px;color:#3D2E22;">
      <li style="margin-bottom:6px;">Browse listings near your school or area</li>
      <li style="margin-bottom:6px;">Post books you no longer need</li>
      <li style="margin-bottom:6px;">Message members and arrange a safe handover</li>
    </ul>
    <p style="margin:0 0 8px;">
      <a href="${site}/listings" style="display:inline-block;background:#654321;color:#F3EBE0;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:600;font-size:15px;">
        Open listings
      </a>
    </p>
  `);
}

/** @deprecated use welcomeVerifyEmailHtml */
export function verificationEmailHtml(name: string, verifyUrl: string) {
  return welcomeVerifyEmailHtml(name, verifyUrl);
}

export function passwordResetEmailHtml(name: string, resetUrl: string) {
  const first = name.trim().split(/\s+/)[0] || "there";
  return emailShell(`
    <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;letter-spacing:-0.02em;color:#654321;">Reset your password</h1>
    <p style="margin:0 0 14px;">Hi ${escapeHtml(first)}, we got a request to reset your icandonate password.</p>
    <p style="margin:0 0 18px;">Click the button below to choose a new password. If you did not ask for this, you can ignore this email.</p>
    <p style="margin:0 0 22px;">
      <a href="${resetUrl}" style="display:inline-block;background:#654321;color:#F3EBE0;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:600;font-size:15px;">
        Set new password
      </a>
    </p>
    <p style="margin:0 0 8px;font-size:13px;color:#6B5745;">Or copy this link:</p>
    <p style="margin:0 0 16px;font-size:12px;word-break:break-all;color:#6B5745;">${resetUrl}</p>
    <p style="margin:0;font-size:13px;color:#6B5745;">This link expires in 1 hour.</p>
  `);
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
