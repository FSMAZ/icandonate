import { prisma } from "@/lib/prisma";
import { OTHER_HOME_LABEL } from "@/lib/config";

export async function getPublicListing(id: string) {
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
      grade: true,
      booksDetail: true,
      condition: true,
      notes: true,
      meetupMethod: true,
      city: true,
      createdAt: true,
      schoolRef: {
        select: {
          type: true,
          area: { select: { name: true } },
        },
      },
      user: { select: { name: true } },
    },
  });

  if (!listing) return null;

  const priceLabel =
    listing.priceType === "free"
      ? "Free"
      : listing.priceAmount
        ? `Rs ${listing.priceAmount}`
        : listing.priceType === "priced"
          ? "Priced"
          : listing.priceType === "either"
            ? "Free or priced"
            : null;

  const titleParts = [
    listing.type === "sell" ? "Books for sale" : "Books wanted",
    listing.grade || null,
    listing.school || OTHER_HOME_LABEL,
  ].filter(Boolean);

  const description = [
    priceLabel,
    listing.city,
    listing.booksDetail?.slice(0, 160),
  ]
    .filter(Boolean)
    .join(" · ");

  return {
    ...listing,
    ownerFirstName: listing.user.name.split(" ")[0] ?? "Member",
    priceLabel,
    shareTitle: titleParts.join(" · "),
    shareDescription:
      description ||
      "Used books on icandonate — verified local sharing in Karachi.",
  };
}
