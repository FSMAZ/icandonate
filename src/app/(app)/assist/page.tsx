import Link from "next/link";
import { CampaignList } from "@/components/assist/CampaignList";
import { listEnabledPlugins } from "@/modules/shared/registry";
import { CampaignType } from "@prisma/client";

export default function AssistHubPage() {
  const plugins = listEnabledPlugins().filter(
    (p) => p.type !== CampaignType.BOOK,
  );
  const feePlugin = plugins.find((p) => p.type === CampaignType.EDUCATION_FEES);

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="fade-up mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.12em] text-moss">
            Verified assistance
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-ink sm:text-4xl">
            Assist near you
          </h1>
          <p className="mt-2 max-w-2xl text-ink-muted">
            Same idea as listings: people post when they need help, and others
            give. Need-help requests only appear here after admin approval.
          </p>
          <Link
            href="/verification"
            className="mt-4 inline-flex text-sm font-semibold text-wall underline"
          >
            How verification works
          </Link>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Link
            href={feePlugin?.newHref || "/assist/fee/new"}
            className="btn-primary px-5 text-sm"
          >
            + Need help
          </Link>
          <Link href="/assist/fee" className="btn-secondary px-5 text-sm">
            Give / browse
          </Link>
        </div>
      </div>

      <div className="panel fade-up-delay mb-8 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-border/70 bg-sand/40 px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-moss">
            Need help
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            Post a fee assistance request. Admin checks documents, then it shows
            like a listing for donors.
          </p>
          <Link
            href={feePlugin?.newHref || "/assist/fee/new"}
            className="mt-3 inline-flex text-sm font-semibold text-wall underline"
          >
            Create request
          </Link>
        </div>
        <div className="rounded-xl border border-border/70 bg-sand/40 px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-moss">
            Give help
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            Browse verified campaigns and donate. Funds go to the school — never
            cash to the student.
          </p>
          <Link
            href="/assist/fee"
            className="mt-3 inline-flex text-sm font-semibold text-wall underline"
          >
            Open fee listings
          </Link>
        </div>
      </div>

      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-xl font-semibold text-ink">
            Open assist posts
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Approved need-help posts — donate to give.
          </p>
        </div>
        <Link
          href="/assist/fee"
          className="text-sm font-semibold text-wall underline"
        >
          Fee assistance only
        </Link>
      </div>

      <CampaignList
        type="EDUCATION_FEES"
        newHref={feePlugin?.newHref}
        browseCta={feePlugin?.presentation.browseCta}
      />

      <p className="mt-10 text-sm text-ink-muted">
        Looking for volunteer work instead?{" "}
        <Link href="/volunteer" className="font-semibold text-wall underline">
          Join as a volunteer
        </Link>
        . For books, use{" "}
        <Link href="/listings" className="font-semibold text-wall underline">
          Listing
        </Link>
        .
      </p>
    </main>
  );
}
