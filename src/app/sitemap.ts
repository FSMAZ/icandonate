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
    "/support-us",
    "/feedback",
    "/request-school",
  ].map((path) => ({
    url: `${siteUrl}${path || "/"}`,
    lastModified: new Date(),
    changeFrequency: path === "" ? "daily" : "weekly",
    priority: path === "" ? 1 : 0.6,
  }));

  const listings = await prisma.listing.findMany({
    where: {
      status: "active",
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    },
    select: { id: true, createdAt: true },
    orderBy: { createdAt: "desc" },
    take: 500,
  });

  const shareRoutes: MetadataRoute.Sitemap = listings.map((l) => ({
    url: `${siteUrl}/share/${l.id}`,
    lastModified: l.createdAt,
    changeFrequency: "daily" as const,
    priority: 0.8,
  }));

  return [...staticRoutes, ...shareRoutes];
}
