import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/config";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();

  const staticRoutes: MetadataRoute.Sitemap = [
    "",
    "/login",
    "/signup",
    "/future-plans",
    "/volunteer",
    "/verification",
    "/feedback",
    "/request-school",
  ].map((path) => ({
    url: `${siteUrl}${path || "/"}`,
    lastModified: new Date(),
    changeFrequency: path === "" ? "daily" : "weekly",
    priority: path === "" ? 1 : 0.6,
  }));

  const [listings, campaigns] = await Promise.all([
    prisma.listing.findMany({
      where: {
        status: "active",
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
      select: { id: true, createdAt: true },
      orderBy: { createdAt: "desc" },
      take: 500,
    }),
    prisma.campaign.findMany({
      where: {
        status: { in: ["PUBLISHED", "FUNDED", "COMPLETED"] },
      },
      select: { slug: true, updatedAt: true, publishedAt: true },
      orderBy: { publishedAt: "desc" },
      take: 500,
    }),
  ]);

  const shareRoutes: MetadataRoute.Sitemap = listings.map((l) => ({
    url: `${siteUrl}/share/${l.id}`,
    lastModified: l.createdAt,
    changeFrequency: "daily" as const,
    priority: 0.8,
  }));

  const campaignRoutes: MetadataRoute.Sitemap = campaigns.map((c) => ({
    url: `${siteUrl}/assist/c/${c.slug}`,
    lastModified: c.updatedAt || c.publishedAt || new Date(),
    changeFrequency: "daily" as const,
    priority: 0.9,
  }));

  const assistHub: MetadataRoute.Sitemap = [
    "/assist",
    "/assist/fee",
    "/assist/medical",
  ].map((path) => ({
    url: `${siteUrl}${path}`,
    lastModified: new Date(),
    changeFrequency: "daily" as const,
    priority: 0.75,
  }));

  return [...staticRoutes, ...assistHub, ...campaignRoutes, ...shareRoutes];
}
