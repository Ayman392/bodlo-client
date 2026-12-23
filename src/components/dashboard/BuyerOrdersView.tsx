"use client";

import {
  CheckCircle2,
  CreditCard,
  Loader2,
  ReceiptText,
  ShoppingBag,
  Star,
  X,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, type SyntheticEvent } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog";
import { useDashboardAnimations } from "@/components/dashboard/DashboardMotion";
import {
  exportRowsToCsv,
  StatusBadge,
  TableEmptyState,
  TableToolbar,
} from "@/components/dashboard/TablePrimitives";
import { Button } from "@/components/ui/button";
import { ApiError, ordersApi, paymentsApi, reviewsApi } from "@/lib/api";
import {
  invalidateDashboardCache,
  useCachedDashboardData,
} from "@/lib/dashboardCache";
import { formatBDT, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Order, Payment } from "@/types/marketplace";

interface OrdersCacheData {
  orders: Order[];
  payments: Payment[];
  reviewedOrderIds: string[];
}

export interface BuyerOrdersViewProps {
  title?: string;
  subtitle?: string;
  cacheKey?: string;
  csvFilename?: string;
  fetcher?: () => Promise<{ data?: Order[] }>;
}

export function BuyerOrdersView({
  title = "My Orders",
  subtitle = "Track your purchases, download SSLCommerz receipts, and leave verified reviews after delivery.",
  cacheKey = "user:orders",
  csvFilename = "bodlo-my-orders.csv",
  fetcher,
}: BuyerOrdersViewProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);

  // Toolbar state
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Review modal state
  const [reviewOrder, setReviewOrder] = useState<Order | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const {
    data: ordersPayload,
    setData: setOrdersPayload,
    isLoading: loading,
    refetch,
  } = useCachedDashboardData<OrdersCacheData>(
    cacheKey,
    async () => {
      const fetchOrders =
        fetcher ?? (() => ordersApi.getBuyerOrders({ limit: 50 }));
      const [ordersRes, paymentsRes, reviewsRes] = await Promise.all([
        fetchOrders(),
        paymentsApi
          .getMyPayments({ limit: 100 })
          .catch(() => ({ data: [] as Payment[] })),
        reviewsApi
          .getMyReviews({ scope: "written", limit: 100 })
          .catch(() => ({ data: [] })),
      ]);

      const ids: string[] = [];
      for (const rev of reviewsRes.data ?? []) {
        const oid =
          typeof rev.orderId === "object" && rev.orderId
            ? rev.orderId._id
            : String(rev.orderId);
        if (oid) ids.push(oid);
      }

      return {
        orders: ordersRes.data ?? [],
        payments: paymentsRes.data ?? [],
        reviewedOrderIds: ids,
      };
    },
    {
      onError: (err) => {
        toast.error(err.message || "Failed to load orders");
      },
    }
  );

  const orders = useMemo(() => ordersPayload?.orders ?? [], [ordersPayload]);
  const payments = useMemo(() => ordersPayload?.payments ?? [], [ordersPayload]);
  const reviewedOrderIds = useMemo(
    () => new Set(ordersPayload?.reviewedOrderIds ?? []),
    [ordersPayload]
  );

  const markOrderReviewed = (orderId: string) => {
    setOrdersPayload((prev) => {
      if (!prev) return prev;
      if (prev.reviewedOrderIds.includes(orderId)) return prev;
      return {
        ...prev,
        reviewedOrderIds: [...prev.reviewedOrderIds, orderId],
      };
    });
  };

  const statusOptions = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const o of orders) {
      const s = (o.orderStatus || o.status).toLowerCase();
      counts[s] = (counts[s] ?? 0) + 1;
    }
    return [
      { label: "All", value: "all", count: orders.length },
      { label: "Pending", value: "pending", count: counts.pending ?? 0 },
      { label: "Confirmed", value: "confirmed", count: counts.confirmed ?? 0 },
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
      const seller =
        typeof order.sellerId === "object" && order.sellerId
          ? order.sellerId
          : null;
      return (
        order._id.toLowerCase().includes(q) ||
        (listing?.title || "").toLowerCase().includes(q) ||
        (seller?.businessName || seller?.name || "").toLowerCase().includes(q) ||
        (seller?.email || "").toLowerCase().includes(q)
      );
    });
  }, [orders, search, statusFilter]);

  useDashboardAnimations(containerRef, [
    loading,
    statusFilter,
    filteredOrders.length,
  ]);

  const paymentByOrderId = useMemo(() => {
    const map = new Map<string, Payment>();
    for (const pay of payments) {
      const oid =
        typeof pay.orderId === "object" && pay.orderId
          ? pay.orderId._id
          : String(pay.orderId);
      if (!map.has(oid) || pay.status === "succeeded" || pay.status === "paid") {
        map.set(oid, pay);
      }
    }
    return map;
  }, [payments]);

  const invalidateOrderCaches = (orderId?: string) => {
    invalidateDashboardCache(cacheKey);
    invalidateDashboardCache("user:orders");
    invalidateDashboardCache("seller:purchases");
    invalidateDashboardCache("seller:orders");
    invalidateDashboardCache("admin:orders");
    invalidateDashboardCache("user:reviews");
    if (orderId) {
      invalidateDashboardCache(`user:order:${orderId}`);
    }
  };

  const handlePayNow = async (orderId: string) => {
    try {
      setBusyOrderId(orderId);
      const res = await paymentsApi.init(orderId);
      if (res.data?.gatewayUrl) {
        window.location.href = res.data.gatewayUrl;
      } else {
        throw new Error("SSLCommerz checkout URL not returned.");
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to initiate payment"
      );
      setBusyOrderId(null);
    }
  };

  const handleConfirmCancelOrder = async () => {
    if (!cancelTarget) return;
    const orderId = cancelTarget._id;

    try {
      setBusyOrderId(orderId);
      await ordersApi.updateStatus(orderId, "cancelled");
      invalidateOrderCaches(orderId);
      toast.success("Order cancelled.");
      await refetch({ force: true, silent: true });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to cancel order"
      );
    } finally {
      setBusyOrderId(null);
      setCancelTarget(null);
    }
  };

  const handleMarkDelivered = async (orderId: string) => {
    try {
      setBusyOrderId(orderId);
      await ordersApi.updateStatus(orderId, "delivered");
      invalidateOrderCaches(orderId);
      toast.success("Order marked as delivered! You can now leave a review.");
      await refetch({ force: true, silent: true });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to confirm delivery"
      );
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleViewReceipt = async (order: Order) => {
    const payment = paymentByOrderId.get(order._id);
    if (payment?.transactionId) {
      router.push(
        `/payment/success?tranId=${encodeURIComponent(
          payment.transactionId
        )}&orderId=${encodeURIComponent(order._id)}`
      );
      return;
    }

    try {
      setBusyOrderId(order._id);
      const detail = await ordersApi.getById(order._id);
      const tranId = detail.data?.payment?.transactionId;
      if (tranId) {
        router.push(
          `/payment/success?tranId=${encodeURIComponent(
            tranId
          )}&orderId=${encodeURIComponent(order._id)}`
        );
      } else {
        toast.info("Receipt reference is not available yet for this order.");
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not open receipt"
      );
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleSubmitReview = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!reviewOrder) return;
    if (!comment.trim()) {
      toast.error("Please share a short comment about your experience.");
      return;
    }

    try {
      setSubmittingReview(true);
      await reviewsApi.create({
        orderId: reviewOrder._id,
        rating,
        comment: comment.trim(),
      });
      invalidateDashboardCache("admin:reviews");
      invalidateDashboardCache("user:reviews");
      invalidateDashboardCache(`user:order:${reviewOrder._id}`);
      toast.success("Thank you! Your verified review has been posted.");
      markOrderReviewed(reviewOrder._id);
      setReviewOrder(null);
      setRating(5);
      setComment("");
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        markOrderReviewed(reviewOrder._id);
        setReviewOrder(null);
        toast.info("You have already reviewed this order.");
      } else {
        toast.error(
          err instanceof Error ? err.message : "Failed to submit review"
        );
      }
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleExportCsv = () => {
    exportRowsToCsv(
      csvFilename,
      [
        "Order ID",
        "Listing",
        "Seller",
        "Amount (BDT)",
        "Payment",
        "Status",
        "Date",
      ],
      filteredOrders.map((order) => {
        const listing =
          typeof order.listingId === "object" && order.listingId
            ? order.listingId.title
            : "—";
        const seller =
          typeof order.sellerId === "object" && order.sellerId
            ? order.sellerId.businessName || order.sellerId.name
            : "—";
        return [
          order._id,
          listing,
          seller,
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
          {title}
        </h1>
        <p className="text-xs text-muted-foreground">{subtitle}</p>
      </div>

      <TableToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by order ID, item, or seller..."
        statusOptions={statusOptions}
        activeStatus={statusFilter}
        onStatusChange={setStatusFilter}
        shownCount={filteredOrders.length}
        totalCount={orders.length}
        onExportCsv={filteredOrders.length > 0 ? handleExportCsv : undefined}
      />

      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center rounded-xl border border-border bg-card">
          <Loader2 className="size-5 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div
          data-animate-enter
          className="overflow-hidden rounded-xl border border-border bg-card"
        >
          {filteredOrders.length === 0 ? (
            <TableEmptyState
              icon={<ShoppingBag className="size-5" />}
              title={isFiltered ? "No matching orders" : "No orders yet"}
              description={
                isFiltered
                  ? "No orders match your current search or status filter."
                  : "Explore verified pre-owned items on Bodlo and place your first order."
              }
              isFiltered={isFiltered}
              onResetFilters={() => {
                setSearch("");
                setStatusFilter("all");
              }}
              action={
                !isFiltered ? (
                  <Link href="/listings">
                    <Button
                      size="sm"
                      className="bg-[#1b7a53] text-white hover:bg-[#145e40]"
                    >
                      Explore Listings
                    </Button>
                  </Link>
                ) : undefined
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-sm">
                <thead className="border-b border-border bg-muted/50 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2.5">Order ID</th>
                    <th className="px-4 py-2.5">Listing</th>
                    <th className="px-4 py-2.5">Seller</th>
                    <th className="px-4 py-2.5 text-right">Amount</th>
                    <th className="px-4 py-2.5">Payment</th>
                    <th className="px-4 py-2.5">Order</th>
                    <th className="px-4 py-2.5">Date</th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredOrders.map((order) => {
                    const listing =
                      typeof order.listingId === "object" && order.listingId
                        ? order.listingId
                        : null;
                    const seller =
                      typeof order.sellerId === "object" && order.sellerId
                        ? order.sellerId
                        : null;
                    const orderStatus = order.orderStatus || order.status;
                    const isPaid = order.paymentStatus === "paid";
                    const isCancelledOrRefunded =
                      orderStatus === "cancelled" || orderStatus === "refunded";
                    const canPay = !isPaid && !isCancelledOrRefunded;
                    const canCancel =
                      orderStatus === "pending" &&
                      (order.paymentStatus === "unpaid" ||
                        order.paymentStatus === "failed");
                    const canDeliver = isPaid && orderStatus === "shipped";
                    const canReview =
                      isPaid &&
                      orderStatus === "delivered" &&
                      !reviewedOrderIds.has(order._id);
                    const alreadyReviewed = reviewedOrderIds.has(order._id);
                    const isBusy = busyOrderId === order._id;

                    return (
                      <tr
                        key={order._id}
                        className="transition-colors hover:bg-muted/40"
                      >
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-muted-foreground">
                          <Link
                            href={`/dashboard/user/orders/${order._id}`}
                            className="hover:text-foreground hover:underline"
                          >
                            #{order._id.slice(-8).toUpperCase()}
                          </Link>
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
                                <ShoppingBag className="size-4" />
                              </div>
                            )}
                            <div className="min-w-0">
                              {listing ? (
                                <Link
                                  href={`/listings/${listing._id}`}
                                  className="block max-w-[200px] truncate text-xs font-medium text-foreground hover:underline"
                                >
                                  {listing.title}
                                </Link>
                              ) : (
                                <span className="text-xs font-medium text-foreground">
                                  Bodlo Order
                                </span>
                              )}
                              {alreadyReviewed && (
                                <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                                  Reviewed
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          <p className="max-w-[140px] truncate font-medium text-foreground">
                            {seller?.businessName || seller?.name || "—"}
                          </p>
                          {seller?.location && (
                            <p className="max-w-[140px] truncate">
                              {seller.location}
                            </p>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right text-xs font-semibold tabular-nums text-foreground">
                          {formatBDT(order.amount)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <StatusBadge status={order.paymentStatus} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <StatusBadge status={orderStatus} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs tabular-nums text-muted-foreground">
                          {formatDate(order.createdAt)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <Link href={`/dashboard/user/orders/${order._id}`}>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 px-2 text-xs"
                              >
                                Details
                              </Button>
                            </Link>
                            {canPay && (
                              <Button
                                size="sm"
                                disabled={isBusy}
                                onClick={() => void handlePayNow(order._id)}
                                className="h-7 bg-[#1b7a53] px-2.5 text-xs text-white hover:bg-[#145e40]"
                              >
                                {isBusy ? (
                                  <Loader2 className="mr-1 size-3 animate-spin" />
                                ) : (
                                  <CreditCard className="mr-1 size-3" />
                                )}
                                Pay Now
                              </Button>
                            )}
                            {canDeliver && (
                              <Button
                                size="sm"
                                disabled={isBusy}
                                onClick={() =>
                                  void handleMarkDelivered(order._id)
                                }
                                className="h-7 bg-[#1b7a53] px-2.5 text-xs text-white hover:bg-[#145e40]"
                              >
                                {isBusy ? (
                                  <Loader2 className="mr-1 size-3 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="mr-1 size-3" />
                                )}
                                Delivered
                              </Button>
                            )}
                            {canCancel && (
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={isBusy}
                                onClick={() => setCancelTarget(order)}
                                className="h-7 px-2 text-xs text-rose-600 hover:bg-rose-500/10 hover:text-rose-700 dark:text-rose-400"
                              >
                                <XCircle className="mr-1 size-3" />
                                Cancel
                              </Button>
                            )}
                            {isPaid && (
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={isBusy}
                                onClick={() => void handleViewReceipt(order)}
                                className="h-7 px-2 text-xs"
                              >
                                <ReceiptText className="mr-1 size-3" />
                                Receipt
                              </Button>
                            )}
                            {canReview && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setReviewOrder(order);
                                  setRating(5);
                                  setComment("");
                                }}
                                className="h-7 px-2 text-xs"
                              >
                                <Star className="mr-1 size-3" />
                                Review
                              </Button>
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

      {/* Leave Review Modal */}
      {reviewOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => {
            if (!submittingReview) setReviewOrder(null);
          }}
        >
          <div
            className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-foreground">
                Leave a Verified Review
              </h2>
              <button
                type="button"
                disabled={submittingReview}
                onClick={() => setReviewOrder(null)}
                className="rounded-lg p-1 text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Rate your experience with this delivered order.
            </p>

            <form
              onSubmit={(e) => void handleSubmitReview(e)}
              className="mt-4 space-y-4"
            >
              <div>
                <label className="mb-1.5 block text-xs font-medium text-foreground">
                  Rating
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setRating(value)}
                      className="rounded-lg p-1 hover:bg-muted"
                      aria-label={`Rate ${value} out of 5`}
                    >
                      <Star
                        className={cn(
                          "size-6 transition-colors",
                          value <= rating
                            ? "fill-amber-500 text-amber-500"
                            : "text-muted-foreground"
                        )}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-xs font-medium tabular-nums text-muted-foreground">
                    {rating}/5
                  </span>
                </div>
              </div>

              <div>
                <label
                  htmlFor="review-comment"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  Comment
                </label>
                <textarea
                  id="review-comment"
                  required
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share condition accuracy, delivery speed, and seller communication..."
                  className="w-full rounded-lg border border-border bg-background p-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={submittingReview}
                  onClick={() => setReviewOrder(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={submittingReview}
                  className="bg-[#1b7a53] text-white hover:bg-[#145e40]"
                >
                  {submittingReview ? (
                    <>
                      <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    "Submit Review"
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel pending order?"
        description={
          cancelTarget
            ? `Cancel order #${cancelTarget._id.slice(-8).toUpperCase()}${
                typeof cancelTarget.listingId === "object" &&
                cancelTarget.listingId?.title
                  ? ` for "${cancelTarget.listingId.title}"`
                  : ""
              }? This action cannot be undone.`
            : "Cancel this pending order?"
        }
        confirmLabel="Cancel Order"
        cancelLabel="Keep Order"
        variant="destructive"
        loading={Boolean(cancelTarget && busyOrderId === cancelTarget._id)}
        onConfirm={() => void handleConfirmCancelOrder()}
        onCancel={() => {
          if (cancelTarget && busyOrderId === cancelTarget._id) return;
          setCancelTarget(null);
        }}
      />
    </div>
  );
}
