"use client";

import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FolderKanban,
  Loader2,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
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
import type { Order, OrderStatus } from "@/types/marketplace";

interface AdminOrdersCacheData {
  orders: Order[];
  totalPages: number;
  totalCount: number;
}

const STATUS_OPTIONS = [
  { label: "All", value: "" },
  { label: "Pending", value: "pending" },
  { label: "Confirmed", value: "confirmed" },
  { label: "Shipped", value: "shipped" },
  { label: "Delivered", value: "delivered" },
  { label: "Cancelled", value: "cancelled" },
  { label: "Refunded", value: "refunded" },
];

function AdminOrdersContent() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [search, setSearch] = useState("");
  const [orderStatus, setOrderStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);

  const cacheKey = `admin:orders:${orderStatus}:${paymentStatus}:${fromDate}:${toDate}:${page}`;
  const {
    data: ordersPayload,
    isLoading: loading,
    refetch,
  } = useCachedDashboardData<AdminOrdersCacheData>(
    cacheKey,
    async () => {
      const res = await ordersApi.getAdminOrders({
        orderStatus: orderStatus || undefined,
        paymentStatus: paymentStatus || undefined,
        from: fromDate || undefined,
        to: toDate || undefined,
        page,
        limit: 15,
      });
      return {
        orders: res.data ?? [],
        totalPages: Math.max(1, res.meta?.totalPages ?? 1),
        totalCount: res.meta?.total ?? (res.data ?? []).length,
      };
    },
    {
      onError: (err) => {
        toast.error(err.message || "Failed to load orders");
      },
    }
  );

  const orders = useMemo(() => ordersPayload?.orders ?? [], [ordersPayload]);
  const totalPages = ordersPayload?.totalPages ?? 1;
  const totalCount = ordersPayload?.totalCount ?? 0;

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter((order) => {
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
      return (
        order._id.toLowerCase().includes(q) ||
        (listing?.title || "").toLowerCase().includes(q) ||
        (buyer?.name || "").toLowerCase().includes(q) ||
        (buyer?.email || "").toLowerCase().includes(q) ||
        (seller?.businessName || seller?.name || "").toLowerCase().includes(q) ||
        (seller?.email || "").toLowerCase().includes(q)
      );
    });
  }, [orders, search]);

  useDashboardAnimations(containerRef, [
    loading,
    orderStatus,
    paymentStatus,
    fromDate,
    toDate,
    page,
    filteredOrders.length,
  ]);

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    try {
      setBusyId(orderId);
      await ordersApi.updateStatus(orderId, nextStatus);
      invalidateDashboardCache("admin:orders");
      invalidateDashboardCache("admin:analytics");
      invalidateDashboardCache("admin:transactions");
      toast.success(`Order status updated to ${nextStatus}.`);
      await refetch({ force: true, silent: true });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update order status"
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = () => {
    exportRowsToCsv(
      "bodlo-admin-orders.csv",
      ["Order ID", "Listing", "Buyer", "Seller", "Amount (BDT)", "Payment", "Status", "Date"],
      filteredOrders.map((order) => {
        const listing =
          typeof order.listingId === "object" && order.listingId
            ? order.listingId.title
            : "—";
        const buyer =
          typeof order.buyerId === "object" && order.buyerId
            ? order.buyerId.name
            : "—";
        const seller =
          typeof order.sellerId === "object" && order.sellerId
            ? order.sellerId.businessName || order.sellerId.name
            : "—";
        return [
          order._id,
          listing,
          buyer,
          seller,
          order.amount,
          order.paymentStatus,
          order.orderStatus || order.status,
          formatDate(order.createdAt),
        ];
      })
    );
  };

  const isFiltered = Boolean(
    search.trim() || orderStatus || paymentStatus || fromDate || toDate
  );

  const handleClearFilters = () => {
    setSearch("");
    setOrderStatus("");
    setPaymentStatus("");
    setFromDate("");
    setToDate("");
    setPage(1);
  };

  return (
    <div ref={containerRef} className="space-y-4">
      <div data-animate-enter>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          All Orders
        </h1>
        <p className="text-xs text-muted-foreground">
          Platform-wide order monitoring, SSLCommerz payment status, and admin
          overrides.
        </p>
      </div>

      <TableToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by order ID, item, buyer, or seller..."
        statusOptions={STATUS_OPTIONS}
        activeStatus={orderStatus}
        onStatusChange={(val) => {
          setOrderStatus(val);
          setPage(1);
        }}
        secondaryFilter={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={paymentStatus}
              onChange={(e) => {
                setPaymentStatus(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by payment status"
              className="h-9 rounded-lg border border-border bg-background px-3 text-xs text-foreground outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
            >
              <option value="">All Payments</option>
              <option value="paid">Paid</option>
              <option value="unpaid">Unpaid</option>
              <option value="failed">Failed</option>
              <option value="refunded">Refunded</option>
            </select>
            <input
              type="date"
              name="fromDate"
              value={fromDate}
              max={toDate || undefined}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPage(1);
              }}
              aria-label="Start date"
              title="Start date"
              className="h-9 rounded-lg border border-border bg-background px-2.5 text-xs text-foreground outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
            />
            <input
              type="date"
              name="toDate"
              value={toDate}
              min={fromDate || undefined}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(1);
              }}
              aria-label="End date"
              title="End date"
              className="h-9 rounded-lg border border-border bg-background px-2.5 text-xs text-foreground outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
            />
            {isFiltered && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleClearFilters}
                className="h-9 px-3 text-xs"
              >
                Clear Filter
              </Button>
            )}
          </div>
        }
        shownCount={filteredOrders.length}
        totalCount={totalCount}
        onExportCsv={filteredOrders.length > 0 ? handleExportCsv : undefined}
      />

      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center rounded-xl border bg-card">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <>
          <div
            data-animate-enter
            className="overflow-hidden rounded-xl border bg-card"
          >
            {filteredOrders.length === 0 ? (
              <TableEmptyState
                icon={<FolderKanban className="size-5" />}
                title={
                  isFiltered ? "No matching orders" : "No orders on platform yet"
                }
                description={
                  isFiltered
                    ? "Try adjusting your search or status filters."
                    : "Orders placed by buyers will appear here."
                }
                isFiltered={isFiltered}
                onResetFilters={handleClearFilters}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[920px] text-sm">
                  <thead className="border-b bg-muted/50 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3">Order ID</th>
                      <th className="px-4 py-3">Listing</th>
                      <th className="px-4 py-3">Buyer</th>
                      <th className="px-4 py-3">Seller</th>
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
                      const seller =
                        typeof order.sellerId === "object" && order.sellerId
                          ? order.sellerId
                          : null;
                      const statusVal = (order.orderStatus || order.status) as OrderStatus;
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
                            <div className="flex items-center gap-2.5 min-w-[170px]">
                              {listing?.images?.[0] ? (
                                <img
                                  src={listing.images[0]}
                                  alt={listing.title}
                                  className="size-9 shrink-0 rounded-lg border border-border object-cover"
                                />
                              ) : (
                                <div className="grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-muted text-muted-foreground">
                                  <FolderKanban className="size-3.5" />
                                </div>
                              )}
                              {listing ? (
                                <Link
                                  href={`/listings/${listing._id}`}
                                  className="block max-w-[180px] truncate font-medium text-foreground hover:underline"
                                >
                                  {listing.title}
                                </Link>
                              ) : (
                                <span className="text-muted-foreground">—</span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">
                            <p className="max-w-[130px] truncate font-medium text-foreground">
                              {buyer?.name || "—"}
                            </p>
                            {buyer?.email && (
                              <p className="max-w-[130px] truncate">
                                {buyer.email}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">
                            <p className="max-w-[130px] truncate font-medium text-foreground">
                              {seller?.businessName || seller?.name || "—"}
                            </p>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-foreground">
                            {formatBDT(order.amount)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <StatusBadge status={order.paymentStatus} />
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <StatusBadge status={statusVal} />
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                            {formatDate(order.createdAt)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <select
                                value={statusVal}
                                disabled={isBusy}
                                onChange={(e) =>
                                  void handleStatusChange(
                                    order._id,
                                    e.target.value as OrderStatus
                                  )
                                }
                                aria-label="Update order status"
                                className="h-7 rounded-lg border border-border bg-background px-2 text-[11px] font-medium text-foreground outline-none focus:border-ring disabled:opacity-50"
                              >
                                <option value="pending">Pending</option>
                                <option value="confirmed">Confirmed</option>
                                <option value="shipped">Shipped</option>
                                <option value="delivered">Delivered</option>
                                <option value="cancelled">Cancelled</option>
                                <option value="refunded">Refunded</option>
                              </select>
                              {listing && (
                                <Link
                                  href={`/listings/${listing._id}`}
                                  aria-label="View listing"
                                  className="grid size-7 place-items-center rounded-lg border border-border text-muted-foreground hover:bg-muted hover:text-foreground"
                                >
                                  <ExternalLink className="size-3.5" />
                                </Link>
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
              <span className="text-xs tabular-nums text-muted-foreground">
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
