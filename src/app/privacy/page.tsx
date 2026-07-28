import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "@/components/SiteShell";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How icandonate collects, uses, and protects your personal information.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <SiteShell>
      <article className="mx-auto max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-moss">
          Legal
        </p>
        <h1 className="mt-3 font-display text-4xl font-semibold text-wall">
          Privacy Policy
        </h1>
        <p className="mt-3 text-sm text-ink-soft">
          Last updated: {new Date().toLocaleDateString("en-GB", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </p>

        <div className="prose-ic mt-10 space-y-8 text-base leading-relaxed text-ink-muted">
          <section>
            <h2 className="font-display text-xl font-semibold text-ink">
              Who we are
            </h2>
            <p className="mt-2">
              icandonate (&quot;we&quot;, &quot;us&quot;) operates{" "}
              <Link href="/" className="font-semibold text-wall underline">
                icandonate.com
              </Link>
              , a local platform for verified book sharing and social
              assistance in Karachi.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-semibold text-ink">
              What we collect
            </h2>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>Account details: name, email, phone, and area preference</li>
              <li>Listing and assistance request content you submit</li>
              <li>Messages and contact actions between members</li>
              <li>
                Documents you upload for verification (for example fee vouchers)
              </li>
              <li>Basic technical logs needed to keep the service secure</li>
            </ul>
          </section>

          <section>
            <h2 className="font-display text-xl font-semibold text-ink">
              How we use it
            </h2>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>Create and manage your account</li>
              <li>Show listings and verified assistance cases</li>
              <li>Enable messaging and safe local handovers</li>
              <li>Run verification and fraud checks on assistance requests</li>
              <li>Send transactional emails (welcome, verify, updates)</li>
            </ul>
          </section>

          <section>
            <h2 className="font-display text-xl font-semibold text-ink">
              Sharing
            </h2>
            <p className="mt-2">
              We do not sell your personal data. We may share limited details with
              other members when you choose to list or contact them, and with
              service providers (hosting, email) that help run the product under
              confidentiality.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-semibold text-ink">
              Your choices
            </h2>
            <p className="mt-2">
              You can update profile settings, delete listings, or request
              account deletion from Settings. For privacy questions, use{" "}
              <Link href="/contact" className="font-semibold text-wall underline">
                Contact Us
              </Link>
              .
            </p>
          </section>
        </div>
      </article>
    </SiteShell>
  );
}
