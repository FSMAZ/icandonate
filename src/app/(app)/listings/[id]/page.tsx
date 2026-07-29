import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { OTHER_HOME_LABEL } from "@/lib/config";
import { prisma } from "@/lib/prisma";
import {
  ListingDetailView,
  type ListingDetailData,
} from "@/components/listing/ListingDetailView";

export const dynamic = "force-dynamic";

type Props = { params: { id: string } };

async function loadListing(
  id: string,
  viewerId: string,
): Promise<ListingDetailData | null> {
  const listing = await prisma.listing.findFirst({
    where: {
      id,
      status: "active",
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    },
    select: {
      id: true,
      type: true,
      priceType: true,
      priceAmount: true,
      school: true,
      schoolId: true,
      grade: true,
      booksDetail: true,
      condition: true,
      notes: true,
      meetupMethod: true,
      city: true,
      createdAt: true,
      userId: true,
      schoolRef: {
        select: {
          type: true,
          area: { select: { name: true } },
        },
      },
      user: { select: { id: true, name: true } },
      views: {
        where: { viewerUserId: viewerId },
        take: 1,
        select: { id: true },
      },
    },
  });

  if (!listing) return null;

  return {
    id: listing.id,
    type: listing.type,
    priceType: listing.priceType,
    priceAmount: listing.priceAmount,
    school: listing.school,
    schoolId: listing.schoolId,
    institutionType:
      listing.schoolRef?.type ??
      (listing.school === OTHER_HOME_LABEL ? "OTHER" : null),
    areaName: listing.schoolRef?.area.name ?? null,
    grade: listing.grade,
    booksDetail: listing.booksDetail,
    condition: listing.condition,
    notes: listing.notes,
    meetupMethod: listing.meetupMethod,
    city: listing.city,
    createdAt: listing.createdAt.toISOString(),
    ownerFirstName: listing.user.name.split(" ")[0] ?? "Member",
    ownerId: listing.user.id,
    isMine: viewerId === listing.userId,
    contacted: listing.views.length > 0,
  };
}

export default async function ListingDetailPage({ params }: Props) {
  const session = await getServerSession(authOptions);
  // (app) layout already requires auth; keep a safe guard for direct imports.
  if (!session?.user?.id) {
    redirect(`/login?next=${encodeURIComponent(`/listings/${params.id}`)}`);
  }

  const listing = await loadListing(params.id, session.user.id);
  if (!listing) notFound();

  return <ListingDetailView listing={listing} />;
}
