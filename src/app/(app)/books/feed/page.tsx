import { redirect } from "next/navigation";

export default function BooksFeedRedirectPage() {
  redirect("/listings");
}
