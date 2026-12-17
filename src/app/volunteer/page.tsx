import { redirect } from "next/navigation";

/** Public volunteer signup is hidden. Old links go home. */
export default function VolunteerPage() {
  redirect("/");
}
