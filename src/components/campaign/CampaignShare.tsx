"use client";

import { useEffect, useState } from "react";

export function CampaignShare({
  slug,
  title,
  variant = "buttons",
}: {
  slug: string;
  title: string;
  variant?: "buttons" | "panel";
}) {
  const [links, setLinks] = useState<Record<string, string> | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const res = await fetch(`/api/assist/campaigns/${slug}/share`, {
        cache: "no-store",
      });
      const json = await res.json().catch(() => ({}));
      if (!cancelled && res.ok) setLinks(json.links ?? null);
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  async function share(channel: string) {
    const url =
      links?.url ||
      (typeof window !== "undefined" ? window.location.href : "");
    try {
      await fetch(`/api/assist/campaigns/${slug}/share`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel }),
      });
      if (channel === "WHATSAPP" && links?.whatsapp) {
        window.open(links.whatsapp, "_blank", "noopener,noreferrer");
      } else if (channel === "FACEBOOK" && links?.facebook) {
        window.open(links.facebook, "_blank", "noopener,noreferrer");
      } else if (channel === "TWITTER" && links?.twitter) {
        window.open(links.twitter, "_blank", "noopener,noreferrer");
      } else if (navigator.share) {
        await navigator.share({ title, url, text: title });
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      /* cancelled */
    }
  }

  const actions = (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        className={variant === "panel" ? "btn-primary text-sm" : "btn-primary"}
        onClick={() => void share("LINK")}
      >
        {copied ? "Link copied" : "Share"}
      </button>
      <button
        type="button"
        className="btn-secondary text-sm"
        onClick={() => void share("WHATSAPP")}
      >
        WhatsApp
      </button>
      <button
        type="button"
        className="btn-secondary text-sm"
        onClick={() => void share("FACEBOOK")}
      >
        Facebook
      </button>
      <button
        type="button"
        className="btn-secondary text-sm"
        onClick={() => void share("TWITTER")}
      >
        X / Twitter
      </button>
    </div>
  );

  if (variant === "panel") {
    return (
      <section id="share" className="rounded-2xl border border-border bg-surface p-5">
        <h2 className="font-display text-xl font-semibold">Share</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Help this verified campaign reach more people.
        </p>
        <div className="mt-4">{actions}</div>
      </section>
    );
  }

  return actions;
}
