import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "@/components/SiteShell";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "Terms for using icandonate: book listings, verified assistance, donations, and community conduct.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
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
          Terms of Service
        </h1>
        <p className="mt-3 text-sm text-ink-soft">Last updated: {updated}</p>
        <p className="mt-4 text-base leading-relaxed text-ink-muted">
          These terms govern your use of icandonate. Please read them carefully.
          By creating an account or using the site, you agree to these terms and
          our{" "}
          <Link href="/privacy" className="font-semibold text-wall underline">
            Privacy Policy
          </Link>
          .
        </p>

        <div className="mt-10 space-y-8 text-base leading-relaxed text-ink-muted">
          <section>
            <h2 className="font-display text-xl font-semibold text-ink">
              1. The service
            </h2>
            <p className="mt-2">
              icandonate is a local platform to (a) list and find used school
              books and (b) request or support verified education fee
              assistance. We provide tools and verification processes. We are
              not a bank, school, or charity trustee for every case unless
              stated otherwise in a specific campaign process.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-semibold text-ink">
              2. Accounts
            </h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>Provide accurate information and keep it updated</li>
              <li>Keep your password and login secure</li>
              <li>You are responsible for activity under your account</li>
              <li>
                We may suspend accounts that break these terms or put others at
                risk
              </li>
            </ul>
          </section>

          <section>
            <h2 className="font-display text-xl font-semibold text-ink">
              3. Book listings & meetups
            </h2>
            <p className="mt-2">
              Listings are agreements between members. Arrange handovers
              carefully in safe public places. icandonate does not guarantee
              item condition, pricing honesty, or meetup safety. Prefer school
              or public meetup points. Report abuse via{" "}
              <Link href="/contact" className="font-semibold text-wall underline">
                Contact Us
              </Link>
              .
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-semibold text-ink">
              4. Assistance requests & donations
            </h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>
                Fee assistance requires documents and admin verification before
                public listing
              </li>
              <li>
                False documents, duplicate claims, or misleading stories may
                lead to rejection and account action
              </li>
              <li>
                Approved donations for fee campaigns are paid to the verified
                institution, not as cash to the student, according to our
                process
              </li>
              <li>
                Creators may mark a live request as done or delete it (when no
                donations exist); done/deleted requests leave open listings
              </li>
              <li>
                Donors should only give through the platform payment flow shown
                on the campaign page
              </li>
            </ul>
          </section>

          <section>
            <h2 className="font-display text-xl font-semibold text-ink">
              5. Acceptable use
            </h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>No fraud, spam, harassment, hate, or illegal content</li>
              <li>No scraping or misuse of member contacts</li>
              <li>No sharing of OTPs, passwords, or financial secrets in chat</li>
              <li>Respect local laws and school / institution rules</li>
            </ul>
          </section>

          <section>
            <h2 className="font-display text-xl font-semibold text-ink">
              6. Content you post
            </h2>
            <p className="mt-2">
              You keep ownership of your content, but you grant icandonate a
              license to host, display, and process it to run the service. Do
              not post content you do not have rights to share.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-semibold text-ink">
              7. Disclaimer
            </h2>
            <p className="mt-2">
              The service is provided &quot;as is.&quot; We work hard to keep
              verification reliable, but we cannot promise uninterrupted access
              or that every member will act honestly. To the extent allowed by
              law, icandonate is not liable for indirect losses from meetups,
              member disputes, or third-party payment delays.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-semibold text-ink">
              8. Changes & contact
            </h2>
            <p className="mt-2">
              We may update these terms as features grow. Continued use after
              changes means you accept the updated terms. Questions? Use{" "}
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
