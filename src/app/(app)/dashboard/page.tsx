import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { DashboardClient } from "@/components/DashboardClient";
import { authOptions } from "@/lib/auth";
import { getDashboardData } from "@/lib/dashboard-data";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    redirect("/login");
  }

  const data = await getDashboardData(session.user.id);

  return (
    <DashboardClient
      needsPhone={Boolean(session.user.needsPhone)}
      firstName={session.user.name?.split(" ")[0] ?? "there"}
      initial={{
        listings: data.listings.map((l) => ({
          id: l.id,
          type: l.type,
          priceType: l.priceType,
          school: l.school,
          grade: l.grade,
          booksDetail: l.booksDetail,
          condition: l.condition,
          status: l.status,
          views: l.views,
          contacts: l.contacts,
        })),
        people: [],
        revealContact: data.revealContact,
      }}
    />
  );
}
