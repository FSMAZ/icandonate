"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { MEETUP_METHODS } from "@/lib/config";
import { formatRelativeTime } from "@/lib/messages";
import type {
  DashboardListingStat,
  DashboardPerson,
} from "@/lib/dashboard-data";

type InitialDashboard = {
  listings: DashboardListingStat[];
  people: DashboardPerson[];
  revealContact: boolean;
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

function meetupLabel(value: string) {
  return MEETUP_METHODS.find((m) => m.value === value)?.label ?? value;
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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const needsPhone = initialNeedsPhone || Boolean(session?.user?.needsPhone);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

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

  const totals = useMemo(() => {
    return {
      views: listings.reduce((sum, l) => sum + l.views, 0),
      contacts: listings.reduce((sum, l) => sum + l.contacts, 0),
      messages: listings.reduce((sum, l) => sum + l.messages, 0),
      active: listings.filter((l) => l.status === "active").length,
      sold: listings.filter((l) => l.status === "sold").length,
      donated: listings.filter((l) => l.status === "donated").length,
    };
  }, [listings]);

  const firstName =
    session?.user?.name?.split(" ")[0] ?? initialFirstName ?? "there";

  const peopleForListing = useCallback(
    (listingId: string) => people.filter((p) => p.listingId === listingId),
    [people],
  );

  async function deleteListing(listing: DashboardListingStat) {
    const confirmed = window.confirm(
      `Delete this ${listing.type} listing for ${listing.school}? It will be removed from the feed.`,
    );
    if (!confirmed) return;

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
    } catch {
      setError("Could not update listing");
    } finally {
      setStatusUpdatingId(null);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      {needsPhone && (
        <div className="mb-4 rounded-2xl border border-moss/40 bg-sand-deep px-4 py-3 text-sm text-ink fade-up">
          Complete your profile: add a phone number in{" "}
          <Link href="/settings" className="font-semibold text-wall underline">
            Settings
          </Link>{" "}
          so neighbours can coordinate meetups.
        </div>
      )}

      <div className="fade-up overflow-hidden rounded-[1.75rem] border border-border bg-gradient-to-br from-wall via-brown to-[#3d2814] p-6 text-sand shadow-[0_28px_50px_-28px_rgba(101,67,33,0.65)] sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sand/65">
          Dashboard
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-sand sm:text-3xl">
          Welcome, {firstName}
        </h1>
        <p className="mt-2 max-w-xl text-sm text-sand/80">
          Your posts live here. The public listings page only shows other
          people&apos;s books.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/books"
            className="inline-flex min-h-11 items-center rounded-xl bg-sand px-5 text-sm font-semibold text-wall transition hover:bg-white"
          >
            New listing
          </Link>
          <Link
            href="/listings"
            className="inline-flex min-h-11 items-center rounded-xl border border-sand/30 px-5 text-sm font-medium text-sand transition hover:bg-sand/10"
          >
            Browse others
          </Link>
          <Link
            href="/messages"
            className="inline-flex min-h-11 items-center rounded-xl border border-sand/30 px-5 text-sm font-medium text-sand transition hover:bg-sand/10"
          >
            Open messages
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
          <section className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 fade-up-delay">
            <div className="stat-tile">
              <p className="text-xs font-semibold uppercase tracking-wide text-moss">
                Active
              </p>
              <p className="mt-2 font-display text-2xl font-semibold text-wall sm:text-3xl">
                {totals.active}
              </p>
            </div>
            <div className="stat-tile">
              <p className="text-xs font-semibold uppercase tracking-wide text-moss">
                Sold / donated
              </p>
              <p className="mt-2 font-display text-2xl font-semibold text-wall sm:text-3xl">
                {totals.sold + totals.donated}
              </p>
            </div>
            <div className="stat-tile">
              <p className="text-xs font-semibold uppercase tracking-wide text-moss">
                Interested people
              </p>
              <p className="mt-2 font-display text-2xl font-semibold text-wall sm:text-3xl">
                {totals.views}
              </p>
            </div>
            <div className="stat-tile">
              <p className="text-xs font-semibold uppercase tracking-wide text-moss">
                Message threads
              </p>
              <p className="mt-2 font-display text-2xl font-semibold text-wall sm:text-3xl">
                {totals.contacts}
              </p>
            </div>
            <div className="stat-tile">
              <p className="text-xs font-semibold uppercase tracking-wide text-moss">
                Total messages
              </p>
              <p className="mt-2 font-display text-2xl font-semibold text-wall sm:text-3xl">
                {totals.messages}
              </p>
            </div>
            <div className="stat-tile">
              <p className="text-xs font-semibold uppercase tracking-wide text-moss">
                Recent activity
              </p>
              <p className="mt-2 font-display text-2xl font-semibold text-wall sm:text-3xl">
                {people.length}
              </p>
            </div>
          </section>

          <section id="listings" className="mt-10 scroll-mt-24 fade-up-delay-2">
            <div className="mb-4 flex items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-semibold text-ink">
                  Your listings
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
                <p className="muted">
                  No listings yet.{" "}
                  <Link
                    href="/books"
                    className="font-semibold text-wall underline"
                  >
                    Create one
                  </Link>
                </p>
              </div>
            ) : (
              <ul className="flex flex-col gap-3">
                {listings.map((listing) => {
                  const activity = peopleForListing(listing.id);
                  const open = expandedId === listing.id;
                  const price = priceLabel(listing);
                  const condition = conditionLabel(listing.condition);

                  return (
                    <li key={listing.id} className="stat-tile !p-4 sm:!p-5">
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={
                                listing.type === "sell"
                                  ? "badge-sell"
                                  : "badge-buy"
                              }
                            >
                              {listing.type === "sell" ? "Sell" : "Buy"}
                            </span>
                            <span className="badge-soft">{listing.status}</span>
                            {price && (
                              <span className="badge-soft">{price}</span>
                            )}
                            {condition && (
                              <span className="badge-soft">{condition}</span>
                            )}
                            {listing.meetupMethod && (
                              <span className="badge-soft">
                                {meetupLabel(listing.meetupMethod)}
                              </span>
                            )}
                          </div>

                          <p className="mt-3 font-display text-lg font-semibold text-ink">
                            {listing.grade
                              ? `${listing.grade} · ${listing.school}`
                              : listing.school}
                          </p>
                          <p className="mt-0.5 text-sm text-ink-muted">
                            {listing.city} · posted{" "}
                            {formatRelativeTime(listing.createdAt)}
                            {listing.lastActivityAt
                              ? ` · last activity ${formatRelativeTime(listing.lastActivityAt)}`
                              : ""}
                          </p>

                          {listing.booksDetail && (
                            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink">
                              {open
                                ? listing.booksDetail
                                : `${listing.booksDetail.slice(0, 160)}${listing.booksDetail.length > 160 ? "…" : ""}`}
                            </p>
                          )}
                          {open && listing.notes ? (
                            <p className="mt-2 text-sm text-ink-muted">
                              Notes: {listing.notes}
                            </p>
                          ) : null}

                          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-muted">
                            <span>
                              <strong className="text-ink">{listing.views}</strong>{" "}
                              interested
                            </span>
                            <span>
                              <strong className="text-ink">
                                {listing.contacts}
                              </strong>{" "}
                              people messaged
                            </span>
                            <span>
                              <strong className="text-ink">
                                {listing.messages}
                              </strong>{" "}
                              messages
                            </span>
                            {listing.expiresAt ? (
                              <span>
                                expires{" "}
                                {formatRelativeTime(listing.expiresAt)}
                              </span>
                            ) : null}
                          </div>

                          {activity.length > 0 && (
                            <div className="mt-4 rounded-xl border border-border/70 bg-sand/50 px-3 py-3">
                              <p className="text-xs font-semibold uppercase tracking-wide text-moss">
                                Who interacted
                              </p>
                              <ul className="mt-2 flex flex-col gap-2">
                                {(open ? activity : activity.slice(0, 3)).map(
                                  (person) => (
                                    <li
                                      key={`${person.kind}-${person.listingId}-${person.userId}-${person.at}`}
                                      className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
                                    >
                                      <div>
                                        <p className="text-sm font-semibold text-ink">
                                          {person.name}
                                          <span className="ml-2 text-xs font-medium text-ink-soft">
                                            {person.kind === "message"
                                              ? "messaged"
                                              : "contacted"}{" "}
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
                                        className="btn-secondary !min-h-9 shrink-0 !px-3 !py-1.5 text-xs"
                                      >
                                        Message
                                      </Link>
                                    </li>
                                  ),
                                )}
                              </ul>
                              {activity.length > 3 && (
                                <button
                                  type="button"
                                  className="mt-2 text-xs font-semibold text-wall underline"
                                  onClick={() =>
                                    setExpandedId(open ? null : listing.id)
                                  }
                                >
                                  {open
                                    ? "Show less"
                                    : `Show all ${activity.length} people`}
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="flex shrink-0 flex-row flex-wrap gap-2 lg:flex-col lg:items-stretch">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedId(open ? null : listing.id)
                            }
                            className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-ink-muted transition hover:bg-sand-deep hover:text-wall"
                          >
                            {open ? "Hide details" : "Full details"}
                          </button>
                          {listing.status === "active" && (
                            <>
                          <button
                            type="button"
                            onClick={() =>
                              setListingStatus(listing, "sold")
                            }
                            disabled={statusUpdatingId === listing.id}
                            className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-sm font-medium text-ink-muted transition hover:border-wall hover:bg-sand-deep hover:text-wall disabled:opacity-50"
                          >
                            Mark sold
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setListingStatus(listing, "donated")
                            }
                            disabled={statusUpdatingId === listing.id}
                            className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-sm font-medium text-ink-muted transition hover:border-wall hover:bg-sand-deep hover:text-wall disabled:opacity-50"
                          >
                            Mark donated
                          </button>
                            </>
                          )}
                          {(listing.status === "sold" ||
                            listing.status === "donated") && (
                            <button
                              type="button"
                              onClick={() =>
                                setListingStatus(listing, "active")
                              }
                              disabled={statusUpdatingId === listing.id}
                              className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-sm font-medium text-ink-muted transition hover:border-wall hover:bg-sand-deep hover:text-wall disabled:opacity-50"
                            >
                              Relist
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteListing(listing)}
                            disabled={deletingId === listing.id}
                            className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-sm font-medium text-ink-muted transition hover:border-wall hover:bg-sand-deep hover:text-wall disabled:opacity-50"
                          >
                            {deletingId === listing.id
                              ? "Deleting…"
                              : "Delete"}
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="mt-10 fade-up-delay-2">
            <h2 className="font-display text-2xl font-semibold text-ink">
              Activity feed
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              People who contacted or messaged your listings.
            </p>
            {people.length === 0 ? (
              <p className="mt-3 muted">
                When someone contacts or messages you, their details will show
                up here.
              </p>
            ) : (
              <ul className="mt-4 flex flex-col gap-3">
                {people.map((person) => (
                  <li
                    key={`${person.kind}-${person.listingId}-${person.userId}-${person.at}`}
                    className="stat-tile !p-4"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="font-display text-lg font-semibold text-ink">
                          {person.name}
                        </p>
                        <p className="mt-1 text-sm text-ink-muted">
                          {person.kind === "message"
                            ? "Sent a message"
                            : "Tapped Contact"}{" "}
                          ·{" "}
                          {person.listingGrade
                            ? `${person.listingGrade} · `
                            : ""}
                          {person.listingSchool} ·{" "}
                          {formatRelativeTime(person.at)}
                        </p>
                        {person.lastMessagePreview ? (
                          <p className="mt-1 text-sm text-ink">
                            “{person.lastMessagePreview}”
                          </p>
                        ) : null}
                        {revealContact && (person.phone || person.email) && (
                          <div className="mt-2 space-y-0.5 text-sm text-ink-muted">
                            {person.phone && <p>Phone: {person.phone}</p>}
                            {person.email && <p>Email: {person.email}</p>}
                          </div>
                        )}
                      </div>
                      <Link
                        href={`/messages?listingId=${person.listingId}&userId=${person.userId}`}
                        className="btn-primary shrink-0 !min-h-10 !px-4 !py-2 text-sm"
                      >
                        Message
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </main>
  );
}
