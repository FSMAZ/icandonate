import Link from "next/link";
import { listEnabledPlugins } from "@/modules/shared/registry";
import { AssistTypeCard } from "@/components/assist/AssistTypeCard";

export default function AssistHubPage() {
  const plugins = listEnabledPlugins();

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
          Every fee and medical request is verified before fundraising. Books
          stay a marketplace. One trusted process for Karachi communities.
        </p>
        <Link
          href="/verification"
          className="mt-4 inline-flex text-sm font-semibold text-wall underline"
        >
          How verification works
        </Link>
      </div>

      <div className="stagger-children grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {plugins.map((p) => (
          <AssistTypeCard
            key={p.type}
            title={p.label}
            description={p.description}
            href={p.href}
            newHref={p.newHref}
            badge={p.usesCampaignEngine ? "Verified campaign" : "Marketplace"}
          />
        ))}
      </div>

      <section className="mt-12 grid gap-6 border-t border-border pt-10 md:grid-cols-2">
        <div>
          <h2 className="font-display text-xl font-semibold text-ink">
            Education fee assistance
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Outstanding school or college fees, paid directly to the
            institution after guardian, voucher, and school checks.
          </p>
          <Link
            href="/verification#education-fees"
            className="mt-3 inline-block text-sm font-semibold text-wall underline"
          >
            Module details
          </Link>
        </div>
        <div>
          <h2 className="font-display text-xl font-semibold text-ink">
            Medical assistance
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Treatment support paid to the hospital or pharmacy after hospital,
            doctor, and report verification — never cash to the patient.
          </p>
          <Link
            href="/verification#medical"
            className="mt-3 inline-block text-sm font-semibold text-wall underline"
          >
            Module details
          </Link>
        </div>
      </section>

      <p className="mt-10 text-sm text-ink-muted">
        Looking for volunteer work instead?{" "}
        <Link href="/volunteer" className="font-semibold text-wall underline">
          Join as a volunteer
        </Link>
        .
      </p>
    </main>
  );
}
