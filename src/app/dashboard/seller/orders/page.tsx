"use client";

import {
  CheckCircle2,
  FolderKanban,
  Loader2,
  Truck,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ProtectedRoute } from "@/components/shared/RoleGuard";
import { Button } from "@/components/ui/button";
import { ordersApi } from "@/lib/api";
import { formatBDT, formatDate, getStatusBadgeColor } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Order } from "@/types/marketplace";

function SellerOrdersContent() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await ordersApi.getSellerOrders({ limit: 50 });
      setOrders(res.data ?? []);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to load seller orders"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const handleUpdateStatus = async (
    orderId: string,
    nextStatus: "shipped" | "delivered"
  ) => {
    try {
      setBusyId(orderId);
      await ordersApi.updateStatus(orderId, nextStatus);
      toast.success(`Order marked as ${nextStatus}.`);
      await loadOrders();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update order status"
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Seller Orders
        </h1>
        <p className="text-sm text-muted-foreground">
          Track incoming sales and mark paid orders as shipped or delivered.
        </p>
      </div>

      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-12 text-center">
          <FolderKanban className="mx-auto size-9 text-muted-foreground" />
          <p className="mt-3 text-sm font-medium text-foreground">
            No incoming orders yet
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Once buyers purchase your approved listings, orders will appear
            here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const listing =
              typeof order.listingId === "object" && order.listingId
                ? order.listingId
                : null;
            const buyer =
              typeof order.buyerId === "object" && order.buyerId
                ? order.buyerId
                : null;
            const orderStatus = order.orderStatus || order.status;
            const isPaid = order.paymentStatus === "paid";
            const canShip =
              isPaid &&
              (orderStatus === "confirmed" || orderStatus === "pending");
            const canDeliver = isPaid && orderStatus === "shipped";
            const isBusy = busyId === order._id;

            return (
              <div
                key={order._id}
                className="flex flex-col gap-4 rounded-2xl border border-border bg-background p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="space-y-1.5 min-w-0">
                  {listing ? (
                    <Link
                      href={`/listings/${listing._id}`}
                      className="block truncate text-sm font-semibold text-foreground hover:underline"
                    >
                      {listing.title}
                    </Link>
                  ) : (
                    <p className="text-sm font-semibold text-foreground">
                      Order #{order._id.slice(-6)}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">
                      {formatBDT(order.amount)}
                    </span>
                    <span>•</span>
                    <span>Buyer: {buyer?.name || "Bodlo Buyer"}</span>
                    {buyer?.phone && (
                      <>
                        <span>•</span>
                        <span>{buyer.phone}</span>
                      </>
                    )}
                    <span>•</span>
                    <span>{formatDate(order.createdAt)}</span>
                  </div>

                  <p className="truncate text-xs text-muted-foreground">
                    Delivery: {order.shippingAddress}
                  </p>

                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase",
                        getStatusBadgeColor(order.paymentStatus)
                      )}
                    >
                      Payment: {order.paymentStatus}
                    </span>
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase",
                        getStatusBadgeColor(orderStatus)
                      )}
                    >
                      Order: {orderStatus}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {canShip && (
                    <Button
                      size="sm"
                      disabled={isBusy}
                      onClick={() => void handleUpdateStatus(order._id, "shipped")}
                      className="bg-[#1b7a53] text-white hover:bg-[#145e40]"
                    >
                      {isBusy ? (
                        <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                      ) : (
                        <Truck className="mr-1.5 size-3.5" />
                      )}
                      Mark Shipped
                    </Button>
                  )}
                  {canDeliver && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={isBusy}
                      onClick={() =>
                        void handleUpdateStatus(order._id, "delivered")
                      }
                    >
                      {isBusy ? (
                        <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="mr-1.5 size-3.5" />
                      )}
                      Mark Delivered
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function SellerOrdersPage() {
  return (
    <ProtectedRoute requireApprovedSeller>
      <SellerOrdersContent />
    </ProtectedRoute>
  );
}
