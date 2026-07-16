import Link from "next/link";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { SUPPORT_BANK } from "@/lib/config";

export const metadata = {
  title: "Support us · icandonate",
  description: "Support icandonate so local book sharing can keep growing.",
};

export default function SupportUsPage() {
  return (
    <div className="min-h-screen text-ink">
      <LandingHeader />
      <main className="mx-auto max-w-2xl px-4 pb-20 pt-[6.5rem] sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-moss">
          Support us
        </p>
        <h1 className="mt-3 font-display text-display-lg font-semibold text-wall">
          Help keep local giving going
        </h1>
        <p className="mt-4 text-base leading-relaxed text-ink-muted sm:text-lg">
          icandonate is built to help neighbours share used books with trust —
          so families save money, reduce waste, and give learning materials a
          second life. If this mission matters to you, a small contribution
          helps cover hosting, tools, and the time it takes to keep the
          community running.
        </p>
        <p className="mt-3 text-base leading-relaxed text-ink-muted sm:text-lg">
          Every bit of support goes toward making verified, local sharing
          stronger for the people around you.
        </p>

        <div className="panel mt-8">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brown">
            Bank transfer
          </p>
          <dl className="mt-4 space-y-4 text-sm sm:text-base">
            <div>
              <dt className="text-ink-soft">Name</dt>
              <dd className="mt-1 font-semibold tracking-tight text-ink">
                {SUPPORT_BANK.name}
              </dd>
            </div>
            <div>
              <dt className="text-ink-soft">IBAN</dt>
              <dd className="mt-1 break-all font-semibold tracking-tight text-ink">
                {SUPPORT_BANK.iban}
              </dd>
            </div>
            <div>
              <dt className="text-ink-soft">Branch</dt>
              <dd className="mt-1 font-semibold tracking-tight text-ink">
                {SUPPORT_BANK.branch}
              </dd>
            </div>
          </dl>
        </div>

        <Link href="/" className="btn-secondary mt-8 inline-flex">
          ← Back home
        </Link>
      </main>
      <LandingFooter />
    </div>
  );
}
