import { redirect } from "next/navigation";

/** Hub is now part of Dashboard. Keep URL for old bookmarks. */
export default function HomeRedirectPage() {
  redirect("/dashboard");
}
