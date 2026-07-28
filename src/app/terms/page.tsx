import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "@/components/SiteShell";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "Terms for using icandonate - book listings, verification, and community conduct.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <SiteShell>
      <article className="mx-auto max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-moss">
          Legal
        </p>
        <h1 className="mt-3 font-display text-4xl font-semibold text-wall">
          Terms of Service
        </h1>
        <p className="mt-3 text-sm text-ink-soft">
          Last updated: {new Date().toLocaleDateString("en-GB", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </p>

        <div className="mt-10 space-y-8 text-base leading-relaxed text-ink-muted">
          <section>
            <h2 className="font-display text-xl font-semibold text-ink">
              Using icandonate
            </h2>
            <p className="mt-2">
              By creating an account or using the site, you agree to these terms.
              The platform helps neighbours share used books and request
              verified assistance. You must provide accurate information and keep
              your login secure.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-semibold text-ink">
              Listings and meetups
            </h2>
            <p className="mt-2">
              Book listings are between members. Arrange handovers carefully.
              icandonate does not guarantee item condition, payment between
              parties, or meetup safety. Report abuse via{" "}
              <Link href="/contact" className="font-semibold text-wall underline">
                Contact Us
              </Link>
              .
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-semibold text-ink">
              Assistance requests
            </h2>
            <p className="mt-2">
              Fee and medical assistance cases require verification. Submitting
              false documents or duplicate claims may lead to rejection and
              account action. Donations for approved cases are paid to verified
              institutions, not as cash to requesters, according to our process.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-semibold text-ink">
              Acceptable use
            </h2>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>No fraud, spam, harassment, or illegal content</li>
              <li>No scraping or misuse of member contact details</li>
              <li>Respect local laws and school / institution rules</li>
            </ul>
          </section>

          <section>
            <h2 className="font-display text-xl font-semibold text-ink">
              Changes
            </h2>
            <p className="mt-2">
              We may update these terms as the product grows. Continued use
              after changes means you accept the updated terms. See also our{" "}
              <Link href="/privacy" className="font-semibold text-wall underline">
                Privacy Policy
              </Link>
              .
            </p>
          </section>
        </div>
      </article>
    </SiteShell>
  );
}
