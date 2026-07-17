import { ImageResponse } from "next/og";
import { getPublicListing } from "@/lib/public-listing";

export const runtime = "nodejs";
export const alt = "icandonate listing";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: { id: string };
}) {
  const listing = await getPublicListing(params.id);

  const title = listing?.shareTitle ?? "icandonate listing";
  const detail = listing
    ? [listing.priceLabel, listing.city, listing.grade]
        .filter(Boolean)
        .join(" · ")
    : "Give books a second life";
  const snippet = listing?.booksDetail
    ? listing.booksDetail.replace(/\s+/g, " ").slice(0, 120)
    : "Verified local used-book sharing in Karachi.";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 56,
          background: "linear-gradient(145deg, #F3EBE0 0%, #FFF9F1 45%, #E8DCC8 100%)",
          color: "#2A1F14",
          fontFamily: "Georgia, serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div
            style={{
              display: "flex",
              fontSize: 28,
              fontWeight: 700,
              color: "#654321",
              letterSpacing: "-0.02em",
            }}
          >
            icandonate
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 52,
              fontWeight: 700,
              lineHeight: 1.15,
              letterSpacing: "-0.03em",
              color: "#654321",
              maxWidth: 980,
            }}
          >
            {title}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 28,
              color: "#6B492B",
              marginTop: 8,
            }}
          >
            {detail}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              display: "flex",
              fontSize: 26,
              lineHeight: 1.35,
              color: "#3D2E22",
              maxWidth: 980,
            }}
          >
            {snippet}
            {listing?.booksDetail && listing.booksDetail.length > 120 ? "…" : ""}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 22,
              color: "#6E5E2C",
              fontWeight: 600,
            }}
          >
            Sharing is Caring · Karachi
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
