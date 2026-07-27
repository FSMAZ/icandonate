import Link from "next/link";
import { listEnabledPlugins } from "@/modules/shared/registry";
import { AssistTypeCard } from "@/components/assist/AssistTypeCard";
import { CampaignType } from "@prisma/client";

export default function AssistHubPage() {
  const plugins = listEnabledPlugins().filter(
    (p) => p.type !== CampaignType.BOOK,
  );

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-8 motion-fade-up">
        <p className="text-sm font-semibold uppercase tracking-[0.12em] text-moss">
          Verified Assistance
        </p>
        <h1 className="mt-1 font-display text-3xl font-semibold text-ink sm:text-4xl">
          How can we help?
        </h1>
        <p className="mt-2 max-w-2xl text-ink-muted">
          Education fee assistance is open for verified requests. Medical support
          is listed below and will open soon.
        </p>
        <Link
          href="/verification"
          className="mt-4 inline-flex text-sm font-semibold text-wall underline"
        >
          How verification works
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {plugins.map((p) => {
          const isMedical = p.type === CampaignType.MEDICAL;
          if (isMedical) {
            return (
              <article
                key={p.type}
                className="rounded-2xl border border-border/80 bg-surface/70 p-5 opacity-75"
                aria-disabled="true"
              >
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-display text-xl font-semibold text-ink">
                    {p.label}
                  </h2>
                  <span className="rounded-md bg-sand-deep px-2.5 py-0.5 text-xs font-semibold text-ink-muted">
                    Coming soon
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {p.description}
                </p>
                <p className="mt-4 text-sm font-medium text-ink-soft">
                  Not open for requests yet.
                </p>
              </article>
            );
          }
          return (
            <AssistTypeCard
              key={p.type}
              title={p.label}
              description={p.description}
              href={p.href}
              newHref={p.newHref}
              badge="Open now"
            />
          );
        })}
      </div>

      <section className="mt-12 border-t border-border pt-10">
        <h2 className="font-display text-xl font-semibold text-ink">
          Education fee assistance
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted">
          Outstanding school or college fees, paid directly to the institution
          after guardian, voucher, and school checks.
        </p>
        <Link
          href="/verification"
          className="mt-3 inline-block text-sm font-semibold text-wall underline"
        >
          Module details
        </Link>
      </section>

      <p className="mt-10 text-sm text-ink-muted">
        Looking for volunteer work instead?{" "}
        <Link href="/volunteer" className="font-semibold text-wall underline">
          Join as a volunteer
        </Link>
        . For books, use{" "}
        <Link href="/listings" className="font-semibold text-wall underline">
          Books
        </Link>
        .
      </p>
    </main>
  );
}
