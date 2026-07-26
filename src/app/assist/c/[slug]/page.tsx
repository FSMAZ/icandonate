import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CampaignView } from "@/components/campaign/CampaignView";
import { getCampaignBySlug } from "@/modules/campaign/campaign-service";
import {
  buildCampaignJsonLd,
  buildCampaignMetadata,
  buildFaqJsonLd,
} from "@/modules/campaign/campaign-seo";
import { getSiteUrl } from "@/lib/config";

export const dynamic = "force-dynamic";

type Props = { params: { slug: string } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const campaign = await getCampaignBySlug(params.slug);
  if (!campaign) {
    return {
      title: "Campaign not found",
      description: "This campaign is unavailable on icandonate.",
      robots: { index: false, follow: false },
    };
  }

  const heroImage =
    campaign.gallery.find((m) => m.kind === "IMAGE")?.url || null;

  return buildCampaignMetadata({
    slug: campaign.slug,
    title: campaign.title,
    summary: campaign.summary,
    story: campaign.story,
    type: campaign.type,
    goalAmount: campaign.goalAmount,
    raisedAmount: campaign.raisedAmount,
    status: campaign.status,
    heroImageUrl: heroImage,
  });
}

export default async function PublicCampaignPage({ params }: Props) {
  const campaign = await getCampaignBySlug(params.slug);
  if (!campaign) notFound();

  const siteUrl = getSiteUrl();
  const pageUrl = `${siteUrl}/assist/c/${campaign.slug}`;
  const imageUrls = campaign.gallery
    .filter((m) => m.kind === "IMAGE")
    .map((m) => m.url);

  const donateLd = buildCampaignJsonLd({
    slug: campaign.slug,
    title: campaign.title,
    summary: campaign.summary,
    story: campaign.story,
    type: campaign.type,
    goalAmount: campaign.goalAmount,
    raisedAmount: campaign.raisedAmount,
    currency: campaign.currency,
    status: campaign.status,
    publishedAt: campaign.publishedAt,
    beneficiaryName: campaign.beneficiary?.fullName,
    imageUrls,
  });

  const faqLd = buildFaqJsonLd(campaign.faq, pageUrl);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(donateLd),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqLd),
        }}
      />
      <CampaignView campaign={campaign} />
    </>
  );
}
