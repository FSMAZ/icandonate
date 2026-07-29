"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { MEETUP_METHODS } from "@/lib/config";
import { formatRelativeTime } from "@/lib/messages";
import {
  InstitutionCascade,
  type InstitutionFilterValue,
} from "@/components/InstitutionCascade";

type FeedListing = {
  id: string;
  type: string;
  priceType: string | null;
  priceAmount: number | null;
  school: string;
  schoolId?: string | null;
  institutionType?: string | null;
  areaName?: string | null;
  grade: string;
  booksDetail: string;
  condition: string | null;
  notes: string;
  meetupMethod: string;
  city: string;
  createdAt: string;
  ownerFirstName: string;
  ownerId: string;
  isMine?: boolean;
  contacted?: boolean;
};

type RevealedOwner = {
  name: string;
  email: string | null;
  phone: string | null;
  contactPriority?: string[];
};

type Filters = InstitutionFilterValue & {
  price: string;
};

function priceBadge(listing: FeedListing) {
  if (listing.priceType === "free") return "Free";
  if (
    listing.priceType === "priced" ||
    listing.priceType === "half_price"
  ) {
    if (listing.priceAmount) return `Rs ${listing.priceAmount}`;
    return listing.priceType === "half_price" ? "Half price" : "Priced";
  }
  if (listing.priceType === "either") return "Free or priced";
  return null;
}

function conditionLabel(value: string | null) {
  if (value === "like_new") return "Like new";
  if (value === "good") return "Good";
  if (value === "fair") return "Fair / used";
  return null;
}

function meetupLabel(value: string) {
  return MEETUP_METHODS.find((m) => m.value === value)?.label ?? value;
}

const emptyFilters: Filters = {
  town: "",
  areaId: "",
  institutionType: "",
  ownership: "",
  schoolId: "",
  grade: "",
  price: "",
};

function filtersFromParams(params: URLSearchParams): Filters {
  return {
    town: params.get("town")?.trim() || "",
    areaId: params.get("areaId")?.trim() || "",
    institutionType:
      (params.get("institutionType")?.trim().toUpperCase() as Filters["institutionType"]) ||
      "",
    ownership:
      (params.get("ownership")?.trim().toUpperCase() as Filters["ownership"]) ||
      "",
    schoolId: params.get("schoolId")?.trim() || "",
    grade: params.get("grade")?.trim() || "",
    price: params.get("price")?.trim() || "",
  };
}

function ListingsPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session } = useSession();
  const [listings, setListings] = useState<FeedListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  /** Live filters - cascade + price stay in sync with results + URL */
  const [filters, setFilters] = useState<Filters>(() =>
    filtersFromParams(new URLSearchParams(searchParams.toString())),
  );
  const [contactingId, setContactingId] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<{
    listing: FeedListing;
    owner: RevealedOwner;
  } | null>(null);
  const [viewListing, setViewListing] = useState<FeedListing | null>(null);
  const [shareListing, setShareListing] = useState<FeedListing | null>(null);
  const [copied, setCopied] = useState(false);
  const [areaPrefApplied, setAreaPrefApplied] = useState(false);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    if (filters.town) params.set("town", filters.town);
    if (filters.areaId) params.set("areaId", filters.areaId);
    if (filters.institutionType) {
      params.set("institutionType", filters.institutionType);
    }
    if (filters.ownership) params.set("ownership", filters.ownership);
    if (filters.schoolId) params.set("schoolId", filters.schoolId);
    if (filters.grade) params.set("grade", filters.grade);
    if (filters.price) params.set("price", filters.price);
    return params.toString();
  }, [filters]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const all: FeedListing[] = [];
      let cursor: string | null = null;
      for (let page = 0; page < 20; page++) {
        const params = new URLSearchParams(queryString);
        params.set("limit", "50");
        if (cursor) params.set("cursor", cursor);
        const res = await fetch(`/api/listings?${params.toString()}`, {
          cache: "no-store",
        });
        const json = await res.json();
        if (!res.ok) {
          setError(json.error ?? "Failed to load listings");
          return;
        }
        all.push(...(json.listings ?? []));
        cursor = json.nextCursor ?? null;
        if (!cursor) break;
      }
      setListings(all);
    } catch {
      setError("Failed to load listings");
    } finally {
      setLoading(false);
    }
  }, [queryString]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!session?.user || areaPrefApplied) return;
    const hasUrlArea =
      searchParams.get("areaId") || searchParams.get("town");
    if (hasUrlArea) {
      setAreaPrefApplied(true);
      return;
    }
    let cancelled = false;
    async function applyAreaPref() {
      try {
        const res = await fetch("/api/me", { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const me = await res.json();
        if (!me.primaryAreaId || cancelled) return;
        setFilters((prev) => ({
          ...prev,
          areaId: me.primaryAreaId,
          town: me.primaryArea?.town || prev.town,
        }));
      } catch {
        // ignore
      } finally {
        if (!cancelled) setAreaPrefApplied(true);
      }
    }
    applyAreaPref();
    return () => {
      cancelled = true;
    };
  }, [session?.user, areaPrefApplied, searchParams]);

  // Keep browser URL in sync with cascade filters (shareable / refresh-safe)
  useEffect(() => {
    const next = queryString ? `/listings?${queryString}` : "/listings";
    const current = `${window.location.pathname}${window.location.search}`;
    if (current !== next) {
      router.replace(next, { scroll: false });
    }
  }, [queryString, router]);

  // Deep link: /listings?view=<id> (preserve other filter params)
  useEffect(() => {
    const viewId = searchParams.get("view")?.trim();
    if (!viewId) return;
    let cancelled = false;
    async function openShared() {
      try {
        const res = await fetch(`/api/listings/${viewId}`, {
          cache: "no-store",
        });
        const json = await res.json();
        if (!res.ok || !json.listing || cancelled) return;
        setViewListing(json.listing);
        const kept = new URLSearchParams(searchParams.toString());
        kept.delete("view");
        const path = kept.toString() ? `/listings?${kept}` : "/listings";
        router.replace(path, { scroll: false });
      } catch {
        // ignore
      }
    }
    openShared();
    return () => {
      cancelled = true;
    };
  }, [searchParams, router]);

  function updateCascade(next: InstitutionFilterValue) {
    setFilters((prev) => ({
      ...next,
      price: prev.price,
    }));
  }

  function clearFilters() {
    setFilters(emptyFilters);
  }

  async function handleContact(listing: FeedListing) {
    setContactingId(listing.id);
    setError("");
    try {
      const res = await fetch(`/api/listings/${listing.id}/view`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Could not start contact");
        return;
      }
      setListings((prev) =>
        prev.map((l) =>
          l.id === listing.id ? { ...l, contacted: true } : l,
        ),
      );
      // One action: contact + open chat (no separate Contact vs Message buttons)
      router.push(
        `/messages?listingId=${listing.id}&userId=${listing.ownerId}`,
      );
    } catch {
      setError("Could not start contact");
    } finally {
      setContactingId(null);
    }
  }

  function openMessage(listing: FeedListing) {
    router.push(
      `/messages?listingId=${listing.id}&userId=${listing.ownerId}`,
    );
  }

  function openChat() {
    if (!revealed) return;
    openMessage(revealed.listing);
  }

  function shareUrl(listing: FeedListing) {
    if (typeof window === "undefined") {
      return `https://icandonate.com/share/${listing.id}`;
    }
    return `${window.location.origin}/share/${listing.id}`;
  }

  async function copyShareLink() {
    if (!shareListing) return;
    try {
      await navigator.clipboard.writeText(shareUrl(shareListing));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="fade-up mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.12em] text-moss">
            School book listings
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-ink sm:text-4xl">
            Find books near you
          </h1>
          <p className="mt-2 max-w-2xl text-ink-muted">
            Browse free or priced school books from people near your school.
            Filter by town and institution, then contact the owner to arrange a
            safe meetup. Your own posts stay on Dashboard.
          </p>
          <Link
            href="/books"
            className="mt-4 inline-flex text-sm font-semibold text-wall underline"
          >
            How to post a listing
          </Link>
        </div>
        <Link href="/books" className="btn-primary shrink-0 px-5 text-sm">
          + New listing
        </Link>
      </div>

      <div className="panel mt-6 fade-up-delay space-y-3">
        <InstitutionCascade
          mode="filter"
          value={filters}
          onChange={updateCascade}
          showAddInstitution={false}
        />

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="label-text">Free / Pricing</span>
            <select
              className="input"
              value={filters.price}
              onChange={(e) =>
                setFilters((f) => ({ ...f, price: e.target.value }))
              }
            >
              <option value="">All</option>
              <option value="free">Free only</option>
              <option value="priced">With price</option>
            </select>
          </label>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={clearFilters}
            className="btn-secondary !min-h-10 px-4 text-sm"
          >
            Clear filters
          </button>
          <p className="self-center text-xs text-ink-muted">
            Town, area, and school update results as you change them.
          </p>
        </div>
      </div>

      {loading && <p className="mt-8 muted">Loading listings…</p>}
      {error && (
        <p className="mt-8 error-text" role="alert">
          {error}
        </p>
      )}

      {!loading && !error && listings.length === 0 && (
        <p className="mt-8 muted">
          No listings match these filters.{" "}
          <Link href="/books" className="font-semibold text-wall underline">
            Post a listing
          </Link>
        </p>
      )}

      <ul className="mt-6 grid gap-3 md:grid-cols-2">
        {listings.map((listing, index) => {
          const isOwn =
            listing.isMine || session?.user?.id === listing.ownerId;
          const price = priceBadge(listing);
          const condition = conditionLabel(listing.condition);
          const delay =
            index % 3 === 0
              ? "fade-up"
              : index % 3 === 1
                ? "fade-up-delay"
                : "fade-up-delay-2";

          return (
            <li key={listing.id} className={`panel ${delay}`}>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={
                    listing.type === "sell" ? "badge-sell" : "badge-buy"
                  }
                >
                  {listing.type === "sell" ? "Sell" : "Buy"}
                </span>
                {price && <span className="badge-soft">{price}</span>}
                {condition && <span className="badge-soft">{condition}</span>}
                {listing.meetupMethod && (
                  <span className="badge-soft">
                    {meetupLabel(listing.meetupMethod)}
                  </span>
                )}
                {isOwn && <span className="badge-live">Yours</span>}
              </div>

              <p className="mt-2 text-lg font-bold tracking-tight text-ink">
                {listing.grade}
                {listing.grade ? " · " : ""}
                {listing.school}
              </p>
              <p className="mt-0.5 text-sm text-ink-muted">
                {listing.city} · by {listing.ownerFirstName} ·{" "}
                {formatRelativeTime(listing.createdAt)}
              </p>

              {listing.booksDetail && (
                <p className="mt-3 line-clamp-4 whitespace-pre-wrap text-sm leading-relaxed text-ink">
                  {listing.booksDetail}
                </p>
              )}
              {listing.notes && (
                <p className="mt-2 line-clamp-2 text-sm text-ink-muted">
                  {listing.notes}
                </p>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setViewListing(listing)}
                  className="btn-secondary !min-h-10 flex-1 px-3 text-sm"
                >
                  View
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCopied(false);
                    setShareListing(listing);
                  }}
                  className="btn-secondary !min-h-10 flex-1 px-3 text-sm"
                >
                  Share
                </button>
              </div>

              {!isOwn ? (
                <button
                  type="button"
                  onClick={() =>
                    listing.contacted
                      ? openMessage(listing)
                      : void handleContact(listing)
                  }
                  disabled={contactingId === listing.id}
                  className="btn-primary mt-2 w-full"
                >
                  {contactingId === listing.id ? "Opening…" : "Message"}
                </button>
              ) : (
                <p className="mt-3 text-xs text-ink-soft">
                  Your listing · manage from Dashboard
                </p>
              )}
            </li>
          );
        })}
      </ul>

      {viewListing && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-surface p-5 shadow-xl">
            <h2 className="text-xl font-bold tracking-tight text-wall">
              Listing details
            </h2>
            <div className="mt-4 space-y-2 text-sm">
              <p>
                <span className="text-ink-soft">Type: </span>
                <span className="font-medium capitalize">{viewListing.type}</span>
              </p>
              <p>
                <span className="text-ink-soft">City: </span>
                <span className="font-medium">{viewListing.city}</span>
              </p>
              <p>
                <span className="text-ink-soft">Place: </span>
                <span className="font-medium">{viewListing.school}</span>
              </p>
              {viewListing.grade ? (
                <p>
                  <span className="text-ink-soft">Class: </span>
                  <span className="font-medium">{viewListing.grade}</span>
                </p>
              ) : null}
              {priceBadge(viewListing) && (
                <p>
                  <span className="text-ink-soft">Price: </span>
                  <span className="font-medium">{priceBadge(viewListing)}</span>
                </p>
              )}
              {conditionLabel(viewListing.condition) && (
                <p>
                  <span className="text-ink-soft">Condition: </span>
                  <span className="font-medium">
                    {conditionLabel(viewListing.condition)}
                  </span>
                </p>
              )}
              <p>
                <span className="text-ink-soft">Meetup: </span>
                <span className="font-medium">
                  {meetupLabel(viewListing.meetupMethod)}
                </span>
              </p>
              <p>
                <span className="text-ink-soft">Posted: </span>
                <span className="font-medium">
                  by {viewListing.ownerFirstName} ·{" "}
                  {formatRelativeTime(viewListing.createdAt)}
                </span>
              </p>
              {viewListing.booksDetail && (
                <div className="mt-3 rounded-xl bg-sand-deep/60 px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">
                    Books
                  </p>
                  <p className="mt-1 whitespace-pre-wrap leading-relaxed text-ink">
                    {viewListing.booksDetail}
                  </p>
                </div>
              )}
              {viewListing.notes && (
                <div className="rounded-xl bg-sand-deep/40 px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">
                    Notes
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-ink-muted">
                    {viewListing.notes}
                  </p>
                </div>
              )}
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setViewListing(null)}
                className="btn-secondary flex-1"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setCopied(false);
                  setShareListing(viewListing);
                }}
                className="btn-secondary flex-1"
              >
                Share
              </button>
            </div>
          </div>
        </div>
      )}

      {shareListing && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-border bg-surface p-5 shadow-xl">
            <h2 className="text-xl font-bold tracking-tight text-wall">
              Share listing
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Copy this link. Recipients need an account - after signup/login
              they open this listing directly.
            </p>
            <div className="mt-4 break-all rounded-xl bg-sand-deep/60 px-4 py-3 text-sm font-medium text-ink">
              {shareUrl(shareListing)}
            </div>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setShareListing(null)}
                className="btn-secondary flex-1"
              >
                Close
              </button>
              <button
                type="button"
                onClick={copyShareLink}
                className="btn-primary flex-1"
              >
                {copied ? "Copied!" : "Copy link"}
              </button>
            </div>
          </div>
        </div>
      )}

      {revealed && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-border bg-surface p-5 shadow-xl">
            <h2 className="text-xl font-bold tracking-tight text-wall">
              Contact details
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              {!revealed.owner.email && !revealed.owner.phone
                ? "Owner prefers messaging only · "
                : "Details shared per owner settings · "}
              {revealed.listing.school}
            </p>
            <div className="mt-4 space-y-2 rounded-xl bg-sand-deep/60 px-4 py-3 text-sm">
              <p>
                <span className="text-ink-soft">Name: </span>
                <span className="font-medium">{revealed.owner.name}</span>
              </p>
              {revealed.owner.email ? (
                <p>
                  <span className="text-ink-soft">Email: </span>
                  <a
                    href={`mailto:${revealed.owner.email}`}
                    className="font-medium text-wall underline"
                  >
                    {revealed.owner.email}
                  </a>
                </p>
              ) : null}
              {revealed.owner.phone ? (
                <p>
                  <span className="text-ink-soft">Phone: </span>
                  <a
                    href={`tel:${revealed.owner.phone}`}
                    className="font-medium text-wall underline"
                  >
                    {revealed.owner.phone}
                  </a>
                </p>
              ) : null}
              {!revealed.owner.email && !revealed.owner.phone && (
                <p className="text-ink-muted">
                  Continue with Message to coordinate hand-over.
                </p>
              )}
            </div>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setRevealed(null)}
                className="btn-secondary flex-1"
              >
                Close
              </button>
              <button
                type="button"
                onClick={openChat}
                className="btn-primary flex-1"
              >
                Message
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default function ListingsPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-5xl px-4 py-8 muted">Loading…</main>
      }
    >
      <ListingsPageInner />
    </Suspense>
  );
}
