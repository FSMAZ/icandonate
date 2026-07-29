import Link from "next/link";
import { CampaignList } from "@/components/assist/CampaignList";
import { MyFeeRequests } from "@/components/assist/MyFeeRequests";
import { getPlugin } from "@/modules/shared/registry";
import { CampaignType } from "@prisma/client";

const STEPS = [
  { n: "01", title: "Request", body: "Submit fees + documents" },
  { n: "02", title: "Verify", body: "Admin reviews privately" },
  { n: "03", title: "Donate", body: "Public gifts to the school" },
  { n: "04", title: "Close", body: "Receipt confirms payment" },
] as const;

export default function FeeAssistBrowsePage({
  searchParams,
}: {
  searchParams?: { submitted?: string };
}) {
  const plugin = getPlugin(CampaignType.EDUCATION_FEES);
  const justSubmitted = searchParams?.submitted === "1";

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <header className="fade-up relative mb-8 overflow-hidden rounded-[1.75rem] border border-border bg-surface">
        <div
          className="pointer-events-none absolute inset-0 opacity-90"
          aria-hidden
          style={{
            background:
              "radial-gradient(ellipse 70% 80% at 0% 0%, color-mix(in srgb, var(--moss) 16%, transparent), transparent 55%), radial-gradient(ellipse 55% 70% at 100% 20%, color-mix(in srgb, var(--wall) 12%, transparent), transparent 50%)",
          }}
        />
        <div className="relative grid gap-8 p-6 sm:p-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-moss">
              Education fees
            </p>
            <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Fee assistance
            </h1>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-ink-muted sm:text-base">
              Verified school-fee help. Donations go to the institution — never
              cash to the student.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link href="/assist/fee/new" className="btn-primary px-5 text-sm">
                Need help
              </Link>
              <Link href="/assist" className="btn-secondary px-5 text-sm">
                All assist
              </Link>
              <Link
                href="/verification#education-fees"
                className="link-quiet self-center px-2"
              >
                How verification works
              </Link>
            </div>
          </div>

          <ol className="grid grid-cols-2 gap-2">
            {STEPS.map((step) => (
              <li
                key={step.n}
                className="rounded-2xl border border-border/80 bg-sand/50 px-3.5 py-3"
              >
                <p className="font-display text-xs font-semibold tracking-wide text-moss">
                  {step.n}
                </p>
                <p className="mt-1 text-sm font-semibold text-ink">
                  {step.title}
                </p>
                <p className="mt-0.5 text-xs leading-snug text-ink-muted">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </header>

      <MyFeeRequests highlightSubmitted={justSubmitted} />

      <section className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-xl font-semibold text-ink">
            Open posts
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Approved fee requests ready for one-shot donations.
          </p>
        </div>
      </section>

      <CampaignList
        type="EDUCATION_FEES"
        newHref={plugin?.newHref}
        browseCta={plugin?.presentation.browseCta}
      />
    </main>
  );
}
