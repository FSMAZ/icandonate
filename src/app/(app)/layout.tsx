import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { AppChrome } from "@/components/AppChrome";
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

  return <AppChrome>{children}</AppChrome>;
}
