import { ShareChannel } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const APP_URL =
  process.env.NEXTAUTH_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  "https://icandonate.com";

export function buildCampaignShareUrl(slug: string) {
  return `${APP_URL.replace(/\/$/, "")}/assist/c/${slug}`;
}

export function buildShareLinks(slug: string, title: string) {
  const url = buildCampaignShareUrl(slug);
  const encoded = encodeURIComponent(url);
  const text = encodeURIComponent(title);
  return {
    url,
    whatsapp: `https://wa.me/?text=${text}%20${encoded}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encoded}`,
    twitter: `https://twitter.com/intent/tweet?url=${encoded}&text=${text}`,
    email: `mailto:?subject=${text}&body=${encoded}`,
  };
}

export async function recordCampaignShare(input: {
  campaignId: string;
  channel?: ShareChannel | string;
  sharedById?: string | null;
  url?: string;
}) {
  const channel = resolveChannel(input.channel);
  return prisma.campaignShare.create({
    data: {
      campaignId: input.campaignId,
      channel,
      sharedById: input.sharedById || null,
      url: input.url || "",
    },
  });
}

export async function getShareStats(campaignId: string) {
  const rows = await prisma.campaignShare.groupBy({
    by: ["channel"],
    where: { campaignId },
    _count: true,
  });
  return {
    total: rows.reduce((n, r) => n + r._count, 0),
    byChannel: Object.fromEntries(rows.map((r) => [r.channel, r._count])),
  };
}

function resolveChannel(raw?: ShareChannel | string): ShareChannel {
  if (!raw) return ShareChannel.LINK;
  const upper = String(raw).toUpperCase();
  if ((Object.values(ShareChannel) as string[]).includes(upper)) {
    return upper as ShareChannel;
  }
  return ShareChannel.OTHER;
}
