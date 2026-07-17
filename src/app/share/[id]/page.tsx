import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * Public share entry: logged-in users go to listings with View open;
 * guests are sent to signup (then login) and return here.
 */
export default async function ShareListingPage({
  params,
}: {
  params: { id: string };
}) {
  const session = await getServerSession(authOptions);
  const id = params.id;

  if (!session?.user) {
    redirect(`/signup?next=${encodeURIComponent(`/share/${id}`)}`);
  }

  redirect(`/listings?view=${encodeURIComponent(id)}`);
}
