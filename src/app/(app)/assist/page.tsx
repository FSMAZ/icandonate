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
          Every request is verified before fundraising — the same trusted
          workflow used by modern nonprofit platforms, built for Karachi
          communities.
        </p>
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
