import { redirect } from "next/navigation";

export default function LegacyCreateListingPage() {
  redirect("/dashboard/seller/listings/create");
}
