import type { Metadata } from "next";
import type { CampaignType } from "@prisma/client";
import { getSiteUrl } from "@/lib/config";
import { getPlugin } from "@/modules/shared/registry";

export function campaignTypeLabel(type: CampaignType | string) {
  return getPlugin(String(type))?.label ?? String(type);
}

export function buildCampaignMetadata(input: {
  slug: string;
  title: string;
  summary: string;
  story?: string;
  type: CampaignType | string;
  goalAmount: number;
  raisedAmount: number;
  status: string;
  heroImageUrl?: string | null;
}): Metadata {
  const siteUrl = getSiteUrl();
  const url = `${siteUrl}/assist/c/${input.slug}`;
  const description = (
    input.summary ||
    input.story ||
    `Support this verified ${campaignTypeLabel(input.type).toLowerCase()} campaign on icandonate.`
  )
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);

  const title = input.title.slice(0, 70);
  // Prefer generated OG card for consistent social previews; hero image as secondary
  const ogCard = `/assist/c/${input.slug}/opengraph-image`;
  const images = [
    {
      url: ogCard,
      width: 1200,
      height: 630,
      alt: title,
    },
    ...(input.heroImageUrl
      ? [{ url: input.heroImageUrl, width: 1200, height: 630, alt: title }]
      : []),
  ];

  return {
    title,
    description,
    keywords: [
      "icandonate",
      "donate Pakistan",
      "verified campaign",
      campaignTypeLabel(input.type),
      "Karachi charity",
      "zakat",
      "sadaqah",
    ],
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      siteName: "icandonate",
      title,
      description,
      locale: "en_PK",
      images,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogCard],
    },
    robots: { index: true, follow: true },
  };
}

export function buildCampaignJsonLd(input: {
  slug: string;
  title: string;
  summary: string;
  story?: string;
  type: CampaignType | string;
  goalAmount: number;
  raisedAmount: number;
  currency?: string;
  status: string;
  publishedAt?: Date | string | null;
  beneficiaryName?: string | null;
  imageUrls?: string[];
}) {
  const siteUrl = getSiteUrl();
  const url = `${siteUrl}/assist/c/${input.slug}`;
  const description = (input.summary || input.story || input.title)
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 300);

  return {
    "@context": "https://schema.org",
    "@type": "DonateAction",
    name: input.title,
    description,
    url,
    agent: {
      "@type": "Organization",
      name: "icandonate",
      url: siteUrl,
    },
    recipient: {
      "@type": "Person",
      name: input.beneficiaryName || "Verified beneficiary",
    },
    object: {
      "@type": "CreativeWork",
      name: input.title,
      description,
      url,
      datePublished: input.publishedAt
        ? new Date(input.publishedAt).toISOString()
        : undefined,
      image: input.imageUrls?.length ? input.imageUrls : undefined,
      about: campaignTypeLabel(input.type),
    },
    potentialAction: {
      "@type": "DonateAction",
      target: `${url}#donate`,
      priceSpecification: {
        "@type": "PriceSpecification",
        price: input.goalAmount,
        priceCurrency: input.currency || "PKR",
      },
    },
  };
}

export function buildFaqJsonLd(
  faqs: { question: string; answer: string }[],
  pageUrl: string,
) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    url: pageUrl,
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: f.answer,
      },
    })),
  };
}
