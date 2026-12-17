"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSession } from "next-auth/react";
import { MEETUP_METHODS } from "@/lib/config";
import { formatRelativeTime } from "@/lib/messages";

export type ListingDetailData = {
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

function priceLabel(listing: ListingDetailData) {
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

function meetupLabel(listing: ListingDetailData) {
  if (
    listing.meetupMethod === "school" &&
    listing.school &&
    listing.institutionType !== "OTHER"
  ) {
    return `Meet at ${listing.school}`;
  }
  return (
    MEETUP_METHODS.find((m) => m.value === listing.meetupMethod)?.label ??
    listing.meetupMethod
  );
}

export function ListingDetailView({ listing }: { listing: ListingDetailData }) {
  const router = useRouter();
  const { data: session } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [contacted, setContacted] = useState(Boolean(listing.contacted));

  const isOwn =
    listing.isMine || session?.user?.id === listing.ownerId;
  const price = priceLabel(listing);
  const condition = conditionLabel(listing.condition);
  const title = [
    listing.type === "sell" ? "Books for sale" : "Books wanted",
    listing.grade || null,
  ]
    .filter(Boolean)
    .join(" · ");

  const shareHref =
    typeof window !== "undefined"
      ? `${window.location.origin}/share/${listing.id}`
      : `https://icandonate.com/share/${listing.id}`;

  async function handleMessage() {
    if (isOwn) return;
    setBusy(true);
    setError("");
    try {
      if (!contacted) {
        const res = await fetch(`/api/listings/${listing.id}/view`, {
          method: "POST",
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(json.error ?? "Could not start contact");
          return;
        }
        setContacted(true);
      }
      router.push(
        `/messages?listingId=${listing.id}&userId=${listing.ownerId}`,
      );
    } catch {
      setError("Could not start contact");
    } finally {
      setBusy(false);
    }
  }

  async function copyShare() {
    try {
      await navigator.clipboard.writeText(shareHref);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-sand text-ink">
      <section className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0 bg-gradient-to-br from-wall via-[#5c3d28] to-moss" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(243,235,224,0.18),transparent_55%)]" />
        <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/90">
            Book listing · {listing.type === "sell" ? "Sell" : "Buy"}
          </p>
          <h1 className="mt-3 max-w-3xl font-display text-3xl font-semibold leading-tight tracking-tight text-white sm:text-5xl">
            {title}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/90 sm:text-lg">
            {listing.school}
            {listing.areaName ? ` · ${listing.areaName}` : ""} · {listing.city}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {price ? (
              <span className="inline-flex items-center rounded-lg bg-sand px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-wall">
                {price}
              </span>
            ) : null}
            {condition ? (
              <span className="inline-flex items-center rounded-lg border border-white/35 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-white">
                {condition}
              </span>
            ) : null}
            {!isOwn ? (
              <a href="#contact" className="btn-secondary !bg-sand !text-wall">
                Message owner
              </a>
            ) : null}
          </div>
        </div>
      </section>

      <main
        id="main-content"
        className="mx-auto grid w-full max-w-6xl flex-1 gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(280px,0.9fr)] lg:gap-12 lg:py-14"
      >
        <div className="space-y-12">
          <section id="books" className="motion-fade-up">
            <h2 className="font-display text-2xl font-semibold sm:text-3xl">
              Books
            </h2>
            {listing.booksDetail ? (
              <p className="mt-4 whitespace-pre-wrap text-base leading-relaxed text-ink-muted">
                {listing.booksDetail}
              </p>
            ) : (
              <p className="mt-4 text-sm text-ink-muted">
                No book details were added for this listing.
              </p>
            )}
          </section>

          {listing.notes ? (
            <section id="notes">
              <h2 className="font-display text-2xl font-semibold sm:text-3xl">
                Notes
              </h2>
              <p className="mt-4 whitespace-pre-wrap text-base leading-relaxed text-ink-muted">
                {listing.notes}
              </p>
            </section>
          ) : null}

          <section id="meetup">
            <h2 className="font-display text-2xl font-semibold sm:text-3xl">
              Meetup
            </h2>
            <div className="mt-4 rounded-2xl border border-moss/25 bg-moss/5 p-5">
              <p className="font-display text-lg font-semibold text-moss">
                {meetupLabel(listing)}
              </p>
              <p className="mt-1 text-sm text-ink-muted">
                Prefer school or public meetup points. Confirm area before sharing
                an exact address.
              </p>
            </div>
          </section>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
            <h2 className="font-display text-xl font-semibold">Details</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-xs uppercase tracking-wide text-ink-soft">
                  Place
                </dt>
                <dd className="font-semibold">{listing.school}</dd>
              </div>
              {listing.grade ? (
                <div>
                  <dt className="text-xs uppercase tracking-wide text-ink-soft">
                    Class
                  </dt>
                  <dd className="font-semibold">{listing.grade}</dd>
                </div>
              ) : null}
              <div>
                <dt className="text-xs uppercase tracking-wide text-ink-soft">
                  City
                </dt>
                <dd className="font-semibold">{listing.city}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-ink-soft">
                  Posted
                </dt>
                <dd className="font-semibold">
                  by {listing.ownerFirstName} ·{" "}
                  {formatRelativeTime(listing.createdAt)}
                </dd>
              </div>
              {price ? (
                <div>
                  <dt className="text-xs uppercase tracking-wide text-ink-soft">
                    Price
                  </dt>
                  <dd className="font-semibold">{price}</dd>
                </div>
              ) : null}
            </dl>
          </section>

          <section
            id="share"
            className="rounded-2xl border border-border bg-surface p-5 shadow-sm"
          >
            <h2 className="font-display text-xl font-semibold">Share</h2>
            <p className="mt-1 text-sm text-ink-muted">
              Recipients need an account - after login they open this listing.
            </p>
            <p className="mt-3 break-all rounded-xl bg-sand-deep/60 px-3 py-2 text-xs font-medium text-ink">
              {shareHref}
            </p>
            <button
              type="button"
              onClick={() => void copyShare()}
              className="btn-secondary mt-3 w-full justify-center text-sm"
            >
              {copied ? "Copied!" : "Copy link"}
            </button>
          </section>

          <section
            id="contact"
            className="rounded-2xl border border-border bg-surface p-5 shadow-sm"
          >
            <h2 className="font-display text-xl font-semibold">Contact</h2>
            {error ? (
              <p className="mt-2 text-sm text-danger" role="alert">
                {error}
              </p>
            ) : null}
            {isOwn ? (
              <p className="mt-2 text-sm text-ink-muted">
                This is your listing. Manage it from{" "}
                <Link href="/dashboard" className="font-semibold text-wall underline">
                  Dashboard
                </Link>
                .
              </p>
            ) : (
              <>
                <p className="mt-2 text-sm text-ink-muted">
                  Message {listing.ownerFirstName} to arrange a safe meetup.
                </p>
                <button
                  type="button"
                  onClick={() => void handleMessage()}
                  disabled={busy}
                  className="btn-primary mt-4 w-full justify-center"
                >
                  {busy ? "Opening…" : contacted ? "Open messages" : "Message owner"}
                </button>
              </>
            )}
            <Link
              href="/listings"
              className="mt-3 inline-flex w-full justify-center text-sm font-semibold text-wall underline"
            >
              Back to listings
            </Link>
          </section>
        </aside>
      </main>
    </div>
  );
}
