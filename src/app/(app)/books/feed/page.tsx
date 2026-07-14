"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";

type FeedListing = {
  id: string;
  type: string;
  priceType: string | null;
  school: string;
  grade: string;
  booksDetail: string;
  condition: string | null;
  notes: string;
  city: string;
  createdAt: string;
  ownerFirstName: string;
  ownerId: string;
};

function priceLabel(listing: FeedListing) {
  if (listing.type === "sell") {
    if (listing.priceType === "free") return "Free";
    if (listing.priceType === "half_price") return "Half price";
    return null;
  }
  if (listing.priceType === "free") return "Wants free";
  if (listing.priceType === "half_price") return "Okay with half";
  if (listing.priceType === "either") return "Free or half";
  return null;
}

function conditionLabel(value: string | null) {
  if (value === "like_new") return "Like new";
  if (value === "good") return "Good";
  if (value === "fair") return "Fair / used";
  return null;
}

export default function BooksFeedPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const [listings, setListings] = useState<FeedListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [contactingId, setContactingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/listings");
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to load listings");
        return;
      }
      setListings(json.listings ?? []);
    } catch {
      setError("Failed to load listings");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleContact(listing: FeedListing) {
    setContactingId(listing.id);
    try {
      const res = await fetch(`/api/listings/${listing.id}/view`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Could not start contact");
        return;
      }

      const ownerId = json.ownerId ?? listing.ownerId;
      router.push(`/messages?listingId=${listing.id}&userId=${ownerId}`);
    } catch {
      setError("Could not start contact");
    } finally {
      setContactingId(null);
    }
  }

  return (
    <main className="page">
      <div className="flex items-start justify-between gap-3 fade-up">
        <div>
          <Link href="/books" className="link-quiet">
            ← New listing
          </Link>
          <div className="mt-4 mb-3 h-1.5 w-14 rounded-full bg-gradient-to-r from-wall via-brown to-moss" />
          <h1 className="font-display text-3xl font-semibold text-wall">
            Book feed
          </h1>
          <p className="brand-sub">Active listings with full book details</p>
        </div>
        <Link href="/dashboard" className="btn-secondary shrink-0 text-sm">
          Dashboard
        </Link>
      </div>

      {loading && <p className="mt-8 muted">Loading listings…</p>}
      {error && (
        <p className="mt-8 error-text" role="alert">
          {error}
        </p>
      )}

      {!loading && !error && listings.length === 0 && (
        <p className="mt-8 muted">
          No listings yet.{" "}
          <Link href="/books" className="font-semibold text-wall underline">
            Create the first one
          </Link>
          .
        </p>
      )}

      <ul className="mt-6 flex flex-col gap-3">
        {listings.map((listing, index) => {
          const isOwn = session?.user?.id === listing.ownerId;
          const price = priceLabel(listing);
          const condition = conditionLabel(listing.condition);

          const delay =
            index === 0
              ? "fade-up"
              : index === 1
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
              </div>

              <p className="mt-2 font-display text-lg font-semibold text-ink">
                {listing.grade}
                {listing.grade ? " · " : ""}
                {listing.school}
              </p>
              <p className="mt-0.5 text-sm text-ink-muted">
                by {listing.ownerFirstName}
              </p>

              {listing.booksDetail && (
                <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-ink">
                  {listing.booksDetail}
                </p>
              )}
              {listing.notes && (
                <p className="mt-2 text-sm text-ink-muted">{listing.notes}</p>
              )}

              {!isOwn && (
                <button
                  type="button"
                  onClick={() => handleContact(listing)}
                  disabled={contactingId === listing.id}
                  className="btn-primary mt-4 w-full"
                >
                  {contactingId === listing.id ? "Opening…" : "Contact"}
                </button>
              )}
              {isOwn && (
                <p className="mt-3 text-xs text-ink-soft">Your listing</p>
              )}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
