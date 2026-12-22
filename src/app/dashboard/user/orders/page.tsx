"use client";

import {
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
import { useCallback, useEffect, useMemo, useRef, useState, type SyntheticEvent } from "react";
import { toast } from "sonner";
import { useDashboardAnimations } from "@/components/dashboard/DashboardMotion";
import { Button } from "@/components/ui/button";
import { ApiError, ordersApi, paymentsApi, reviewsApi } from "@/lib/api";
import { formatBDT, formatDate, getStatusBadgeColor } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Order, Payment } from "@/types/marketplace";

export default function UserOrdersPage() {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);

  useDashboardAnimations(containerRef, [loading, orders.length]);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [reviewedOrderIds, setReviewedOrderIds] = useState<Set<string>>(
    () => new Set()
  );

  // Review modal state
  const [reviewOrder, setReviewOrder] = useState<Order | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [ordersRes, paymentsRes, reviewsRes] = await Promise.all([
        ordersApi.getBuyerOrders({ limit: 50 }),
        paymentsApi.getMyPayments({ limit: 100 }).catch(() => ({ data: [] as Payment[] })),
        reviewsApi.getMyReviews({ scope: "written", limit: 100 }).catch(() => ({ data: [] })),
      ]);

      setOrders(ordersRes.data ?? []);
      setPayments(paymentsRes.data ?? []);
      const ids = new Set<string>();
      for (const rev of reviewsRes.data ?? []) {
        const oid =
          typeof rev.orderId === "object" && rev.orderId
            ? rev.orderId._id
            : String(rev.orderId);
        if (oid) ids.add(oid);
      }
      setReviewedOrderIds(ids);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to load your orders"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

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

  const handleCancelOrder = async (orderId: string) => {
    if (!window.confirm("Cancel this pending order?")) return;
    try {
      setBusyOrderId(orderId);
      await ordersApi.updateStatus(orderId, "cancelled");
      toast.success("Order cancelled.");
      await loadData();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to cancel order"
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
      toast.success("Thank you! Your verified review has been posted.");
      setReviewedOrderIds((prev) => new Set(prev).add(reviewOrder._id));
      setReviewOrder(null);
      setRating(5);
      setComment("");
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setReviewedOrderIds((prev) => new Set(prev).add(reviewOrder._id));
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

  return (
    <div ref={containerRef} className="space-y-6">
      <div
        data-animate-enter
        className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between"
      >
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            My Orders
          </h1>
          <p className="text-sm text-muted-foreground">
            Track your purchases, complete SSLCommerz payments, view receipts,
            and review delivered orders.
          </p>
        </div>
        <Link href="/listings">
          <Button variant="outline" size="sm">
            Browse Marketplace
          </Button>
        </Link>
      </div>

      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-12 text-center">
          <ShoppingBag className="mx-auto size-9 text-muted-foreground" />
          <h2 className="mt-3 text-base font-semibold text-foreground">
            No orders yet
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Explore verified pre-owned items on Bodlo and place your first
            order.
          </p>
          <Link href="/listings" className="mt-4 inline-block">
            <Button className="bg-[#1b7a53] text-white hover:bg-[#145e40]">
              Explore Listings
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const listing =
              typeof order.listingId === "object" && order.listingId
                ? order.listingId
                : null;
            const orderStatus = order.orderStatus || order.status;
            const isPaid = order.paymentStatus === "paid";
            const isCancelledOrRefunded =
              orderStatus === "cancelled" || orderStatus === "refunded";
            const canPay = !isPaid && !isCancelledOrRefunded;
            const canCancel =
              orderStatus === "pending" && order.paymentStatus === "unpaid";
            const canReview =
              isPaid &&
              orderStatus === "delivered" &&
              !reviewedOrderIds.has(order._id);
            const alreadyReviewed = reviewedOrderIds.has(order._id);
            const isBusy = busyOrderId === order._id;

            return (
              <div
                key={order._id}
                data-animate-enter
                className="flex flex-col gap-4 rounded-2xl border border-border bg-background p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="flex items-start gap-4 min-w-0">
                  {listing?.images?.[0] ? (
                    <img
                      src={listing.images[0]}
                      alt={listing.title}
                      className="size-16 shrink-0 rounded-xl border border-border object-cover"
                    />
                  ) : (
                    <div className="grid size-16 shrink-0 place-items-center rounded-xl border border-border bg-muted text-muted-foreground">
                      <ShoppingBag className="size-5" />
                    </div>
                  )}

                  <div className="min-w-0 space-y-1">
                    {listing ? (
                      <Link
                        href={`/listings/${listing._id}`}
                        className="block truncate text-sm font-semibold text-foreground hover:underline"
                      >
                        {listing.title}
                      </Link>
                    ) : (
                      <p className="text-sm font-semibold text-foreground">
                        Bodlo Order
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-foreground">
                        {formatBDT(order.amount)}
                      </span>
                      <span className="text-muted-foreground">•</span>
                      <span className="text-muted-foreground">
                        {formatDate(order.createdAt)}
                      </span>
                    </div>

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
                      {alreadyReviewed && (
                        <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                          Reviewed
                        </span>
                      )}
                    </div>

                    {order.shippingAddress && (
                      <p className="truncate text-xs text-muted-foreground">
                        Ship to: {order.shippingAddress}
                      </p>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2 sm:shrink-0 sm:justify-end">
                  {canPay && (
                    <Button
                      size="sm"
                      disabled={isBusy}
                      onClick={() => void handlePayNow(order._id)}
                      className="bg-[#1b7a53] text-white hover:bg-[#145e40]"
                    >
                      {isBusy ? (
                        <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                      ) : (
                        <CreditCard className="mr-1.5 size-3.5" />
                      )}
                      Pay Now
                    </Button>
                  )}

                  {canCancel && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => void handleCancelOrder(order._id)}
                    >
                      <XCircle className="mr-1.5 size-3.5" />
                      Cancel Order
                    </Button>
                  )}

                  {isPaid && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => void handleViewReceipt(order)}
                    >
                      <ReceiptText className="mr-1.5 size-3.5" />
                      View Receipt
                    </Button>
                  )}

                  {canReview && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setReviewOrder(order);
                        setRating(5);
                        setComment("");
                      }}
                    >
                      <Star className="mr-1.5 size-3.5" />
                      Leave Review
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Leave Review Modal */}
      {reviewOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => {
            if (!submittingReview) setReviewOrder(null);
          }}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-border bg-background p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-foreground">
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
                  <span className="ml-2 text-xs font-medium text-muted-foreground">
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
                  className="w-full rounded-xl border border-border bg-background p-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  disabled={submittingReview}
                  onClick={() => setReviewOrder(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submittingReview}
                  className="bg-[#1b7a53] text-white hover:bg-[#145e40]"
                >
                  {submittingReview ? (
                    <>
                      <Loader2 className="mr-1.5 size-4 animate-spin" />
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
    </div>
  );
}
