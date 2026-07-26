import { ShareChannel } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  buildShareLinks,
  getShareStats,
  recordCampaignShare,
} from "@/modules/donation-engine";

export const dynamic = "force-dynamic";

const schema = z.object({
  channel: z.nativeEnum(ShareChannel).optional(),
});

export async function GET(
  _request: Request,
  { params }: { params: { slug: string } },
) {
  try {
    const campaign = await prisma.campaign.findUnique({
      where: { slug: params.slug },
      select: { id: true, title: true, slug: true },
    });
    if (!campaign) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    const links = buildShareLinks(campaign.slug, campaign.title);
    const stats = await getShareStats(campaign.id);
    return NextResponse.json({ links, stats });
  } catch (e) {
    console.error("Share GET:", e);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: { slug: string } },
) {
  try {
    const session = await getServerSession(authOptions);
    const campaign = await prisma.campaign.findUnique({
      where: { slug: params.slug },
      select: { id: true, title: true, slug: true },
    });
    if (!campaign) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    const body = await request.json().catch(() => ({}));
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }
    const links = buildShareLinks(campaign.slug, campaign.title);
    const share = await recordCampaignShare({
      campaignId: campaign.id,
      channel: parsed.data.channel || ShareChannel.LINK,
      sharedById: session?.user?.id,
      url: links.url,
    });
    return NextResponse.json({ share, links }, { status: 201 });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Something went wrong";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
