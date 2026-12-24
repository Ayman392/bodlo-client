import { redirect } from "next/navigation";

export default function LegacyApplySellerPage() {
  redirect("/dashboard/user/become-seller");
}
