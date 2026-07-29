import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "@/components/SiteShell";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How icandonate collects, uses, stores, and protects your personal information in Pakistan.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  const updated = new Date().toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <SiteShell>
      <article className="mx-auto max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-moss">
          Legal
        </p>
        <h1 className="mt-3 font-display text-4xl font-semibold text-wall">
          Privacy Policy
        </h1>
        <p className="mt-3 text-sm text-ink-soft">Last updated: {updated}</p>
        <p className="mt-4 text-base leading-relaxed text-ink-muted">
          This policy explains what information icandonate collects, why we
          collect it, how we protect it, and the choices you have. We built
          icandonate for local trust. Privacy is part of that trust.
        </p>

        <div className="mt-10 space-y-8 text-base leading-relaxed text-ink-muted">
          <section>
            <h2 className="font-display text-xl font-semibold text-ink">
              1. Who we are
            </h2>
            <p className="mt-2">
              icandonate (&quot;we&quot;, &quot;us&quot;) operates{" "}
              <Link href="/" className="font-semibold text-wall underline">
                icandonate.com
              </Link>
              . We help people in Karachi share used school books and request
              verified fee assistance. Contact us anytime via{" "}
              <Link href="/contact" className="font-semibold text-wall underline">
                Contact Us
              </Link>
              .
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-semibold text-ink">
              2. Information we collect
            </h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>
                <strong className="text-ink">Account details:</strong> name,
                email, phone (if provided), area preference, and profile photo
                from Google sign-in when you use it.
              </li>
              <li>
                <strong className="text-ink">Listings & assist requests:</strong>{" "}
                school, class, book details, fee amounts, guardian details, and
                the story you write.
              </li>
              <li>
                <strong className="text-ink">Documents:</strong> fee vouchers,
                result cards, and other proof you upload for verification.
                These stay private until admin review and are not public by
                default.
              </li>
              <li>
                <strong className="text-ink">Messages:</strong> conversations
                you send through the Messages tab about listings.
              </li>
              <li>
                <strong className="text-ink">Donations:</strong> amount, payment
                method reference, and optional donor display name.
              </li>
              <li>
                <strong className="text-ink">Technical data:</strong> basic logs
                (IP, device/browser type, pages visited) used for security and
                reliability.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="font-display text-xl font-semibold text-ink">
              3. How we use your information
            </h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>Create and secure your account</li>
              <li>Show book listings and verified assistance campaigns</li>
              <li>Enable messaging and safe local coordination</li>
              <li>Run admin verification and fraud checks on assist requests</li>
              <li>Confirm donations and issue receipts where applicable</li>
              <li>
                Send transactional emails (welcome, verification, status
                updates)
              </li>
              <li>Improve product quality and prevent abuse</li>
            </ul>
            <p className="mt-3">
              We do <strong className="text-ink">not</strong> sell your personal
              data. We do not use your documents for advertising.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-semibold text-ink">
              4. Sharing
            </h2>
            <p className="mt-2">
              We may share limited information with: other members when you list
              or message them; institutions involved in verified fee payments;
              service providers that host the app, database, or email (under
              confidentiality); and authorities if required by law.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-semibold text-ink">
              5. Retention & security
            </h2>
            <p className="mt-2">
              We keep account and request data while your account is active and
              for a reasonable period afterward for audit, dispute, and legal
              needs. Uploaded proofs are stored securely and accessed by
              verification staff. No system is perfect; we take practical steps
              to protect your data and ask you to keep your login private.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-semibold text-ink">
              6. Your choices
            </h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>Update profile and preferences in Settings</li>
              <li>Delete or close your own listings / assist requests where allowed</li>
              <li>Request account deletion from Settings or Contact Us</li>
              <li>Ask what data we hold about you via Contact Us</li>
            </ul>
          </section>

          <section>
            <h2 className="font-display text-xl font-semibold text-ink">
              7. Children
            </h2>
            <p className="mt-2">
              Assist requests often relate to students. Guardians should submit
              accurate information. Accounts should be created by adults or with
              guardian oversight.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-semibold text-ink">
              8. Changes
            </h2>
            <p className="mt-2">
              We may update this policy as the product grows. The &quot;Last
              updated&quot; date will change. Continued use means you accept the
              updated policy. See also our{" "}
              <Link href="/terms" className="font-semibold text-wall underline">
                Terms of Service
              </Link>
              .
            </p>
          </section>
        </div>
      </article>
    </SiteShell>
  );
}
