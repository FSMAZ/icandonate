import Link from "next/link";
import { CampaignType } from "@prisma/client";
import { CampaignList } from "@/components/assist/CampaignList";
import { getPlugin } from "@/modules/shared/registry";

export default function MedicalAssistBrowsePage({
  searchParams,
}: {
  searchParams?: { submitted?: string };
}) {
  const plugin = getPlugin(CampaignType.MEDICAL);
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.12em] text-moss">
            Medical assistance
          </p>
          <h1 className="font-display text-3xl font-semibold text-ink">
            Medical campaigns
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-muted">
            Verified patient support. Donations go to the hospital or pharmacy —
            never to the patient. Treatment docs close each campaign.
          </p>
          <Link
            href="/verification#medical"
            className="mt-2 inline-block text-sm font-semibold text-wall underline"
          >
            How medical verification works
          </Link>
        </div>
        <Link href="/assist/medical/new" className="btn-primary">
          Create request
        </Link>
      </div>

      {searchParams?.submitted === "1" ? (
        <div
          className="status-banner status-banner-success mb-4 motion-scale-in"
          role="status"
        >
          Request submitted. After hospital, doctor, and report verification,
          your campaign will be published for public donations.
        </div>
      ) : null}

      <ol className="mb-8 grid gap-2 text-sm text-ink-muted sm:grid-cols-2 lg:grid-cols-4">
        {[
          "Patient request + documents",
          "Medical verification",
          "Public donations",
          "Hospital paid · reports · closed",
        ].map((step, i) => (
          <li
            key={step}
            className="rounded-xl border border-border/70 bg-surface px-3 py-2"
          >
            <span className="font-semibold text-moss">{i + 1}.</span> {step}
          </li>
        ))}
      </ol>

      <CampaignList
        type="MEDICAL"
        newHref={plugin?.newHref}
        browseCta={plugin?.presentation.browseCta}
      />
    </main>
  );
}
