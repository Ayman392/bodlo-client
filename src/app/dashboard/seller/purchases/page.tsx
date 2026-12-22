"use client";

import { BuyerOrdersView } from "@/components/dashboard/BuyerOrdersView";
import { ProtectedRoute } from "@/components/shared/RoleGuard";
import { ordersApi } from "@/lib/api";

export default function SellerPurchasesPage() {
  return (
    <ProtectedRoute requireApprovedSeller>
      <BuyerOrdersView
        title="My Purchases"
        subtitle="Track pre-owned items you purchased as a buyer on Bodlo."
        cacheKey="seller:purchases"
        csvFilename="bodlo-seller-purchases.csv"
        fetcher={() => ordersApi.getSellerPurchases({ limit: 50 })}
      />
    </ProtectedRoute>
  );
}
