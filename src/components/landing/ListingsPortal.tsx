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

type PortalAssist = {
  id: string;
  kind: "fee" | "medical";
  title: string;
  summary: string;
  schoolOrPlace: string;
  progressLabel: string;
  status: string;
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

const ASSIST_SAMPLES: PortalAssist[] = [
  {
    id: "assist-1",
    kind: "fee",
    title: "Term fee support",
    summary: "Verified school fees for Class 8 - paid to the institution.",
    schoolOrPlace: "APSACS Malir Cantt",
    progressLabel: "Rs 18,000 of 45,000",
    status: "Verified",
  },
  {
    id: "assist-2",
    kind: "fee",
    title: "Exam fee gap",
    summary: "Board exam dues - documents checked before fundraising.",
    schoolOrPlace: "FG Public School",
    progressLabel: "Rs 6,500 of 12,000",
    status: "Open",
  },
  {
    id: "assist-3",
    kind: "fee",
    title: "Admission support",
    summary: "New session admission fee - school receives the funds.",
    schoolOrPlace: "Beaconhouse",
    progressLabel: "Rs 22,000 of 60,000",
    status: "Verified",
  },
  {
    id: "assist-4",
    kind: "fee",
    title: "Tuition shortfall",
    summary: "Monthly fee assist after voucher and result card review.",
    schoolOrPlace: "Foundation Public",
    progressLabel: "Rs 9,200 of 25,000",
    status: "Open",
  },
  {
    id: "assist-5",
    kind: "medical",
    title: "Treatment pathway",
    summary: "Hospital / pharmacy support - opening soon on the platform.",
    schoolOrPlace: "Medical assist",
    progressLabel: "Coming soon",
    status: "Soon",
  },
  {
    id: "assist-6",
    kind: "fee",
    title: "Sibling fee help",
    summary: "Two students, one verified case - disbursement to school only.",
    schoolOrPlace: "Fazaia School",
    progressLabel: "Rs 31,000 of 80,000",
    status: "Verified",
  },
  {
    id: "assist-7",
    kind: "fee",
    title: "Books + fee bundle",
    summary: "Fee case linked with local book sharing for the same campus.",
    schoolOrPlace: "City School",
    progressLabel: "Rs 14,400 of 40,000",
    status: "Open",
  },
  {
    id: "assist-8",
    kind: "fee",
    title: "Mid-year dues",
    summary: "Verified mid-term fees - transparent progress for donors.",
    schoolOrPlace: "Army Public",
    progressLabel: "Rs 5,000 of 20,000",
    status: "Verified",
  },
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

function padColumn<T extends { id: string }>(
  items: T[],
  min: number,
  makePad: (n: number) => T,
): T[] {
  const padded = [...items];
  let n = 0;
  while (padded.length < min) {
    padded.push(makePad(n++));
  }
  return padded.slice(0, Math.max(min, items.length));
}

function ListingCard({ listing }: { listing: PortalListing }) {
  const detail = listing.booksDetail.split("\n")[0]?.trim() || "Books";
  return (
    <article className="listings-portal-card group shrink-0 rounded-2xl border border-border/70 bg-gradient-to-br from-surface via-surface to-sand-deep/50 px-3.5 py-3 shadow-[0_12px_28px_-18px_var(--shadow-color)] transition duration-300 hover:border-moss/50 hover:shadow-[0_18px_36px_-18px_var(--shadow-color)]">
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
          Books · {listing.ownerFirstName}
        </p>
        <span className="h-1 w-1 rounded-full bg-moss/70 opacity-0 transition group-hover:opacity-100" />
      </div>
    </article>
  );
}

function AssistCard({ item }: { item: PortalAssist }) {
  return (
    <article className="listings-portal-card group shrink-0 rounded-2xl border border-border bg-wall px-3.5 py-3 text-sand shadow-[0_14px_30px_-18px_var(--shadow-color)] transition duration-300 hover:-translate-y-0.5 dark:text-[#1f1813]">
      <div className="flex items-center justify-between gap-2">
        <span className="rounded-full bg-sand/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-sand dark:bg-[#1f1813]/15 dark:text-[#1f1813]">
          {item.kind === "fee" ? "Fee assist" : "Medical"}
        </span>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
            item.status === "Soon"
              ? "bg-sand/10 text-sand/70 dark:bg-[#1f1813]/10 dark:text-[#1f1813]/70"
              : "bg-moss/90 text-sand dark:text-[#1f1813]"
          }`}
        >
          {item.status}
        </span>
      </div>
      <p className="mt-2 line-clamp-1 font-display text-sm font-semibold tracking-tight">
        {item.title}
      </p>
      <p className="mt-1 line-clamp-2 text-xs leading-snug text-sand/75 dark:text-[#1f1813]/75">
        {item.summary}
      </p>
      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-sand/15 pt-2 dark:border-[#1f1813]/15">
        <p className="line-clamp-1 text-[10px] font-medium text-sand/65 dark:text-[#1f1813]/65">
          {item.schoolOrPlace}
        </p>
        <p className="shrink-0 text-[10px] font-semibold text-sand/85 dark:text-[#1f1813]/85">
          {item.progressLabel}
        </p>
      </div>
    </article>
  );
}

function MarqueeColumn({
  kind,
  bookItems,
  assistItems,
  direction,
  duration,
  delay,
}: {
  kind: "books" | "assist";
  bookItems: PortalListing[];
  assistItems: PortalAssist[];
  direction: "up" | "down";
  duration: number;
  delay: number;
}) {
  const loopBooks = [...bookItems, ...bookItems];
  const loopAssist = [...assistItems, ...assistItems];

  return (
    <div className="listings-portal-col relative h-[24rem] overflow-hidden rounded-2xl border border-border/50 bg-sand/30 p-2 sm:h-[28rem] sm:p-2.5">
      <div className="pointer-events-none absolute left-2.5 top-2.5 z-10 rounded-md bg-surface/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-moss shadow-sm">
        {kind === "assist" ? "Assist" : "Books"}
      </div>
      <div
        className={`listings-portal-track flex flex-col gap-3 pt-7 ${
          direction === "up"
            ? "listings-portal-slide-up"
            : "listings-portal-slide-down"
        }`}
        style={{
          animationDuration: `${duration}s`,
          animationDelay: `${delay}s`,
        }}
      >
        {kind === "assist"
          ? loopAssist.map((item, i) => (
              <AssistCard key={`${item.id}-${i}`} item={item} />
            ))
          : loopBooks.map((listing, i) => (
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
  const [assistLive, setAssistLive] = useState<PortalAssist[]>([]);
  const [ready, setReady] = useState(initialListings.length > 0);

  useEffect(() => {
    if (initialListings.length > 0) {
      setReady(true);
    } else {
      setReady(true);
    }
    let cancelled = false;
    async function load() {
      try {
        const [listingsRes, campaignsRes] = await Promise.all([
          initialListings.length > 0
            ? null
            : fetch("/api/listings?limit=24", { cache: "no-store" }),
          fetch("/api/assist/campaigns", { cache: "no-store" }),
        ]);

        if (!cancelled && listingsRes?.ok) {
          const json = await listingsRes.json();
          setLive((json.listings ?? []) as PortalListing[]);
        }

        if (!cancelled && campaignsRes.ok) {
          const json = await campaignsRes.json();
          const rows = (json.campaigns ?? []) as Array<{
            id: string;
            type: string;
            title: string;
            summary: string;
            goalAmount: number;
            raisedAmount: number;
            status: string;
          }>;
          if (rows.length) {
            setAssistLive(
              rows.slice(0, 16).map((c) => ({
                id: c.id,
                kind: c.type?.toLowerCase().includes("medical")
                  ? "medical"
                  : "fee",
                title: c.title,
                summary: c.summary || "Verified assistance case",
                schoolOrPlace:
                  c.type?.toLowerCase().includes("medical")
                    ? "Medical assist"
                    : "Fee assist",
                progressLabel: `Rs ${Math.round(c.raisedAmount).toLocaleString()} of ${Math.round(c.goalAmount).toLocaleString()}`,
                status:
                  c.status === "PUBLISHED" || c.status === "OPEN"
                    ? "Open"
                    : "Verified",
              })),
            );
          }
        }
      } catch {
        // samples only
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [initialListings.length]);

  const bookColumns = useMemo(() => {
    const samples = makeSamples(Math.max(0, 24 - live.length));
    const pool = ready
      ? shuffle([...live, ...samples]).slice(0, 24)
      : [...live, ...samples].slice(0, 24);
    const mid = Math.ceil(pool.length / 2);
    return [
      padColumn(pool.slice(0, mid), 10, (n) => ({
        ...makeSamples(1)[0]!,
        id: `book-a-${n}`,
      })),
      padColumn(pool.slice(mid), 10, (n) => ({
        ...makeSamples(1)[0]!,
        id: `book-b-${n}`,
      })),
    ];
  }, [live, ready]);

  const assistColumns = useMemo(() => {
    const pool = shuffle(
      assistLive.length > 0
        ? [...assistLive, ...ASSIST_SAMPLES]
        : ASSIST_SAMPLES,
    ).slice(0, 20);
    const mid = Math.ceil(pool.length / 2);
    return [
      padColumn(pool.slice(0, mid), 10, (n) => ({
        ...ASSIST_SAMPLES[n % ASSIST_SAMPLES.length]!,
        id: `assist-a-${n}`,
      })),
      padColumn(pool.slice(mid), 10, (n) => ({
        ...ASSIST_SAMPLES[(n + 3) % ASSIST_SAMPLES.length]!,
        id: `assist-b-${n}`,
      })),
    ];
  }, [assistLive]);

  // 4 columns: Assist | Books | Assist | Books
  const columns: Array<{
    kind: "assist" | "books";
    books: PortalListing[];
    assist: PortalAssist[];
  }> = [
    { kind: "assist", books: [], assist: assistColumns[0]! },
    { kind: "books", books: bookColumns[0]!, assist: [] },
    { kind: "assist", books: [], assist: assistColumns[1]! },
    { kind: "books", books: bookColumns[1]!, assist: [] },
  ];

  const directions: Array<"up" | "down"> = ["up", "down", "up", "down"];
  const durations = [28, 31, 26, 33];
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
                Books · Fee assist · More coming
              </p>
              <h2 className="mt-2 text-display-lg font-semibold text-wall">
                Community help in motion
              </h2>
              <p className="mt-2 max-w-xl text-base leading-relaxed text-ink-muted sm:text-lg">
                A live peek at school book posts and verified fee assistance - 
                side by side. Sign up to contact, donate, or start your own
                request.
              </p>
            </div>
            <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
              <Link
                href="/assist"
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-surface px-5 text-base font-semibold text-wall transition hover:border-wall hover:bg-sand"
              >
                Explore assist
              </Link>
              <Link
                href="/signup"
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-wall px-5 text-base font-semibold text-sand shadow-[0_14px_28px_-16px_rgba(101,67,33,0.7)] transition hover:-translate-y-0.5 hover:bg-brown"
              >
                Join to browse all
              </Link>
            </div>
          </div>

          <div className="listings-portal relative mt-8 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
            {columns.map((col, i) => (
              <MarqueeColumn
                key={i}
                kind={col.kind}
                bookItems={col.books}
                assistItems={col.assist}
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
