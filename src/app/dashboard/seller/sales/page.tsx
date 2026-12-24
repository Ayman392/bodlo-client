"use client";

import { CheckCircle2, FolderKanban, Loader2, Truck } from "lucide-react";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog";
import { useDashboardAnimations } from "@/components/dashboard/DashboardMotion";
import {
  exportRowsToCsv,
  StatusBadge,
  TableEmptyState,
  TableToolbar,
} from "@/components/dashboard/TablePrimitives";
import { ProtectedRoute } from "@/components/shared/RoleGuard";
import { Button } from "@/components/ui/button";
import { ordersApi } from "@/lib/api";
import {
  invalidateDashboardCache,
  useCachedDashboardData,
} from "@/lib/dashboardCache";
import { formatBDT, formatDate } from "@/lib/format";
import type { Order } from "@/types/marketplace";

function SellerSalesContent() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deliverTarget, setDeliverTarget] = useState<Order | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const {
    data: ordersData,
    isLoading: loading,
    refetch,
  } = useCachedDashboardData<Order[]>(
    "seller:orders",
    () => ordersApi.getSellerOrders({ limit: 50 }).then((res) => res.data ?? []),
    {
      onError: (err) => {
        toast.error(err.message || "Failed to load seller sales");
      },
    }
  );
  const orders = useMemo(() => ordersData ?? [], [ordersData]);

  const statusOptions = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const o of orders) {
      const s = (o.orderStatus || o.status).toLowerCase();
      counts[s] = (counts[s] ?? 0) + 1;
    }
    return [
      { label: "All", value: "all", count: orders.length },
      { label: "Confirmed", value: "confirmed", count: counts.confirmed ?? 0 },
      { label: "Pending", value: "pending", count: counts.pending ?? 0 },
      { label: "Shipped", value: "shipped", count: counts.shipped ?? 0 },
      { label: "Delivered", value: "delivered", count: counts.delivered ?? 0 },
      { label: "Cancelled", value: "cancelled", count: counts.cancelled ?? 0 },
    ];
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      const orderStatus = (order.orderStatus || order.status).toLowerCase();
      if (statusFilter !== "all" && orderStatus !== statusFilter) return false;
      if (!q) return true;
      const listing =
        typeof order.listingId === "object" && order.listingId
          ? order.listingId
          : null;
      const buyer =
        typeof order.buyerId === "object" && order.buyerId
          ? order.buyerId
          : null;
      return (
        order._id.toLowerCase().includes(q) ||
        (listing?.title || "").toLowerCase().includes(q) ||
        (buyer?.name || "").toLowerCase().includes(q) ||
        (buyer?.email || "").toLowerCase().includes(q)
      );
    });
  }, [orders, search, statusFilter]);

  useDashboardAnimations(containerRef, [
    loading,
    statusFilter,
    filteredOrders.length,
  ]);

  const handleUpdateStatus = async (
    orderId: string,
    nextStatus: "shipped" | "delivered"
  ) => {
    try {
      setBusyId(orderId);
      await ordersApi.updateStatus(orderId, nextStatus);
      invalidateDashboardCache("seller:orders");
      invalidateDashboardCache("seller:analytics");
      invalidateDashboardCache("user:orders");
      invalidateDashboardCache("admin:orders");
      invalidateDashboardCache("admin:analytics");
      toast.success(`Order marked as ${nextStatus}.`);
      await refetch({ force: true, silent: true });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update order status"
      );
    } finally {
      setBusyId(null);
      if (nextStatus === "delivered") {
        setDeliverTarget(null);
      }
    }
  };

  const handleExportCsv = () => {
    exportRowsToCsv(
      "bodlo-seller-sales.csv",
      ["Order ID", "Listing", "Buyer", "Phone", "Amount (BDT)", "Payment", "Status", "Date"],
      filteredOrders.map((order) => {
        const listing =
          typeof order.listingId === "object" && order.listingId
            ? order.listingId.title
            : "—";
        const buyer =
          typeof order.buyerId === "object" && order.buyerId
            ? order.buyerId
            : null;
        return [
          order._id,
          listing,
          buyer?.name || "—",
          buyer?.phone || order.phone || "—",
          order.amount,
          order.paymentStatus,
          order.orderStatus || order.status,
          formatDate(order.createdAt),
        ];
      })
    );
  };

  const isFiltered = Boolean(search.trim() || statusFilter !== "all");

  return (
    <div ref={containerRef} className="space-y-4">
      <div data-animate-enter>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Sales Orders
        </h1>
        <p className="text-xs text-muted-foreground">
          Track incoming sales and mark paid orders as shipped or delivered.
        </p>
      </div>

      <TableToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by order ID, item, or buyer..."
        statusOptions={statusOptions}
        activeStatus={statusFilter}
        onStatusChange={setStatusFilter}
        shownCount={filteredOrders.length}
        totalCount={orders.length}
        onExportCsv={filteredOrders.length > 0 ? handleExportCsv : undefined}
      />

      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center rounded-xl border bg-card">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div
          data-animate-enter
          className="overflow-hidden rounded-xl border bg-card"
        >
          {filteredOrders.length === 0 ? (
            <TableEmptyState
              icon={<FolderKanban className="size-5" />}
              title={
                isFiltered ? "No matching orders" : "No incoming orders yet"
              }
              description={
                isFiltered
                  ? "No seller orders match your current search or filter."
                  : "Once buyers purchase your approved listings, orders will appear here."
              }
              isFiltered={isFiltered}
              onResetFilters={() => {
                setSearch("");
                setStatusFilter("all");
              }}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-sm">
                <thead className="border-b bg-muted/50 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Order ID</th>
                    <th className="px-4 py-3">Listing</th>
                    <th className="px-4 py-3">Buyer</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3">Order</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredOrders.map((order) => {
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
                    const canShip = isPaid && orderStatus === "confirmed";
                    const canDeliver =
                      isPaid &&
                      (orderStatus === "confirmed" || orderStatus === "shipped");
                    const isBusy = busyId === order._id;

                    return (
                      <tr
                        key={order._id}
                        className="transition-colors hover:bg-muted/40"
                      >
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-muted-foreground">
                          #{order._id.slice(-8).toUpperCase()}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex min-w-[180px] items-center gap-2.5">
                            {listing?.images?.[0] ? (
                              <img
                                src={listing.images[0]}
                                alt={listing.title}
                                className="size-10 shrink-0 rounded-lg border border-border object-cover"
                              />
                            ) : (
                              <div className="grid size-10 shrink-0 place-items-center rounded-lg border border-border bg-muted text-muted-foreground">
                                <FolderKanban className="size-4" />
                              </div>
                            )}
                            {listing ? (
                              <Link
                                href={`/listings/${listing._id}`}
                                className="block max-w-[200px] truncate font-medium text-foreground hover:underline"
                              >
                                {listing.title}
                              </Link>
                            ) : (
                              <span className="font-medium text-foreground">
                                Bodlo Order
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          <p className="max-w-[160px] truncate font-medium text-foreground">
                            {buyer?.name || "Bodlo Buyer"}
                          </p>
                          <p className="max-w-[180px] truncate">
                            {buyer?.phone || order.phone || order.shippingAddress}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-foreground">
                          {formatBDT(order.amount)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <StatusBadge status={order.paymentStatus} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <StatusBadge status={orderStatus} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                          {formatDate(order.createdAt)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {canShip && (
                              <Button
                                size="sm"
                                disabled={isBusy}
                                onClick={() =>
                                  void handleUpdateStatus(order._id, "shipped")
                                }
                                className="h-7 bg-[#1b7a53] px-2.5 text-xs text-white hover:bg-[#145e40]"
                              >
                                {isBusy ? (
                                  <Loader2 className="mr-1 size-3 animate-spin" />
                                ) : (
                                  <Truck className="mr-1 size-3" />
                                )}
                                Mark Shipped
                              </Button>
                            )}
                            {canDeliver && (
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={isBusy}
                                onClick={() => setDeliverTarget(order)}
                                className="h-7 px-2.5 text-xs"
                              >
                                {isBusy && deliverTarget?._id === order._id ? (
                                  <Loader2 className="mr-1 size-3 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="mr-1 size-3" />
                                )}
                                Mark as Delivered
                              </Button>
                            )}
                            {!canShip && !canDeliver && (
                              <span className="text-xs text-muted-foreground">
                                —
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deliverTarget)}
        title="Mark order as delivered?"
        description={
          deliverTarget
            ? `Confirm that order #${deliverTarget._id.slice(-8).toUpperCase()}${
                typeof deliverTarget.listingId === "object" &&
                deliverTarget.listingId?.title
                  ? ` for "${deliverTarget.listingId.title}"`
                  : ""
              } has been delivered to the buyer? The buyer will be notified and can leave a verified review.`
            : "Confirm this order has been delivered?"
        }
        confirmLabel="Mark as Delivered"
        loading={Boolean(deliverTarget && busyId === deliverTarget._id)}
        onConfirm={() => {
          if (deliverTarget) {
            void handleUpdateStatus(deliverTarget._id, "delivered");
          }
        }}
        onCancel={() => {
          if (deliverTarget && busyId === deliverTarget._id) return;
          setDeliverTarget(null);
        }}
      />
    </div>
  );
}

export default function SellerSalesPage() {
  return (
    <ProtectedRoute requireApprovedSeller>
      <SellerSalesContent />
    </ProtectedRoute>
  );
}
