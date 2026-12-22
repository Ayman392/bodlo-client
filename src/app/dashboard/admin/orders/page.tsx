"use client";

import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ProtectedRoute } from "@/components/shared/RoleGuard";
import { Button } from "@/components/ui/button";
import { ordersApi } from "@/lib/api";
import { formatBDT, formatDate, getStatusBadgeColor } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Order } from "@/types/marketplace";

function AdminOrdersContent() {
  const [orderStatus, setOrderStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await ordersApi.getAdminOrders({
        orderStatus: orderStatus || undefined,
        paymentStatus: paymentStatus || undefined,
        page,
        limit: 15,
      });
      setOrders(res.data ?? []);
      setTotalPages(Math.max(1, res.meta?.totalPages ?? 1));
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to load orders"
      );
    } finally {
      setLoading(false);
    }
  }, [orderStatus, paymentStatus, page]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            All Orders
          </h1>
          <p className="text-sm text-muted-foreground">
            Platform-wide order monitoring and SSLCommerz payment status.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={orderStatus}
            onChange={(e) => {
              setOrderStatus(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-lg border border-border bg-background px-3 text-xs"
          >
            <option value="">All Order Statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
            <option value="refunded">Refunded</option>
          </select>

          <select
            value={paymentStatus}
            onChange={(e) => {
              setPaymentStatus(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-lg border border-border bg-background px-3 text-xs"
          >
            <option value="">All Payment Statuses</option>
            <option value="unpaid">Unpaid</option>
            <option value="paid">Paid</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-border bg-background">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30 text-left text-xs text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Item</th>
                  <th className="px-4 py-3 font-medium">Buyer</th>
                  <th className="px-4 py-3 font-medium">Seller</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Payment</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {orders.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-10 text-center text-xs text-muted-foreground"
                    >
                      No orders found matching these filters.
                    </td>
                  </tr>
                ) : (
                  orders.map((order) => {
                    const listing =
                      typeof order.listingId === "object" && order.listingId
                        ? order.listingId
                        : null;
                    const buyer =
                      typeof order.buyerId === "object" && order.buyerId
                        ? order.buyerId
                        : null;
                    const seller =
                      typeof order.sellerId === "object" && order.sellerId
                        ? order.sellerId
                        : null;
                    const statusVal = order.orderStatus || order.status;

                    return (
                      <tr key={order._id} className="hover:bg-muted/20">
                        <td className="px-4 py-3">
                          {listing ? (
                            <Link
                              href={`/listings/${listing._id}`}
                              className="font-medium text-foreground hover:underline"
                            >
                              {listing.title}
                            </Link>
                          ) : (
                            <span className="font-mono text-xs text-muted-foreground">
                              #{order._id.slice(-6)}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {buyer?.name || "—"}
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {seller?.businessName || seller?.name || "—"}
                        </td>
                        <td className="px-4 py-3 font-semibold text-foreground">
                          {formatBDT(order.amount)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={cn(
                              "rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase",
                              getStatusBadgeColor(order.paymentStatus)
                            )}
                          >
                            {order.paymentStatus}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={cn(
                              "rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase",
                              getStatusBadgeColor(statusVal)
                            )}
                          >
                            {statusVal}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {formatDate(order.createdAt)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="mr-1 size-4" />
                Previous
              </Button>
              <span className="text-xs text-muted-foreground">
                Page <strong>{page}</strong> of <strong>{totalPages}</strong>
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
                <ChevronRight className="ml-1 size-4" />
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function AdminOrdersPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminOrdersContent />
    </ProtectedRoute>
  );
}
