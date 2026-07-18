import { redirect } from "next/navigation";

/** Support tab is hidden; bank page kept as redirect for old links. */
export default function SupportUsRedirect() {
  redirect("/volunteer");
}
