import Link from "next/link";
import { CampaignList } from "@/components/assist/CampaignList";
import { MyFeeRequests } from "@/components/assist/MyFeeRequests";
import { getPlugin } from "@/modules/shared/registry";
import { CampaignType } from "@prisma/client";

export default function FeeAssistBrowsePage({
  searchParams,
}: {
  searchParams?: { submitted?: string };
}) {
  const plugin = getPlugin(CampaignType.EDUCATION_FEES);
  const justSubmitted = searchParams?.submitted === "1";

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.12em] text-moss">
            Education fees · Assist listings
          </p>
          <h1 className="font-display text-3xl font-semibold text-ink">
            Fee assistance
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-muted">
            Need-help posts appear here after admin approval, like book
            listings. Give by donating; funds go to the school, never the
            student.
          </p>
          <Link
            href="/verification#education-fees"
            className="mt-2 inline-block text-sm font-semibold text-wall underline"
          >
            How fee verification works
          </Link>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/assist/fee/new" className="btn-primary">
            + Need help
          </Link>
          <Link href="/assist" className="btn-secondary">
            All assist
          </Link>
        </div>
      </div>

      <MyFeeRequests highlightSubmitted={justSubmitted} />

      <ol className="mb-8 grid gap-2 text-sm text-ink-muted sm:grid-cols-2 lg:grid-cols-4">
        {[
          "Create request + documents",
          "Admin verification",
          "Public donations",
          "School paid · receipt · closed",
        ].map((step, i) => (
          <li
            key={step}
            className="rounded-xl border border-border/70 bg-surface px-3 py-2"
          >
            <span className="font-semibold text-moss">{i + 1}.</span> {step}
          </li>
        ))}
      </ol>

      <div className="mb-3">
        <h2 className="font-display text-xl font-semibold text-ink">
          Open assist posts
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          Approved campaigns ready for donations.
        </p>
      </div>

      <CampaignList
        type="EDUCATION_FEES"
        newHref={plugin?.newHref}
        browseCta={plugin?.presentation.browseCta}
      />
    </main>
  );
}
