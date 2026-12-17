"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { formatRelativeTime } from "@/lib/messages";
import type {
  DashboardListingStat,
  DashboardPerson,
} from "@/lib/dashboard-data";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

type InitialDashboard = {
  listings: DashboardListingStat[];
  people: DashboardPerson[];
  revealContact: boolean;
  assist?: {
    received: number;
    given: number;
    total: number;
  };
  stats?: {
    active: number;
    sold: number;
    donated: number;
    views: number;
    contacts: number;
    messages: number;
  };
};

function priceLabel(listing: DashboardListingStat) {
  if (listing.priceType === "free") return "Free";
  if (listing.priceAmount) return `Rs ${listing.priceAmount}`;
  if (listing.priceType === "priced") return "Priced";
  if (listing.priceType === "either") return "Free or priced";
  return null;
}

function conditionLabel(value: string | null) {
  if (value === "like_new") return "Like new";
  if (value === "good") return "Good";
  if (value === "fair") return "Fair / used";
  return null;
}

export function DashboardClient({
  initial,
  needsPhone: initialNeedsPhone,
  firstName: initialFirstName,
}: {
  initial: InitialDashboard;
  needsPhone: boolean;
  firstName: string;
}) {
  const { data: session } = useSession();
  const [listings, setListings] = useState(initial.listings);
  const [people, setPeople] = useState(initial.people);
  const [revealContact, setRevealContact] = useState(initial.revealContact);
  const [assist, setAssist] = useState(
    initial.assist ?? { received: 0, given: 0, total: 0 },
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const needsPhone = initialNeedsPhone || Boolean(session?.user?.needsPhone);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [slideIndex, setSlideIndex] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    listing: DashboardListingStat;
    kind: "delete" | "sold" | "donated";
  } | null>(null);

  const load = useCallback(async (silent = false) => {
    if (!silent) {
      setLoading(true);
      setError("");
    }
    try {
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        if (!silent) setError(json.error ?? "Failed to load dashboard");
        return;
      }
      setListings(json.listings ?? []);
      setPeople(json.people ?? []);
      setRevealContact(Boolean(json.revealContact));
      if (json.assist) {
        setAssist(json.assist);
      }
    } catch {
      if (!silent) setError("Failed to load dashboard");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const onFocus = () => {
      if (document.visibilityState === "visible") load(true);
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [load]);

  useEffect(() => {
    if (slideIndex >= listings.length && listings.length > 0) {
      setSlideIndex(listings.length - 1);
    }
  }, [listings.length, slideIndex]);

  const totals = useMemo(() => {
    return {
      active: listings.filter((l) => l.status === "active").length,
      sold: listings.filter((l) => l.status === "sold").length,
      donated: listings.filter((l) => l.status === "donated").length,
    };
  }, [listings]);

  const firstName =
    session?.user?.name?.split(" ")[0] ?? initialFirstName ?? "there";

  const peopleForListing = useCallback(
    (listingId: string) => {
      const rows = people.filter((p) => p.listingId === listingId);
      const byUser = new Map<string, DashboardPerson>();
      for (const person of rows) {
        const prev = byUser.get(person.userId);
        if (!prev) {
          byUser.set(person.userId, person);
          continue;
        }
        // Prefer message row; otherwise keep newer contact
        if (person.kind === "message" && prev.kind !== "message") {
          byUser.set(person.userId, {
            ...person,
            kind: "message",
          });
        } else if (
          person.kind === prev.kind &&
          new Date(person.at) > new Date(prev.at)
        ) {
          byUser.set(person.userId, person);
        }
      }
      return Array.from(byUser.values()).sort(
        (a, b) => new Date(b.at).getTime() - new Date(a.at).getTime(),
      );
    },
    [people],
  );

  function shareUrl(id: string) {
    if (typeof window === "undefined") {
      return `https://icandonate.com/share/${id}`;
    }
    return `${window.location.origin}/share/${id}`;
  }

  async function copyShare(id: string) {
    try {
      await navigator.clipboard.writeText(shareUrl(id));
      setCopiedId(id);
      setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 2000);
    } catch {
      setCopiedId(null);
    }
  }

  async function deleteListing(listing: DashboardListingStat) {
    setDeletingId(listing.id);
    setError("");
    try {
      const res = await fetch(`/api/listings/${listing.id}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error ?? "Could not delete listing");
        return;
      }
      setListings((prev) => prev.filter((l) => l.id !== listing.id));
      setPeople((prev) => prev.filter((p) => p.listingId !== listing.id));
      setConfirmAction(null);
    } catch {
      setError("Could not delete listing");
    } finally {
      setDeletingId(null);
    }
  }

  async function setListingStatus(
    listing: DashboardListingStat,
    status: "sold" | "donated" | "active",
  ) {
    setStatusUpdatingId(listing.id);
    setError("");
    try {
      const res = await fetch(`/api/listings/${listing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error ?? "Could not update listing");
        return;
      }
      setListings((prev) =>
        prev.map((l) =>
          l.id === listing.id
            ? { ...l, status: json.listing?.status ?? status }
            : l,
        ),
      );
      setConfirmAction(null);
    } catch {
      setError("Could not update listing");
    } finally {
      setStatusUpdatingId(null);
    }
  }

  function confirmCopy(action: NonNullable<typeof confirmAction>) {
    const place = action.listing.school;
    if (action.kind === "delete") {
      return {
        title: "Delete this listing?",
        description: `Delete this ${action.listing.type} listing for ${place}? It will be removed from the feed.`,
        confirmLabel: "Delete",
        tone: "danger" as const,
      };
    }
    if (action.kind === "sold") {
      return {
        title: "Mark as sold?",
        description: `Mark “${place}” as sold? Buyers will see it as closed.`,
        confirmLabel: "Mark sold",
        tone: "default" as const,
      };
    }
    return {
      title: "Mark as donated?",
      description: `Mark “${place}” as donated? It will leave the active feed.`,
      confirmLabel: "Mark donated",
      tone: "default" as const,
    };
  }

  const listing = listings[slideIndex] ?? null;
  const activity = listing ? peopleForListing(listing.id) : [];
  const open = listing ? expandedId === listing.id : false;
  const price = listing ? priceLabel(listing) : null;
  const condition = listing ? conditionLabel(listing.condition) : null;

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {needsPhone && (
        <div className="mb-4 rounded-2xl border border-moss/40 bg-sand-deep px-4 py-3 text-sm text-ink fade-up">
          Complete your profile: add a phone number in{" "}
          <Link
            href="/complete-profile"
            className="font-semibold text-wall underline"
          >
            Profile setup
          </Link>{" "}
          so you can coordinate the handover in messages.
        </div>
      )}

      <div className="fade-up overflow-hidden rounded-[1.75rem] border border-border bg-wall p-6 text-sand shadow-[0_28px_50px_-28px_var(--shadow-color)] sm:p-8 dark:text-[#1f1813]">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sand/65 dark:text-[#1f1813]/65">
              Your home base
            </p>
            <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
              Welcome, {firstName}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-sand/80 dark:text-[#1f1813]/80">
              Two modules in one account: Books for school-local sharing, and
              Assist for verified help you receive or give.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/books"
              className="inline-flex min-h-11 items-center rounded-xl bg-sand px-5 text-sm font-semibold text-wall transition hover:bg-white dark:bg-[#1f1813] dark:text-[#f3ebe0] dark:hover:bg-black"
            >
              New listing
            </Link>
            <Link
              href="/assist"
              className="inline-flex min-h-11 items-center rounded-xl border border-sand/35 px-5 text-sm font-semibold text-sand transition hover:bg-sand/10 dark:border-[#1f1813]/35 dark:text-[#1f1813]"
            >
              Open Assist
            </Link>
            <Link
              href="/messages"
              className="inline-flex min-h-11 items-center rounded-xl border border-sand/35 px-5 text-sm font-medium text-sand transition hover:bg-sand/10 dark:border-[#1f1813]/35 dark:text-[#1f1813]"
            >
              Messages
            </Link>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <Link
            href="/books"
            className="rounded-2xl border border-sand/20 bg-sand/10 p-4 transition hover:bg-sand/15 dark:border-[#1f1813]/20 dark:bg-[#1f1813]/10"
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-sand/70 dark:text-[#1f1813]/70">
              Module · Books
            </p>
            <p className="mt-1 font-display text-lg font-semibold">
              List or browse books
            </p>
            <p className="mt-1 text-xs leading-relaxed text-sand/75 dark:text-[#1f1813]/75">
              {totals.active} active · {totals.sold + totals.donated} sold /
              donated
            </p>
          </Link>
          <Link
            href="/assist"
            className="rounded-2xl border border-sand/20 bg-sand/10 p-4 transition hover:bg-sand/15 dark:border-[#1f1813]/20 dark:bg-[#1f1813]/10"
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-sand/70 dark:text-[#1f1813]/70">
              Module · Assist
            </p>
            <p className="mt-1 font-display text-lg font-semibold">
              Received & Given
            </p>
            <p className="mt-1 text-xs leading-relaxed text-sand/75 dark:text-[#1f1813]/75">
              {assist.received} received · {assist.given} given
            </p>
          </Link>
        </div>
      </div>

      {loading && <p className="mt-8 muted">Refreshing dashboard…</p>}
      {error && (
        <p className="mt-8 error-text" role="alert">
          {error}
        </p>
      )}

      {!error && (
        <>
          <section className="mt-8 grid gap-3 sm:grid-cols-3 fade-up-delay">
            <div className="stat-tile">
              <p className="text-xs font-semibold uppercase tracking-wide text-moss">
                Active books
              </p>
              <p className="mt-2 font-display text-2xl font-semibold text-wall sm:text-3xl">
                {totals.active}
              </p>
              <p className="mt-1 text-xs text-ink-muted">Open listings</p>
            </div>
            <div className="stat-tile">
              <p className="text-xs font-semibold uppercase tracking-wide text-moss">
                Closed books
              </p>
              <p className="mt-2 font-display text-2xl font-semibold text-wall sm:text-3xl">
                {totals.sold + totals.donated}
              </p>
              <p className="mt-1 text-xs text-ink-muted">Sold or donated</p>
            </div>
            <Link
              href="/assist"
              className="stat-tile block transition hover:border-wall/40 hover:bg-sand-deep/40"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-moss">
                Assist total
              </p>
              <p className="mt-2 font-display text-2xl font-semibold text-wall sm:text-3xl">
                {assist.total}
              </p>
              <div className="mt-2 space-y-0.5 text-xs text-ink-muted">
                <p>
                  Received:{" "}
                  <strong className="text-ink">{assist.received}</strong>
                </p>
                <p>
                  Given: <strong className="text-ink">{assist.given}</strong>
                </p>
              </div>
            </Link>
          </section>

          <section className="mt-8 grid gap-3 sm:grid-cols-2 fade-up-delay">
            <Link
              href="/listings"
              className="rounded-2xl border border-border bg-surface p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-wall/40"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-moss">
                Quick action
              </p>
              <p className="mt-1 font-display text-lg font-semibold text-ink">
                Browse other books
              </p>
              <p className="mt-1 text-sm text-ink-muted">
                See what people listed near your school.
              </p>
            </Link>
            <Link
              href="/assist/fee/new"
              className="rounded-2xl border border-border bg-surface p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-wall/40"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-moss">
                Quick action
              </p>
              <p className="mt-1 font-display text-lg font-semibold text-ink">
                Start fee assist request
              </p>
              <p className="mt-1 text-sm text-ink-muted">
                Open a verified Received case for school fees.
              </p>
            </Link>
          </section>

          <section id="listings" className="mt-10 scroll-mt-24 fade-up-delay-2">
            <div className="mb-4 flex items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-semibold text-ink">
                  Your book listings
                </h2>
                <p className="mt-1 text-sm text-ink-muted">
                  Manage posts, see who contacted you, and open chats.
                </p>
              </div>
              <Link href="/books" className="text-sm font-semibold text-wall">
                + New
              </Link>
            </div>
            {listings.length === 0 ? (
              <div className="panel">
                <p className="font-display text-lg font-semibold text-ink">
                  No listings yet
                </p>
                <p className="mt-1 text-sm text-ink-muted">
                  Create your first book post - donate free or set a fair price.
                </p>
                <Link href="/books" className="btn-primary mt-4 inline-flex">
                  Create listing
                </Link>
              </div>
            ) : listing ? (
              <div className="relative mx-auto flex max-w-3xl items-stretch gap-2 sm:gap-3">
                <button
                  type="button"
                  aria-label="Previous listing"
                  disabled={slideIndex <= 0}
                  onClick={() => setSlideIndex((i) => Math.max(0, i - 1))}
                  className="my-auto inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-xl font-semibold text-wall shadow-sm transition hover:border-wall hover:bg-sand disabled:pointer-events-none disabled:opacity-30 sm:h-12 sm:w-12"
                >
                  ‹
                </button>

                <div className="stat-tile min-w-0 flex-1 !p-4 sm:!p-6">
                  <p className="mb-3 text-center text-xs font-semibold uppercase tracking-wide text-moss">
                    {slideIndex + 1} / {listings.length}
                  </p>

                  <div className="flex flex-col gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={
                            listing.type === "sell" ? "badge-sell" : "badge-buy"
                          }
                        >
                          {listing.type === "sell" ? "Sell" : "Buy"}
                        </span>
                        <span className="badge-soft">{listing.status}</span>
                        {price && <span className="badge-soft">{price}</span>}
                        {condition && (
                          <span className="badge-soft">{condition}</span>
                        )}
                      </div>

                      <p className="mt-3 font-display text-lg font-semibold text-ink sm:text-xl">
                        {listing.grade
                          ? `${listing.grade} · ${listing.school}`
                          : listing.school}
                      </p>
                      <p className="mt-1 text-sm text-ink-muted">
                        {listing.city} · {formatRelativeTime(listing.createdAt)}
                      </p>

                      {listing.booksDetail && (
                        <p className="mt-3 line-clamp-4 whitespace-pre-wrap text-sm leading-relaxed text-ink sm:text-[0.95rem]">
                          {open
                            ? listing.booksDetail
                            : listing.booksDetail.slice(0, 160) +
                              (listing.booksDetail.length > 160 ? "…" : "")}
                        </p>
                      )}
                      {open && listing.notes ? (
                        <p className="mt-2 text-sm text-ink-muted">
                          Notes: {listing.notes}
                        </p>
                      ) : null}

                      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-muted">
                        <span>
                          <strong className="text-ink">
                            {listing.contacts}
                          </strong>{" "}
                          contacted
                        </span>
                        <span>
                          <strong className="text-ink">
                            {listing.messages}
                          </strong>{" "}
                          messages
                        </span>
                      </div>

                      {activity.length > 0 && (
                        <div className="mt-4 rounded-xl border border-border/70 bg-sand/50 px-3 py-3 sm:px-4">
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-moss">
                            Who contacted
                          </p>
                          <ul className="mt-2 flex flex-col gap-2">
                            {(open ? activity : activity.slice(0, 2)).map(
                              (person) => (
                                <li
                                  key={`${person.listingId}-${person.userId}`}
                                  className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
                                >
                                  <div>
                                    <p className="text-sm font-semibold text-ink">
                                      {person.name}
                                      <span className="ml-2 text-xs font-medium text-ink-soft">
                                        · {formatRelativeTime(person.at)}
                                      </span>
                                    </p>
                                    {person.lastMessagePreview ? (
                                      <p className="text-xs text-ink-muted">
                                        “{person.lastMessagePreview}”
                                      </p>
                                    ) : null}
                                    {revealContact &&
                                      (person.phone || person.email) && (
                                        <p className="text-xs text-ink-muted">
                                          {[person.phone, person.email]
                                            .filter(Boolean)
                                            .join(" · ")}
                                        </p>
                                      )}
                                  </div>
                                  <Link
                                    href={`/messages?listingId=${person.listingId}&userId=${person.userId}`}
                                    className="btn-secondary !min-h-8 shrink-0 !px-2.5 !py-1 text-xs"
                                  >
                                    Message
                                  </Link>
                                </li>
                              ),
                            )}
                          </ul>
                          {activity.length > 2 && (
                            <button
                              type="button"
                              className="mt-2 text-xs font-semibold text-wall underline"
                              onClick={() =>
                                setExpandedId(open ? null : listing.id)
                              }
                            >
                              {open
                                ? "Show less"
                                : `Show all ${activity.length}`}
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2 border-t border-border/60 pt-4">
                      <Link
                        href={`/listings/${listing.id}`}
                        className="btn-primary !min-h-10 px-4 text-sm"
                      >
                        View
                      </Link>
                      <button
                        type="button"
                        onClick={() => void copyShare(listing.id)}
                        className="btn-secondary !min-h-10 px-4 text-sm"
                      >
                        {copiedId === listing.id ? "Copied!" : "Share"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setExpandedId(open ? null : listing.id)}
                        className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-muted transition hover:border-wall hover:bg-sand-deep hover:text-wall"
                      >
                        {open ? "Hide" : "Details"}
                      </button>
                      {listing.status === "active" && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmAction({ listing, kind: "sold" })
                            }
                            disabled={statusUpdatingId === listing.id}
                            className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-muted transition hover:border-wall hover:bg-sand-deep hover:text-wall disabled:opacity-50"
                          >
                            Sold
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmAction({ listing, kind: "donated" })
                            }
                            disabled={statusUpdatingId === listing.id}
                            className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-muted transition hover:border-wall hover:bg-sand-deep hover:text-wall disabled:opacity-50"
                          >
                            Donated
                          </button>
                        </>
                      )}
                      {(listing.status === "sold" ||
                        listing.status === "donated") && (
                        <button
                          type="button"
                          onClick={() => setListingStatus(listing, "active")}
                          disabled={statusUpdatingId === listing.id}
                          className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-muted transition hover:border-wall hover:bg-sand-deep hover:text-wall disabled:opacity-50"
                        >
                          Relist
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmAction({ listing, kind: "delete" })
                        }
                        disabled={deletingId === listing.id}
                        className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-muted transition hover:border-wall hover:bg-sand-deep hover:text-wall disabled:opacity-50"
                      >
                        {deletingId === listing.id ? "…" : "Delete"}
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  aria-label="Next listing"
                  disabled={slideIndex >= listings.length - 1}
                  onClick={() =>
                    setSlideIndex((i) => Math.min(listings.length - 1, i + 1))
                  }
                  className="my-auto inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-xl font-semibold text-wall shadow-sm transition hover:border-wall hover:bg-sand disabled:pointer-events-none disabled:opacity-30 sm:h-12 sm:w-12"
                >
                  ›
                </button>
              </div>
            ) : null}
          </section>

          <section className="mt-10 fade-up-delay-2">
            <div className="mb-4 flex items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-semibold text-ink">
                  Assist
                </h2>
                <p className="mt-1 text-sm text-ink-muted">
                  Two sides of help: Received (your requests) and Given (your
                  donations).
                </p>
              </div>
              <Link href="/assist" className="text-sm font-semibold text-wall">
                Open hub
              </Link>
            </div>
            <div className="mb-4 grid gap-3 sm:grid-cols-2">
              <Link
                href="/assist/fee"
                className="rounded-2xl border border-border bg-surface p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-wall/40"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-moss">
                  Received
                </p>
                <p className="mt-1 font-display text-2xl font-semibold text-wall">
                  {assist.received}
                </p>
                <p className="mt-1 text-sm text-ink-muted">
                  Fee help requests you submitted for verification / support.
                </p>
              </Link>
              <Link
                href="/assist/fee"
                className="rounded-2xl border border-border bg-surface p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-wall/40"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-moss">
                  Given
                </p>
                <p className="mt-1 font-display text-2xl font-semibold text-wall">
                  {assist.given}
                </p>
                <p className="mt-1 text-sm text-ink-muted">
                  Donations you made toward verified fee assistance cases.
                </p>
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <article className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-display text-lg font-semibold text-ink">
                    Education fee assistance
                  </h3>
                  <span className="rounded-md bg-sand-deep px-2.5 py-0.5 text-xs font-semibold text-moss">
                    Open now
                  </span>
                </div>
                <p className="mt-2 text-sm text-ink-muted">
                  Request verified fee support. Donations go to the school -
                  never cash to the student.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link href="/assist/fee/new" className="btn-primary text-sm">
                    Start request
                  </Link>
                  <Link href="/assist/fee" className="btn-secondary text-sm">
                    Browse
                  </Link>
                </div>
              </article>
              <article className="rounded-2xl border border-border bg-sand-deep/40 p-5">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-display text-lg font-semibold text-ink">
                    Medical assistance
                  </h3>
                  <span className="rounded-md bg-surface px-2.5 py-0.5 text-xs font-semibold text-ink-muted">
                    Coming soon
                  </span>
                </div>
                <p className="mt-2 text-sm text-ink-muted">
                  Treatment support paid to hospital or pharmacy - not open for
                  requests yet.
                </p>
              </article>
            </div>
          </section>
        </>
      )}

      {confirmAction ? (
        <ConfirmDialog
          open
          {...confirmCopy(confirmAction)}
          busy={
            confirmAction.kind === "delete"
              ? deletingId === confirmAction.listing.id
              : statusUpdatingId === confirmAction.listing.id
          }
          onCancel={() => {
            if (deletingId || statusUpdatingId) return;
            setConfirmAction(null);
          }}
          onConfirm={() => {
            if (confirmAction.kind === "delete") {
              void deleteListing(confirmAction.listing);
            } else {
              void setListingStatus(confirmAction.listing, confirmAction.kind);
            }
          }}
        />
      ) : null}
    </main>
  );
}
