"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { formatRelativeTime } from "@/lib/messages";

type ListingStat = {
  id: string;
  type: string;
  priceType: string | null;
  school: string;
  grade: string;
  booksDetail: string;
  condition: string | null;
  status: string;
  views: number;
  contacts: number;
};

type Person = {
  userId: string;
  name: string;
  school: string;
  listingId: string;
  listingSchool: string;
  at: string;
  kind: "view" | "contact";
  phone?: string;
  email?: string;
};

type InitialDashboard = {
  listings: ListingStat[];
  people: Person[];
  revealContact: boolean;
};

/** Hidden for now - set true to restore the viewers/contacts list */
const SHOW_PEOPLE_SECTION = false;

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
  const [listings, setListings] = useState<ListingStat[]>(initial.listings);
  const [people, setPeople] = useState<Person[]>(initial.people);
  const [revealContact, setRevealContact] = useState(initial.revealContact);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const needsPhone = initialNeedsPhone || Boolean(session?.user?.needsPhone);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null);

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
    // Soft refresh only when tab is focused again - avoids constant polling load.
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
      active: listings.filter((l) => l.status === "active").length,
    };
  }, [listings]);

  const firstName =
    session?.user?.name?.split(" ")[0] ?? initialFirstName ?? "there";

  async function deleteListing(listing: ListingStat) {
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
    } catch {
      setError("Could not delete listing");
    } finally {
      setDeletingId(null);
    }
  }

  async function setListingStatus(
    listing: ListingStat,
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
          Track your listings, reply to neighbours, and keep books moving.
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
            Browse listings
          </Link>
          <Link
            href="/messages"
            className="inline-flex min-h-11 items-center rounded-xl border border-sand/30 px-5 text-sm font-medium text-sand transition hover:bg-sand/10"
          >
            Open messages
          </Link>
        </div>
      </div>

      <section className="mt-8 fade-up-delay">
        <h2 className="text-lg font-bold tracking-tight text-ink">
          What do you need?
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <Link
            href="/books"
            className="panel block transition hover:-translate-y-0.5 hover:border-brown"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="font-bold text-ink">Books</p>
              <span className="badge-live">Open</span>
            </div>
            <p className="mt-1 text-sm text-ink-muted">
              Buy or sell textbooks with full details.
            </p>
          </Link>
          <div className="panel opacity-55">
            <div className="flex items-start justify-between gap-2">
              <p className="font-bold text-ink">Blood donation</p>
              <span className="badge-soon">Coming soon</span>
            </div>
            <p className="mt-1 text-sm text-ink-muted">Not available yet.</p>
          </div>
          <div className="panel opacity-55">
            <div className="flex items-start justify-between gap-2">
              <p className="font-bold text-ink">NGO help</p>
              <span className="badge-soon">Coming soon</span>
            </div>
            <p className="mt-1 text-sm text-ink-muted">Not available yet.</p>
          </div>
        </div>
      </section>

      {loading && <p className="mt-8 muted">Refreshing dashboard…</p>}
      {error && (
        <p className="mt-8 error-text" role="alert">
          {error}
        </p>
      )}

      {!error && (
        <>
          <section className="mt-8 grid gap-4 sm:grid-cols-3 fade-up-delay">
            <div className="stat-tile">
              <p className="text-xs font-semibold uppercase tracking-wide text-moss">
                Active listings
              </p>
              <p className="mt-2 font-display text-2xl font-semibold text-wall sm:text-3xl">
                {totals.active}
              </p>
            </div>
            <div className="stat-tile">
              <p className="text-xs font-semibold uppercase tracking-wide text-moss">
                Total views
              </p>
              <p className="mt-2 font-display text-2xl font-semibold text-wall sm:text-3xl">
                {totals.views}
              </p>
            </div>
            <div className="stat-tile">
              <p className="text-xs font-semibold uppercase tracking-wide text-moss">
                Total contacts
              </p>
              <p className="mt-2 font-display text-2xl font-semibold text-wall sm:text-3xl">
                {totals.contacts}
              </p>
            </div>
          </section>

          <section id="listings" className="mt-10 scroll-mt-24 fade-up-delay-2">
            <div className="mb-4 flex items-end justify-between gap-3">
              <h2 className="font-display text-2xl font-semibold text-ink">
                Your listings
              </h2>
              <Link href="/listings" className="text-sm font-semibold text-wall">
                View all listings →
              </Link>
            </div>
            {listings.length === 0 ? (
              <div className="panel">
                <p className="muted">
                  Abhi koi listing nahi.{" "}
                  <Link
                    href="/books"
                    className="font-semibold text-wall underline"
                  >
                    Create one
                  </Link>
                </p>
              </div>
            ) : (
              <ul className="grid gap-3 md:grid-cols-2">
                {listings.map((listing) => (
                  <li key={listing.id} className="stat-tile !p-4">
                    <div className="flex items-start justify-between gap-3">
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
                        </div>
                        <p className="mt-3 font-medium text-ink">
                          {listing.grade
                            ? `${listing.grade} · ${listing.school}`
                            : listing.school}
                        </p>
                        {listing.booksDetail && (
                          <p className="mt-1 line-clamp-2 text-sm text-ink-muted">
                            {listing.booksDetail}
                          </p>
                        )}
                        <p className="mt-1 text-sm text-ink-muted">
                          {listing.views} views, {listing.contacts} contacts
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        {listing.status === "active" && (
                          <>
                            <button
                              type="button"
                              onClick={() => setListingStatus(listing, "sold")}
                              disabled={statusUpdatingId === listing.id}
                              className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-ink-muted transition hover:bg-sand-deep hover:text-wall disabled:opacity-50"
                            >
                              Mark sold
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setListingStatus(listing, "donated")
                              }
                              disabled={statusUpdatingId === listing.id}
                              className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-ink-muted transition hover:bg-sand-deep hover:text-wall disabled:opacity-50"
                            >
                              Mark donated
                            </button>
                          </>
                        )}
                        {(listing.status === "sold" ||
                          listing.status === "donated") && (
                          <button
                            type="button"
                            onClick={() => setListingStatus(listing, "active")}
                            disabled={statusUpdatingId === listing.id}
                            className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-ink-muted transition hover:bg-sand-deep hover:text-wall disabled:opacity-50"
                          >
                            Relist
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => deleteListing(listing)}
                          disabled={deletingId === listing.id}
                          className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-ink-muted transition hover:bg-sand-deep hover:text-wall disabled:opacity-50"
                        >
                          {deletingId === listing.id ? "Deleting…" : "Delete"}
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {SHOW_PEOPLE_SECTION && (
            <section className="mt-10">
              <h2 className="font-display text-2xl font-semibold text-ink">
                People who viewed/contacted your listings
              </h2>
              {people.length === 0 ? (
                <p className="mt-3 muted">
                  Jab koi Contact karega, yahan dikhega.
                </p>
              ) : (
                <ul className="mt-4 flex flex-col gap-3">
                  {people.map((person) => (
                    <li
                      key={`${person.listingId}-${person.userId}`}
                      className="stat-tile !p-4"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="font-display text-lg font-semibold text-ink">
                            {person.name}
                          </p>
                          <p className="muted">{person.school}</p>
                          <p className="mt-1 text-xs text-ink-soft">
                            {person.kind === "contact" ? "Contacted" : "Viewed"}{" "}
                            · {person.listingSchool} ·{" "}
                            {formatRelativeTime(person.at)}
                          </p>
                          {revealContact && (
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
          )}
        </>
      )}
    </main>
  );
}
