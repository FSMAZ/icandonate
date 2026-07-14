import { redirect } from "next/navigation";

/** Hub is now part of Dashboard — keep URL for old bookmarks. */
export default function HomeRedirectPage() {
  redirect("/dashboard");
}
