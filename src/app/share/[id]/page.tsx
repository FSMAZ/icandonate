import type { Metadata } from "next";
import Link from "next/link";
import { ShareContinue } from "@/components/ShareContinue";
import { getSiteUrl } from "@/lib/config";
import { getPublicListing } from "@/lib/public-listing";

export const dynamic = "force-dynamic";

type Props = { params: { id: string } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const listing = await getPublicListing(params.id);
  const siteUrl = getSiteUrl();
  const url = `${siteUrl}/share/${params.id}`;

  if (!listing) {
    return {
      title: "Listing not found",
      description: "This listing is unavailable on icandonate.",
      robots: { index: false, follow: false },
    };
  }

  return {
    title: listing.shareTitle,
    description: listing.shareDescription,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      siteName: "icandonate",
      title: listing.shareTitle,
      description: listing.shareDescription,
      locale: "en_PK",
      images: [
        {
          url: `/share/${params.id}/opengraph-image`,
          width: 1200,
          height: 630,
          alt: listing.shareTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: listing.shareTitle,
      description: listing.shareDescription,
      images: [`/share/${params.id}/opengraph-image`],
    },
    robots: { index: true, follow: true },
  };
}

export default async function ShareListingPage({ params }: Props) {
  const listing = await getPublicListing(params.id);

  if (!listing) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-4 py-12">
        <h1 className="text-display-sm font-semibold text-wall">
          Listing unavailable
        </h1>
        <p className="mt-2 text-ink-muted">
          This post may have expired or been removed.
        </p>
        <Link href="/" className="btn-primary mt-6 inline-flex w-fit">
          Go to icandonate
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-4 py-12">
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-moss">
        icandonate · shared listing
      </p>
      <h1 className="mt-3 text-display-sm font-semibold tracking-tight text-wall">
        {listing.shareTitle}
      </h1>
      <p className="mt-2 text-sm text-ink-muted">
        {listing.city}
        {listing.priceLabel ? ` · ${listing.priceLabel}` : ""} · by{" "}
        {listing.ownerFirstName}
      </p>
      {listing.booksDetail ? (
        <div className="panel mt-5">
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink">
            {listing.booksDetail.slice(0, 400)}
            {listing.booksDetail.length > 400 ? "…" : ""}
          </p>
        </div>
      ) : null}
      <ShareContinue listingId={listing.id} />
      <p className="mt-4 text-xs text-ink-soft">
        Create a free account to open the full listing, contact, and chat.
      </p>
    </main>
  );
}
