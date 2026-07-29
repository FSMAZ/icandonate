import { ImageResponse } from "next/og";
import { getCampaignBySlug } from "@/modules/campaign/campaign-service";
import { campaignTypeLabel } from "@/modules/campaign/campaign-seo";

export const runtime = "nodejs";
export const alt = "icandonate campaign";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: { slug: string };
}) {
  const campaign = await getCampaignBySlug(params.slug);
  const title = campaign?.title ?? "Verified campaign";
  const type = campaign
    ? campaignTypeLabel(campaign.type)
    : "Assistance";
  const raised = campaign
    ? campaign.allowPartialDonations === false ||
      campaign.type === "EDUCATION_FEES"
      ? `One-shot · Rs ${campaign.goalAmount.toLocaleString()} needed`
      : `Rs ${campaign.raisedAmount.toLocaleString()} of Rs ${campaign.goalAmount.toLocaleString()}`
    : "Support a verified request";
  const snippet = (campaign?.summary || "Verified assistance on icandonate.")
    .replace(/\s+/g, " ")
    .slice(0, 140);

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
          background:
            "linear-gradient(145deg, #2A1C12 0%, #654321 45%, #6E5E2C 100%)",
          color: "#F3EBE0",
          fontFamily: "Georgia, serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div
            style={{
              display: "flex",
              fontSize: 26,
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "#F3EBE0",
              opacity: 0.85,
            }}
          >
            icandonate · {type}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 54,
              fontWeight: 700,
              lineHeight: 1.12,
              letterSpacing: "-0.03em",
              maxWidth: 1000,
            }}
          >
            {title}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 28,
              opacity: 0.9,
              marginTop: 6,
            }}
          >
            {raised}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div
            style={{
              display: "flex",
              fontSize: 24,
              lineHeight: 1.35,
              maxWidth: 980,
              opacity: 0.88,
            }}
          >
            {snippet}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 22,
              fontWeight: 700,
              color: "#F3EBE0",
            }}
          >
            Verified · Donate safely
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
