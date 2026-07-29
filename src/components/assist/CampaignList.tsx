"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CampaignListSkeleton } from "@/components/ui/Skeleton";
import {
  EmptyState,
  ErrorState,
} from "@/components/ui/StatePanel";

type CampaignRow = {
  id: string;
  type: string;
  title: string;
  summary: string;
  slug: string;
  goalAmount: number;
  raisedAmount: number;
  status: string;
  zakatEligible: boolean;
  sadaqahEligible: boolean;
  isMine?: boolean;
  beneficiary?: { fullName: string } | null;
};

export function CampaignList({
  type,
  newHref,
  browseCta,
}: {
  type?: string;
  /** From assistance plugin - avoid hardcoding CampaignType in UI */
  newHref?: string;
  browseCta?: string;
}) {
  const [campaigns, setCampaigns] = useState<CampaignRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const q = type ? `?type=${encodeURIComponent(type)}` : "";
        const res = await fetch(`/api/assist/campaigns${q}`, {
          cache: "no-store",
        });
        const json = await res.json();
        if (!cancelled) {
          if (!res.ok) setError(json.error || "Failed to load");
          else setCampaigns(json.campaigns ?? []);
        }
      } catch {
        if (!cancelled) setError("Failed to load");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [type]);

  async function runOwnerAction(
    id: string,
    action: "complete" | "delete",
  ) {
    setActionError("");
    if (action === "delete") {
      const ok = window.confirm(
        "Delete this assist post? It will leave open listings and cannot be undone.",
      );
      if (!ok) return;
    } else {
      const ok = window.confirm(
        "Mark as done? This need will close and leave open listings.",
      );
      if (!ok) return;
    }
    setBusyId(id);
    try {
      const res = await fetch(`/api/assist/cases/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          reason:
            action === "delete"
              ? "Withdrawn by the person who created this request."
              : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Action failed");
      setCampaigns((rows) => rows.filter((r) => r.id !== id));
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Action failed");
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return <CampaignListSkeleton />;
  }
  if (error) {
    return (
      <ErrorState
        title="Could not load campaigns"
        description={error}
        actions={[
          {
            label: "Try again",
            onClick: () => window.location.reload(),
          },
        ]}
      />
    );
  }
  if (campaigns.length === 0) {
    return (
      <EmptyState
        title="No open assist posts yet"
        description="Verified need-help requests appear here after admin approval, like listings."
        actions={[
          {
            label: browseCta || "Request help",
            href: newHref || "/assist",
          },
          {
            label: "How verification works",
            href: "/verification",
            variant: "secondary",
          },
        ]}
      />
    );
  }

  return (
    <div>
      {actionError ? (
        <p className="mb-3 error-text" role="alert">
          {actionError}
        </p>
      ) : null}
      <ul className="stagger-children mt-2 grid gap-4 md:grid-cols-2">
        {campaigns.map((c, index) => {
          const pct = Math.min(
            100,
            Math.round((c.raisedAmount / Math.max(c.goalAmount, 1)) * 100),
          );
          const beneficiary = c.beneficiary?.fullName ?? "Beneficiary";
          const delay =
            index % 3 === 0
              ? "fade-up"
              : index % 3 === 1
                ? "fade-up-delay"
                : "fade-up-delay-2";
          const canDelete = c.isMine && Number(c.raisedAmount || 0) === 0;
          const canComplete = Boolean(c.isMine);

          return (
            <li
              key={c.id}
              className={`group relative overflow-hidden rounded-[1.5rem] border border-border bg-surface p-5 shadow-[0_18px_40px_-28px_rgba(101,67,33,0.45)] transition duration-300 hover:-translate-y-0.5 hover:border-wall/40 ${delay}`}
            >
              <div
                className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-moss via-wall to-moss/40 opacity-80"
                aria-hidden
              />
              <div className="flex flex-wrap items-center gap-2">
                <span className="badge-buy">Need help</span>
                {c.isMine ? (
                  <span className="badge-soft">Yours</span>
                ) : null}
                {c.zakatEligible ? (
                  <span className="badge-soft">Zakat</span>
                ) : null}
                {c.sadaqahEligible ? (
                  <span className="badge-soft">Sadaqah</span>
                ) : null}
              </div>

              <p className="mt-3 font-display text-lg font-semibold tracking-tight text-ink">
                {c.title}
              </p>
              <p className="mt-0.5 text-sm text-ink-muted">For {beneficiary}</p>
              <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-ink-muted">
                {c.summary || `Verified assistance for ${beneficiary}`}
              </p>

              <div className="mt-4 rounded-xl border border-border/70 bg-sand/40 px-3.5 py-3">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-sm font-semibold text-ink">
                    Rs {c.raisedAmount.toLocaleString()}
                  </p>
                  <p className="text-xs text-ink-muted">
                    of Rs {c.goalAmount.toLocaleString()}
                  </p>
                </div>
                <div
                  className="mt-2 h-1.5 overflow-hidden rounded-full bg-sand-deep"
                  role="progressbar"
                  aria-valuenow={pct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${pct}% funded`}
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-moss to-wall transition-all duration-700 ease-smooth"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="mt-1.5 text-[11px] font-medium text-moss">
                  {pct}% funded
                </p>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  href={`/assist/c/${c.slug}`}
                  className="btn-primary flex-1 !min-h-10 px-3 text-center text-sm"
                >
                  Donate
                </Link>
                <Link
                  href={`/assist/c/${c.slug}`}
                  className="btn-secondary flex-1 !min-h-10 px-3 text-center text-sm"
                >
                  View
                </Link>
              </div>

              {(canComplete || canDelete) && (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {canComplete ? (
                    <button
                      type="button"
                      disabled={busyId === c.id}
                      onClick={() => void runOwnerAction(c.id, "complete")}
                      className="rounded-xl border border-moss/35 bg-moss/10 px-3 py-2.5 text-sm font-semibold text-ink transition hover:bg-moss/20 disabled:opacity-60"
                    >
                      Mark done
                    </button>
                  ) : (
                    <span />
                  )}
                  {canDelete ? (
                    <button
                      type="button"
                      disabled={busyId === c.id}
                      onClick={() => void runOwnerAction(c.id, "delete")}
                      className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm font-semibold text-red-900 transition hover:bg-red-100 disabled:opacity-60"
                    >
                      Delete
                    </button>
                  ) : (
                    <span />
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
