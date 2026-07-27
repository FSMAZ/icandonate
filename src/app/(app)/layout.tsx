import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { AppNav } from "@/components/AppNav";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { authOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect("/login");
  }

  return (
    <div className="flex min-h-screen flex-col text-ink">
      <AppNav />
      <div id="main-content" className="flex-1">
        {children}
      </div>
      <LandingFooter />
    </div>
  );
}
