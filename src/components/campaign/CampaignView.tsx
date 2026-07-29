import Link from "next/link";
import Image from "next/image";
import { CampaignDonate } from "@/components/campaign/CampaignDonate";
import { CampaignShare } from "@/components/campaign/CampaignShare";
import { CampaignPageHeader } from "@/components/campaign/CampaignPageHeader";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { EmptyState } from "@/components/ui/StatePanel";
import { campaignTypeLabel } from "@/modules/campaign/campaign-seo";
import { getPlugin } from "@/modules/shared/registry";
import type { getCampaignBySlug } from "@/modules/campaign/campaign-service";

type Campaign = NonNullable<Awaited<ReturnType<typeof getCampaignBySlug>>>;

function isExternal(url: string) {
  return /^https?:\/\//i.test(url);
}

export function CampaignView({ campaign }: { campaign: Campaign }) {
  const details =
    campaign.details && typeof campaign.details === "object"
      ? (campaign.details as Record<string, unknown>)
      : {};
  const plugin = getPlugin(campaign.type);
  const presentation = plugin?.presentation;
  const open =
    campaign.status === "PUBLISHED" || campaign.status === "FUNDED";
  const closed =
    campaign.status === "COMPLETED" || campaign.status === "CANCELLED";
  const oneShot =
    !campaign.allowPartialDonations || campaign.type === "EDUCATION_FEES";
  const heroImage = campaign.gallery.find((m) => m.kind === "IMAGE");
  const story =
    presentation?.resolveStory({
      details,
      story: campaign.story,
      summary: campaign.summary,
    }) ||
    campaign.story ||
    campaign.summary;
  const beneficiary =
    presentation?.resolveBeneficiaryName({
      details,
      beneficiaryName: campaign.beneficiary?.fullName,
    }) ||
    campaign.beneficiary?.fullName ||
    "Beneficiary";
  const payeeName =
    presentation?.resolvePayeeName({
      details,
      schoolName: campaign.school?.name,
      hospitalName: campaign.hospital?.name,
    }) || "the verified institution";
  const browseHref = plugin?.href || "/assist";
  const storyHeading = presentation?.storyHeading || "Story";
  const neverPaysTo = presentation?.neverPaysTo || "beneficiary";

  return (
    <div className="flex min-h-screen flex-col bg-sand text-ink">
      <CampaignPageHeader browseHref={browseHref} showDonate={open} />

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0 bg-gradient-to-br from-wall via-[#5c3d28] to-moss" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(243,235,224,0.18),transparent_55%)]" />
        {heroImage ? (
          <div className="absolute inset-0 opacity-25">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={heroImage.url}
              alt=""
              className="h-full w-full object-cover"
            />
          </div>
        ) : null}
        <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/90">
            Verified · {campaignTypeLabel(campaign.type)}
          </p>
          <h1 className="mt-3 max-w-3xl font-display text-3xl font-semibold leading-tight tracking-tight text-white sm:text-5xl">
            {campaign.title}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/90 sm:text-lg">
            {campaign.summary}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <CampaignShare slug={campaign.slug} title={campaign.title} />
            {open ? (
              <a href="#donate" className="btn-secondary !bg-sand !text-wall">
                Donate now
              </a>
            ) : null}
            {campaign.verified ? (
              <span className="inline-flex items-center gap-2 rounded-lg bg-moss px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-sand">
                Verified
              </span>
            ) : null}
          </div>
        </div>
      </section>

      <main
        id="main-content"
        className="mx-auto grid w-full max-w-6xl flex-1 gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(280px,0.9fr)] lg:gap-12 lg:py-14"
      >
        <div className="space-y-12">
          {closed ? (
            <div className="rounded-2xl border border-border bg-surface px-4 py-3 text-sm text-ink-muted">
              This request is{" "}
              <strong className="text-ink">
                {campaign.status === "COMPLETED" ? "completed" : "closed"}
              </strong>{" "}
              and is no longer open for new donations.
            </div>
          ) : null}

          {/* Story */}
          <section id="story" className="motion-fade-up">
            <h2 className="font-display text-2xl font-semibold sm:text-3xl">
              {storyHeading}
            </h2>
            <p className="mt-4 whitespace-pre-wrap text-base leading-relaxed text-ink-muted">
              {story}
            </p>
            {plugin?.usesCampaignEngine ? (
              <p className="mt-5 rounded-2xl bg-moss/10 px-4 py-3 text-sm text-moss">
                Money never goes to the {neverPaysTo}. Verified donations are
                paid directly to <strong>{payeeName}</strong>.
              </p>
            ) : null}
          </section>

          {/* Verification Badge */}
          <section id="verification">
            <h2 className="font-display text-2xl font-semibold sm:text-3xl">
              Verification
            </h2>
            <div className="mt-4 flex flex-wrap items-start gap-4 rounded-2xl border border-moss/25 bg-moss/5 p-5">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-moss text-sand">
                <svg
                  viewBox="0 0 24 24"
                  className="h-7 w-7"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden
                >
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg font-semibold text-moss">
                  {campaign.verified
                    ? "Verified assistance request"
                    : "Published request"}
                </p>
                <p className="mt-1 text-sm text-ink-muted">
                  Beneficiary: <strong>{beneficiary}</strong>
                  {campaign.area
                    ? ` · ${campaign.area.name}, ${campaign.area.town}`
                    : ""}
                </p>
                {campaign.verificationTimeline.length > 0 ? (
                  <ol className="mt-4 space-y-2 border-l border-moss/30 pl-4">
                    {campaign.verificationTimeline.map((step) => (
                      <li key={step.id}>
                        <p className="text-sm font-semibold">{step.title}</p>
                        {step.body ? (
                          <p className="text-xs text-ink-muted">{step.body}</p>
                        ) : null}
                        {step.completedAt ? (
                          <p className="text-[11px] text-ink-soft">
                            {new Date(step.completedAt).toLocaleDateString()}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="mt-3 text-sm text-ink-muted">
                    Verification details appear after approval stages are
                    published.
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Documents */}
          <section id="documents">
            <h2 className="font-display text-2xl font-semibold sm:text-3xl">
              Documents
            </h2>
            {campaign.documents.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title="Documents stay private until published"
                  description="Supporting files are reviewed during verification. Public links appear here when the campaign shares them."
                  icon="â-¤"
                />
              </div>
            ) : (
              <ul className="mt-4 space-y-2">
                {campaign.documents.map((doc) => (
                  <li key={doc.id}>
                    <a
                      href={doc.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 text-sm font-semibold text-wall underline"
                    >
                      {doc.caption || "Supporting document"}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Timeline */}
          <section id="timeline">
            <h2 className="font-display text-2xl font-semibold sm:text-3xl">
              Timeline
            </h2>
            {campaign.timeline.length === 0 ? (
              <p className="mt-3 text-sm text-ink-muted">
                Progress updates will appear here.
              </p>
            ) : (
              <ol className="mt-5 space-y-4 border-l border-border pl-5">
                {campaign.timeline.map((t) => (
                  <li key={t.id} className="relative">
                    <span className="absolute -left-[1.4rem] top-1.5 h-2.5 w-2.5 rounded-full bg-wall" />
                    <p className="text-sm font-semibold">{t.title}</p>
                    {t.body ? (
                      <p className="mt-0.5 text-sm text-ink-muted">{t.body}</p>
                    ) : null}
                    <p className="mt-1 text-[11px] text-ink-soft">
                      {new Date(t.createdAt).toLocaleString()}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </section>

          {/* Gallery */}
          <section id="gallery">
            <h2 className="font-display text-2xl font-semibold sm:text-3xl">
              Gallery
            </h2>
            {campaign.gallery.length === 0 ? (
              <p className="mt-3 text-sm text-ink-muted">
                Photos and videos will appear when added to this campaign.
              </p>
            ) : (
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {campaign.gallery.map((m) => (
                  <figure
                    key={m.id}
                    className="overflow-hidden rounded-2xl border border-border/70 bg-sand/30"
                  >
                    {m.kind === "VIDEO" ? (
                      <video
                        src={m.url}
                        controls
                        className="aspect-[4/3] w-full object-cover"
                        preload="metadata"
                      />
                    ) : isExternal(m.url) ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={m.url}
                        alt={m.caption || campaign.title}
                        className="aspect-[4/3] w-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <Image
                        src={m.url}
                        alt={m.caption || campaign.title}
                        width={800}
                        height={600}
                        className="aspect-[4/3] w-full object-cover"
                      />
                    )}
                    {m.caption ? (
                      <figcaption className="px-3 py-2 text-xs text-ink-muted">
                        {m.caption}
                      </figcaption>
                    ) : null}
                  </figure>
                ))}
              </div>
            )}
          </section>

          {/* Updates */}
          <section id="updates">
            <h2 className="font-display text-2xl font-semibold sm:text-3xl">
              Updates
            </h2>
            {campaign.updates.length === 0 ? (
              <p className="mt-3 text-sm text-ink-muted">
                No public updates yet.
              </p>
            ) : (
              <ul className="mt-5 space-y-3">
                {campaign.updates.map((u) => (
                  <li
                    key={u.id}
                    className="rounded-2xl border border-border/70 px-4 py-3"
                  >
                    <p className="font-semibold">{u.title}</p>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-ink-muted">
                      {u.body}
                    </p>
                    <p className="mt-2 text-[11px] text-ink-soft">
                      {new Date(u.createdAt).toLocaleString()}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Donors */}
          <section id="donors">
            <h2 className="font-display text-2xl font-semibold sm:text-3xl">
              Donors
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              {campaign.donorCount} confirmed gift
              {campaign.donorCount === 1 ? "" : "s"}
            </p>
            {campaign.donations.length === 0 ? (
              <p className="mt-3 text-sm text-ink-muted">
                Be the first to support this campaign.
              </p>
            ) : (
              <ul className="mt-4 space-y-2">
                {campaign.donations.map((d) => (
                  <li
                    key={d.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border/60 px-3 py-2 text-sm"
                  >
                    <span>
                      <span className="font-semibold">{d.donorName}</span>
                      {d.message ? (
                        <span className="mt-0.5 block text-xs text-ink-muted">
                          {d.message}
                        </span>
                      ) : null}
                    </span>
                    <span className="shrink-0 font-semibold text-wall">
                      Rs {(d.amountPaid || d.amount).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* FAQ */}
          <section id="faq">
            <h2 className="font-display text-2xl font-semibold sm:text-3xl">
              FAQ
            </h2>
            <div className="mt-4 space-y-3">
              {campaign.faq.map((item) => (
                <details
                  key={item.question}
                  className="group rounded-2xl border border-border/70 bg-surface px-4 py-3"
                >
                  <summary className="cursor-pointer list-none font-semibold marker:content-none">
                    <span className="flex items-center justify-between gap-3">
                      {item.question}
                      <span className="text-ink-soft transition group-open:rotate-45">
                        +
                      </span>
                    </span>
                  </summary>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                    {item.answer}
                  </p>
                </details>
              ))}
            </div>
          </section>

          {/* Related */}
          <section id="related">
            <h2 className="font-display text-2xl font-semibold sm:text-3xl">
              Related campaigns
            </h2>
            {campaign.related.length === 0 ? (
              <p className="mt-3 text-sm text-ink-muted">
                More campaigns will appear here soon.
              </p>
            ) : (
              <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {campaign.related.map((r) => {
                  const pct = Math.min(
                    100,
                    Math.round(
                      (r.raisedAmount / Math.max(r.goalAmount, 1)) * 100,
                    ),
                  );
                  const thumb = r.media[0]?.url;
                  return (
                    <li key={r.id}>
                      <Link
                        href={`/assist/c/${r.slug}`}
                        className="block overflow-hidden rounded-2xl border border-border bg-surface transition hover:border-wall/40"
                      >
                        {thumb ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={thumb}
                            alt=""
                            className="aspect-[16/10] w-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <div className="aspect-[16/10] bg-gradient-to-br from-moss/30 to-wall/40" />
                        )}
                        <div className="p-3">
                          <p className="line-clamp-2 text-sm font-semibold">
                            {r.title}
                          </p>
                          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-sand">
                            <div
                              className="h-full rounded-full bg-wall"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <p className="mt-1 text-[11px] text-ink-muted">
                            Rs {r.raisedAmount.toLocaleString()} raised
                          </p>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        {/* Sticky aside: Amount / Progress + Share + Donate */}
        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <section
            id="progress"
            className="rounded-2xl border border-border bg-surface p-5 shadow-sm"
          >
            {oneShot ? (
              <>
                <h2 className="font-display text-xl font-semibold">
                  Support needed
                </h2>
                <p className="mt-3 font-display text-3xl font-semibold text-wall">
                  Rs {campaign.goalAmount.toLocaleString()}
                </p>
                <p className="text-sm text-ink-muted">
                  One-shot cover - full amount paid directly to the institution
                </p>
                <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-ink-soft">
                      Still needed
                    </dt>
                    <dd className="font-semibold">
                      Rs {campaign.remainingAmount.toLocaleString()}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-ink-soft">
                      Status
                    </dt>
                    <dd className="font-semibold capitalize">
                      {campaign.remainingAmount <= 0
                        ? "Funded"
                        : campaign.status === "PUBLISHED"
                          ? "Open"
                          : campaign.status.toLowerCase().replaceAll("_", " ")}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-ink-soft">
                      Confirmed gifts
                    </dt>
                    <dd className="font-semibold">{campaign.donorCount}</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-ink-soft">
                      Confirmed
                    </dt>
                    <dd className="font-semibold">
                      Rs {campaign.raisedAmount.toLocaleString()}
                    </dd>
                  </div>
                </dl>
              </>
            ) : (
              <>
                <h2 className="font-display text-xl font-semibold">Progress</h2>
                <p className="mt-3 font-display text-3xl font-semibold text-wall">
                  Rs {campaign.raisedAmount.toLocaleString()}
                </p>
                <p className="text-sm text-ink-muted">
                  raised of Rs {campaign.goalAmount.toLocaleString()}
                </p>
                <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-sand">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-moss to-wall transition-all duration-700"
                    style={{ width: `${campaign.progressPct}%` }}
                  />
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-ink-soft">
                      Remaining
                    </dt>
                    <dd className="font-semibold">
                      Rs {campaign.remainingAmount.toLocaleString()}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-ink-soft">
                      Donors
                    </dt>
                    <dd className="font-semibold">{campaign.donorCount}</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-ink-soft">
                      Funded
                    </dt>
                    <dd className="font-semibold">{campaign.progressPct}%</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-ink-soft">
                      Status
                    </dt>
                    <dd className="font-semibold capitalize">
                      {campaign.status.toLowerCase().replaceAll("_", " ")}
                    </dd>
                  </div>
                </dl>
              </>
            )}
          </section>

          <CampaignShare
            slug={campaign.slug}
            title={campaign.title}
            variant="panel"
          />

          <CampaignDonate
            campaignId={campaign.id}
            open={open}
            allowAnonymous={campaign.allowAnonymousDonations}
            allowRecurring={campaign.allowRecurringDonations}
            zakatEligible={campaign.zakatEligible}
            sadaqahEligible={campaign.sadaqahEligible}
            remainingAmount={campaign.remainingAmount}
            oneShot={oneShot}
          />
        </aside>
      </main>

      <LandingFooter />
    </div>
  );
}
