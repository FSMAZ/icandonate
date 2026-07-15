import crypto from "crypto";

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

export async function sendAppEmail({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ sent: boolean; previewHtml?: string }> {
  const key = process.env.RESEND_API_KEY?.trim();
  const from =
    process.env.EMAIL_FROM?.trim() ||
    "icandonate <faizan@icandonate.com>";

  if (key) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to, subject, html }),
    });
    if (!res.ok) {
      const text = await res.text();
      console.error("Email send failed:", text);
      return { sent: false, previewHtml: html };
    }
    return { sent: true };
  }

  console.info("[icandonate email — configure RESEND_API_KEY to send]", {
    to,
    subject,
  });
  console.info(html);
  return { sent: false, previewHtml: html };
}

export function verificationEmailHtml(name: string, verifyUrl: string) {
  return `
    <div style="font-family:Arial,sans-serif;line-height:1.5;color:#2a1c12">
      <h2>Welcome to icandonate, ${name}!</h2>
      <p>Please verify your email to activate your account.</p>
      <p>
        <a href="${verifyUrl}" style="display:inline-block;background:#654321;color:#f3ebe0;padding:12px 18px;border-radius:10px;text-decoration:none;font-weight:600">
          Verify email
        </a>
      </p>
      <p style="font-size:13px;color:#6b5745">Or open this link:<br/>${verifyUrl}</p>
      <p style="font-size:13px;color:#6b5745">This link expires in 24 hours.</p>
    </div>
  `;
}
