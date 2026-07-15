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
  "Full Class set — lightly used",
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
      priceType: type === "buy" ? (free ? "free" : "priced") : free ? "free" : "priced",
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
  // Ensure each column has at least 10 cards
  return columns.map((col, colIndex) => {
    const padded = [...col];
    let n = 0;
    while (padded.length < 10) {
      const base = makeSamples(1)[0]!;
      padded.push({
        ...base,
        id: `pad-${colIndex}-${n++}`,
        school: MALIR_CANTT_SCHOOLS[(colIndex + n) % MALIR_CANTT_SCHOOLS.length]!,
      });
    }
    return padded.slice(0, 10);
  });
}

function ListingCard({ listing }: { listing: PortalListing }) {
  const detail = listing.booksDetail.split("\n")[0]?.trim() || "School books";
  return (
    <article className="listings-portal-card shrink-0 rounded-xl border border-border/80 bg-surface/95 px-3 py-2.5 shadow-[0_8px_20px_-16px_rgba(101,67,33,0.55)]">
      <div className="flex items-center justify-between gap-2">
        <span
          className={
            listing.type === "sell" ? "badge-sell text-[10px]" : "badge-buy text-[10px]"
          }
        >
          {listing.type === "sell" ? "Sell" : "Buy"}
        </span>
        <span className="text-[11px] font-semibold text-moss">
          {priceLabel(listing)}
        </span>
      </div>
      <p className="mt-1.5 line-clamp-1 text-sm font-semibold text-ink">
        {listing.grade || "Class"} · {listing.school.split(" - ").pop()}
      </p>
      <p className="mt-0.5 line-clamp-2 text-xs leading-snug text-ink-muted">
        {detail}
      </p>
      <p className="mt-1 text-[10px] text-ink-soft">{listing.ownerFirstName}</p>
    </article>
  );
}

function ListingColumn({
  items,
  direction,
  duration,
}: {
  items: PortalListing[];
  direction: "up" | "down";
  duration: number;
}) {
  // Duplicate for seamless loop
  const loop = [...items, ...items];
  return (
    <div className="listings-portal-col relative h-[22rem] overflow-hidden sm:h-[26rem]">
      <div
        className={`listings-portal-track flex flex-col gap-2.5 ${
          direction === "up"
            ? "listings-portal-slide-up"
            : "listings-portal-slide-down"
        }`}
        style={{ animationDuration: `${duration}s` }}
      >
        {loop.map((listing, i) => (
          <ListingCard key={`${listing.id}-${i}`} listing={listing} />
        ))}
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-sand via-sand/80 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-sand via-sand/80 to-transparent" />
    </div>
  );
}

export function ListingsPortal() {
  const [live, setLive] = useState<PortalListing[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(true);
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch("/api/listings", { cache: "no-store" });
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
  }, []);

  const columns = useMemo(() => {
    const samples = makeSamples(Math.max(0, 40 - live.length));
    const pool = ready
      ? shuffle([...live, ...samples]).slice(0, 40)
      : [...live, ...samples].slice(0, 40);
    return chunkIntoColumns(pool, 4);
  }, [live, ready]);

  const directions: Array<"up" | "down"> = ["up", "down", "up", "down"];
  const durations = [28, 32, 26, 34];

  return (
    <section
      id="listings"
      className="scroll-mt-24 border-y border-border/70 bg-surface/40 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-moss">
              Live listings
            </p>
            <h2 className="mt-2 text-display-lg font-bold text-wall">
              Neighbourhood books moving now
            </h2>
            <p className="mt-2 max-w-xl text-sm text-ink-muted">
              A peek at random posts from local schools — sign up to contact and
              chat.
            </p>
          </div>
          <Link
            href="/signup"
            className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-wall px-5 text-sm font-semibold text-sand transition hover:bg-brown"
          >
            Join to browse all
          </Link>
        </div>

        <div className="listings-portal mt-10 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {columns.map((col, i) => (
            <ListingColumn
              key={i}
              items={col}
              direction={directions[i]!}
              duration={durations[i]!}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
