import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { AdminNav } from "@/components/admin/AdminNav";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminSignOutButton } from "@/components/admin/AdminSignOutButton";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    redirect("/ops/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { isAdmin: true, name: true, email: true },
  });

  if (!user?.isAdmin) {
    redirect("/ops/login?error=forbidden");
  }

  return (
    <div className="min-h-screen bg-sand text-ink">
      <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-moss">
              Operations console
            </p>
            <p className="text-sm font-semibold text-wall">
              {user.name || user.email}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/admin"
              className="hidden text-sm font-semibold text-wall sm:inline"
            >
              Dashboard
            </Link>
            <AdminSignOutButton />
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl gap-0 px-0 sm:px-4 lg:gap-6 lg:px-6">
        <aside className="sticky top-[4.25rem] hidden h-[calc(100vh-4.25rem)] w-56 shrink-0 overflow-y-auto border-r border-border bg-surface/80 py-6 pr-3 lg:block">
          <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-wide text-moss">
            Admin
          </p>
          <AdminNav />
        </aside>
        <div className="min-w-0 flex-1 px-4 py-6 sm:px-2 lg:px-0">
          <div className="mb-4 overflow-x-auto pb-1 lg:hidden">
            <AdminNav compact />
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
