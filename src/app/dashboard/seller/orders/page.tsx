import { redirect } from "next/navigation";

export default function LegacySellerOrdersPage() {
  redirect("/dashboard/seller/sales");
}
