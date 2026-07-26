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
        title="No open campaigns yet"
        description="Verified campaigns appear here after review. You can start a request anytime."
        actions={[
          {
            label: browseCta || "Start a request",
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
    <ul className="stagger-children grid gap-3 md:grid-cols-2">
      {campaigns.map((c) => {
        const pct = Math.min(
          100,
          Math.round((c.raisedAmount / Math.max(c.goalAmount, 1)) * 100),
        );
        const beneficiary = c.beneficiary?.fullName ?? "Beneficiary";
        return (
          <li
            key={c.id}
            className="rounded-2xl border border-border/80 bg-surface p-4 transition duration-soft ease-smooth hover:-translate-y-0.5 hover:border-wall/35"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-moss">
              {c.type.replaceAll("_", " ")}
            </p>
            <h3 className="mt-1 font-display text-lg font-semibold text-ink">
              {c.title}
            </h3>
            <p className="mt-1 line-clamp-2 text-sm text-ink-muted">
              {c.summary || `For ${beneficiary}`}
            </p>
            <div
              className="mt-3 h-2 overflow-hidden rounded-full bg-sand-deep"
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
            <p className="mt-1.5 text-xs text-ink-muted">
              Rs {c.raisedAmount.toLocaleString()} of Rs{" "}
              {c.goalAmount.toLocaleString()} ({pct}%)
            </p>
            <Link
              href={`/assist/c/${c.slug}`}
              className="btn-primary mt-3 inline-flex text-sm"
            >
              View campaign
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
