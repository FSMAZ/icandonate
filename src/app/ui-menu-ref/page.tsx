import { redirect } from "next/navigation";

/** Old preview route — kept as redirect so bookmarks still work. */
export default function MenuUiRefRedirect() {
  redirect("/future-plans");
}
