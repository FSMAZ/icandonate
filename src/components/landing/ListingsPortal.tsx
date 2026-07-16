"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { MALIR_CANTT_SCHOOLS, SCHOOL_GRADES } from "@/lib/config";

export type PortalListing = {
  id: string;
  type: string;
  priceType: string | null;
  priceAmount: number | null;
  school: string;
  grade: string;
  booksDetail: string;
  ownerFirstName: string;
};

const SUBJECT_SNIPS = [
  "Maths + Science set",
  "English reader + workbook",
  "Urdu · Islamiat bundle",
  "Physics past papers",
  "Full Class set, lightly used",
  "Chemistry notes + textbook",
  "O Levels pack",
  "Biology guide",
];

function priceLabel(listing: PortalListing) {
  if (listing.priceType === "free") return "Free";
  if (listing.priceAmount) return `Rs ${listing.priceAmount}`;
  if (listing.priceType === "priced") return "Priced";
  return listing.type === "buy" ? "Looking" : "Offer";
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function makeSamples(count: number): PortalListing[] {
  return Array.from({ length: count }, (_, i) => {
    const school =
      MALIR_CANTT_SCHOOLS[i % MALIR_CANTT_SCHOOLS.length] ??
      MALIR_CANTT_SCHOOLS[0];
    const grade =
      SCHOOL_GRADES[(i * 3) % SCHOOL_GRADES.length] ?? SCHOOL_GRADES[0];
    const type = i % 3 === 0 ? "buy" : "sell";
    const free = i % 2 === 0;
    return {
      id: `sample-${i}`,
      type,
      priceType:
        type === "buy"
          ? free
            ? "free"
            : "priced"
          : free
            ? "free"
            : "priced",
      priceAmount: free ? null : 200 + ((i * 50) % 800),
      school,
      grade,
      booksDetail: SUBJECT_SNIPS[i % SUBJECT_SNIPS.length]!,
      ownerFirstName: ["Ayesha", "Ahmed", "Fatima", "Hassan", "Sara", "Ali"][
        i % 6
      ]!,
    };
  });
}

function chunkIntoColumns(items: PortalListing[], cols: number) {
  const columns: PortalListing[][] = Array.from({ length: cols }, () => []);
  items.forEach((item, i) => {
    columns[i % cols]!.push(item);
  });
  return columns.map((col, colIndex) => {
    const padded = [...col];
    let n = 0;
    while (padded.length < 10) {
      const base = makeSamples(1)[0]!;
      padded.push({
        ...base,
        id: `pad-${colIndex}-${n++}`,
        school:
          MALIR_CANTT_SCHOOLS[(colIndex + n) % MALIR_CANTT_SCHOOLS.length]!,
      });
    }
    return padded.slice(0, 10);
  });
}

function ListingCard({ listing }: { listing: PortalListing }) {
  const detail = listing.booksDetail.split("\n")[0]?.trim() || "Books";
  return (
    <article className="listings-portal-card group shrink-0 rounded-2xl border border-border/70 bg-gradient-to-br from-surface via-surface to-sand/40 px-3.5 py-3 shadow-[0_12px_28px_-18px_rgba(101,67,33,0.55)] transition duration-300 hover:border-moss/50 hover:shadow-[0_18px_36px_-18px_rgba(101,67,33,0.55)]">
      <div className="flex items-center justify-between gap-2">
        <span
          className={
            listing.type === "sell"
              ? "badge-sell text-[10px]"
              : "badge-buy text-[10px]"
          }
        >
          {listing.type === "sell" ? "Sell" : "Buy"}
        </span>
        <span className="rounded-full bg-sand-deep/70 px-2 py-0.5 text-[11px] font-semibold text-moss">
          {priceLabel(listing)}
        </span>
      </div>
      <p className="mt-2 line-clamp-1 text-sm font-semibold tracking-tight text-ink">
        {listing.grade || "Class"} · {listing.school.split(" - ").pop()}
      </p>
      <p className="mt-1 line-clamp-2 text-xs leading-snug text-ink-muted">
        {detail}
      </p>
      <div className="mt-2 flex items-center justify-between gap-2">
        <p className="text-[10px] font-medium text-ink-soft">
          {listing.ownerFirstName}
        </p>
        <span className="h-1 w-1 rounded-full bg-moss/70 opacity-0 transition group-hover:opacity-100" />
      </div>
    </article>
  );
}

function ListingColumn({
  items,
  direction,
  duration,
  delay,
}: {
  items: PortalListing[];
  direction: "up" | "down";
  duration: number;
  delay: number;
}) {
  const loop = [...items, ...items];
  return (
    <div className="listings-portal-col relative h-[24rem] overflow-hidden rounded-2xl border border-border/50 bg-sand/30 p-2 sm:h-[28rem] sm:p-2.5">
      <div
        className={`listings-portal-track flex flex-col gap-3 ${
          direction === "up"
            ? "listings-portal-slide-up"
            : "listings-portal-slide-down"
        }`}
        style={{
          animationDuration: `${duration}s`,
          animationDelay: `${delay}s`,
        }}
      >
        {loop.map((listing, i) => (
          <ListingCard key={`${listing.id}-${i}`} listing={listing} />
        ))}
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-14 rounded-t-2xl bg-gradient-to-b from-sand via-sand/90 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 rounded-b-2xl bg-gradient-to-t from-sand via-sand/90 to-transparent" />
    </div>
  );
}

export function ListingsPortal({
  initialListings = [],
}: {
  initialListings?: PortalListing[];
}) {
  const [live, setLive] = useState<PortalListing[]>(initialListings);
  const [ready, setReady] = useState(initialListings.length > 0);

  useEffect(() => {
    if (initialListings.length > 0) {
      setReady(true);
      return;
    }
    setReady(true);
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch("/api/listings?limit=24", { cache: "no-store" });
        if (!res.ok) return;
        const json = await res.json();
        if (cancelled) return;
        const rows = (json.listings ?? []) as PortalListing[];
        setLive(rows);
      } catch {
        // samples only
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [initialListings.length]);

  const columns = useMemo(() => {
    const samples = makeSamples(Math.max(0, 40 - live.length));
    const pool = ready
      ? shuffle([...live, ...samples]).slice(0, 40)
      : [...live, ...samples].slice(0, 40);
    return chunkIntoColumns(pool, 4);
  }, [live, ready]);

  const directions: Array<"up" | "down"> = ["up", "down", "up", "down"];
  const durations = [26, 31, 24, 33];
  const delays = [0, -4, -2, -6];

  return (
    <section id="listings" className="scroll-mt-24 py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-[1.75rem] border border-border bg-gradient-to-b from-surface via-sand/40 to-surface p-5 shadow-[0_30px_60px_-40px_rgba(101,67,33,0.55)] sm:p-8">
          <div
            className="pointer-events-none absolute -left-16 top-0 h-48 w-48 rounded-full blur-3xl"
            style={{
              background: "color-mix(in srgb, var(--moss) 22%, transparent)",
            }}
          />
          <div
            className="pointer-events-none absolute -right-10 bottom-10 h-52 w-52 rounded-full blur-3xl"
            style={{
              background: "color-mix(in srgb, var(--wall) 16%, transparent)",
            }}
          />

          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-moss">
                <span className="listings-live-dot" aria-hidden />
                Live listings
              </p>
              <h2 className="mt-2 text-display-lg font-semibold text-wall">
                Books moving now
              </h2>
              <p className="mt-2 max-w-xl text-base leading-relaxed text-ink-muted sm:text-lg">
                A peek at random posts from the local community. Sign up to
                contact and chat.
              </p>
            </div>
            <Link
              href="/signup"
              className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-wall px-5 text-base font-semibold text-sand shadow-[0_14px_28px_-16px_rgba(101,67,33,0.7)] transition hover:-translate-y-0.5 hover:bg-brown"
            >
              Join to browse all
            </Link>
          </div>

          <div className="listings-portal relative mt-8 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
            {columns.map((col, i) => (
              <ListingColumn
                key={i}
                items={col}
                direction={directions[i]!}
                duration={durations[i]!}
                delay={delays[i]!}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
