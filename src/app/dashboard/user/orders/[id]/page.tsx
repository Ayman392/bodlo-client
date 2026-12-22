"use client";

import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Loader2,
  ReceiptText,
  ShoppingBag,
  Star,
  X,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, type SyntheticEvent } from "react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/dashboard/TablePrimitives";
import { Button } from "@/components/ui/button";
import { ApiError, ordersApi, reviewsApi } from "@/lib/api";
import {
  invalidateDashboardCache,
  useCachedDashboardData,
} from "@/lib/dashboardCache";
import { formatBDT, formatDate } from "@/lib/format";
import { downloadBodloOrderReceipt } from "@/lib/invoice";
import { cn } from "@/lib/utils";
import type { Order } from "@/types/marketplace";

const TIMELINE_STEPS = [
  { key: "pending", label: "Pending" },
  { key: "confirmed", label: "Confirmed" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
] as const;

interface OrderDetailCacheData {
  order: Order;
  isReviewed: boolean;
}

export default function UserOrderDetailsPage() {
  const params = useParams<{ id: string }>();
  const orderId = params?.id ?? "";

  const [markingDelivered, setMarkingDelivered] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const {
    data: detail,
    setData: setDetail,
    isLoading,
    refetch,
  } = useCachedDashboardData<OrderDetailCacheData>(
    orderId ? `user:order:${orderId}` : null,
    async () => {
      const [orderRes, reviewsRes] = await Promise.all([
        ordersApi.getById(orderId),
        reviewsApi
          .getMyReviews({ scope: "written", limit: 100 })
          .catch(() => ({ data: [] })),
      ]);

      const isReviewed = (reviewsRes.data ?? []).some((rev) => {
        const oid =
          typeof rev.orderId === "object" && rev.orderId
            ? rev.orderId._id
            : String(rev.orderId);
        return oid === orderId;
      });

      return {
        order: orderRes.data,
        isReviewed,
      };
    },
    {
      onError: (err) => {
        toast.error(err.message || "Failed to load order details");
      },
    }
  );

  const order = detail?.order ?? null;
  const isReviewed = Boolean(detail?.isReviewed);

  const handleMarkDelivered = async () => {
    if (!order) return;
    try {
      setMarkingDelivered(true);
      await ordersApi.updateStatus(order._id, "delivered");
      invalidateDashboardCache("user:orders");
      invalidateDashboardCache("seller:orders");
      invalidateDashboardCache("seller:purchases");
      invalidateDashboardCache("admin:orders");
      setDetail((prev) =>
        prev
          ? { ...prev, order: { ...prev.order, status: "delivered", orderStatus: "delivered" } }
          : prev
      );
      toast.success("Order marked as delivered! You can now leave a review.");
      await refetch({ force: true, silent: true });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to mark order as delivered"
      );
    } finally {
      setMarkingDelivered(false);
    }
  };

  const handleSubmitReview = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!order) return;
    if (!comment.trim()) {
      toast.error("Please enter a short review comment.");
      return;
    }

    try {
      setSubmittingReview(true);
      await reviewsApi.create({
        orderId: order._id,
        rating,
        comment: comment.trim(),
      });
      invalidateDashboardCache("user:orders");
      invalidateDashboardCache("user:reviews");
      invalidateDashboardCache("admin:reviews");
      setDetail((prev) => (prev ? { ...prev, isReviewed: true } : prev));
      setReviewModalOpen(false);
      setRating(5);
      setComment("");
      toast.success("Thank you! Your verified review has been posted.");
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setDetail((prev) => (prev ? { ...prev, isReviewed: true } : prev));
        setReviewModalOpen(false);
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

  if (isLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center rounded-xl border border-border bg-card">
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="rounded-xl border border-border bg-card p-10 text-center">
        <ShoppingBag className="mx-auto size-8 text-muted-foreground" />
        <h1 className="mt-3 text-base font-semibold text-foreground">
          Order not found
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          This order may not exist or you may not have access to view it.
        </p>
        <Link href="/dashboard/user/orders" className="mt-4 inline-block">
          <Button variant="outline" size="sm">
            Back to My Orders
          </Button>
        </Link>
      </div>
    );
  }

  const listing =
    typeof order.listingId === "object" && order.listingId
      ? order.listingId
      : null;
  const seller =
    typeof order.sellerId === "object" && order.sellerId ? order.sellerId : null;
  const currentStatus = order.orderStatus || order.status;
  const isPaid = order.paymentStatus === "paid";
  const isCancelledOrRefunded =
    currentStatus === "cancelled" || currentStatus === "refunded";
  const activeStepIndex = TIMELINE_STEPS.findIndex(
    (s) => s.key === currentStatus
  );

  return (
    <div className="space-y-4">
      {/* Top Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/dashboard/user/orders"
            className="mb-1 inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Back to My Orders
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-mono text-lg font-semibold tracking-tight text-foreground">
              Order #{order._id.slice(-8).toUpperCase()}
            </h1>
            <StatusBadge status={currentStatus} />
            <StatusBadge status={order.paymentStatus} />
          </div>
          <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
            Placed on {formatDate(order.createdAt, true)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {currentStatus === "shipped" && isPaid && (
            <Button
              size="sm"
              disabled={markingDelivered}
              onClick={() => void handleMarkDelivered()}
              className="h-8 bg-[#1b7a53] px-3 text-xs text-white hover:bg-[#145e40]"
            >
              {markingDelivered ? (
                <Loader2 className="mr-1.5 size-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="mr-1.5 size-3.5" />
              )}
              Mark as Delivered
            </Button>
          )}
          {isPaid && currentStatus === "delivered" && !isReviewed && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setRating(5);
                setComment("");
                setReviewModalOpen(true);
              }}
              className="h-8 px-3 text-xs"
            >
              <Star className="mr-1.5 size-3.5" />
              Leave a Review
            </Button>
          )}
          {isPaid && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => downloadBodloOrderReceipt(order)}
              className="h-8 px-3 text-xs"
            >
              <Download className="mr-1.5 size-3.5" />
              Download Receipt
            </Button>
          )}
          {isPaid && order.payment?.transactionId && (
            <Link
              href={`/payment/success?tranId=${encodeURIComponent(
                order.payment.transactionId
              )}&orderId=${encodeURIComponent(order._id)}`}
            >
              <Button variant="outline" size="sm" className="h-8 px-3 text-xs">
                <ReceiptText className="mr-1.5 size-3.5" />
                Printable View
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Order Timeline */}
      <section className="rounded-xl border border-border bg-card p-5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Order Timeline
        </h2>

        {isCancelledOrRefunded ? (
          <div className="mt-3 rounded-lg border border-rose-500/25 bg-rose-500/10 px-4 py-3 text-xs text-rose-700 dark:text-rose-300">
            This order has been marked as{" "}
            <strong className="capitalize">{currentStatus}</strong>. Contact
            support if you have questions about your payment or item.
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {TIMELINE_STEPS.map((step, idx) => {
              const completed =
                activeStepIndex !== -1 && idx <= activeStepIndex;
              const isCurrent = idx === activeStepIndex;
              return (
                <div key={step.key} className="space-y-1.5">
                  <div
                    className={cn(
                      "h-1.5 w-full rounded-full",
                      completed ? "bg-[#1b7a53]" : "bg-muted"
                    )}
                  />
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span
                      className={cn(
                        completed
                          ? "font-semibold text-foreground"
                          : "text-muted-foreground"
                      )}
                    >
                      {step.label}
                    </span>
                    {isCurrent && (
                      <span className="text-[10px] font-medium text-[#1b7a53] dark:text-emerald-400">
                        Current
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Listing & Payment Summary */}
        <section className="space-y-4 rounded-xl border border-border bg-card p-5 lg:col-span-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Item &amp; Payment
          </h2>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            {listing?.images?.[0] ? (
              <img
                src={listing.images[0]}
                alt={listing.title}
                className="size-24 shrink-0 rounded-lg border border-border object-cover"
              />
            ) : (
              <div className="grid size-24 shrink-0 place-items-center rounded-lg border border-border bg-muted text-muted-foreground">
                <ShoppingBag className="size-6" />
              </div>
            )}

            <div className="min-w-0 flex-1 space-y-1.5">
              {listing ? (
                <Link
                  href={`/listings/${listing._id}`}
                  className="text-base font-semibold text-foreground hover:underline"
                >
                  {listing.title}
                </Link>
              ) : (
                <p className="text-base font-semibold text-foreground">
                  Bodlo Item
                </p>
              )}
              <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                {listing?.condition && (
                  <span className="capitalize">
                    Condition: <strong className="text-foreground">{listing.condition}</strong>
                  </span>
                )}
                {listing?.location && (
                  <span>
                    Location: <strong className="text-foreground">{listing.location}</strong>
                  </span>
                )}
              </div>
              <p className="pt-1 text-xl font-bold tabular-nums text-foreground">
                {formatBDT(order.amount)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 border-t border-border pt-4 text-xs sm:grid-cols-2">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Payment Method
              </p>
              <p className="mt-0.5 font-medium text-foreground">
                SSLCommerz {order.payment?.cardType ? `(${order.payment.cardType})` : ""}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Transaction ID
              </p>
              <p className="mt-0.5 truncate font-mono font-medium text-foreground">
                {order.payment?.transactionId || "—"}
              </p>
            </div>
          </div>

          {isReviewed && (
            <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-300">
              You have already submitted a verified review for this order.{" "}
              <Link href="/dashboard/user/reviews" className="font-medium underline">
                View My Reviews
              </Link>
            </div>
          )}
        </section>

        {/* Seller & Shipping Details */}
        <section className="space-y-4 rounded-xl border border-border bg-card p-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Seller &amp; Delivery
          </h2>

          <div className="space-y-3 text-xs">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Seller
              </p>
              <p className="mt-0.5 font-semibold text-foreground">
                {seller?.businessName || seller?.name || "—"}
              </p>
              {seller?.businessName && seller?.name && (
                <p className="text-muted-foreground">{seller.name}</p>
              )}
              {seller?.phone && (
                <p className="tabular-nums text-muted-foreground">
                  {seller.phone}
                </p>
              )}
            </div>

            <div className="border-t border-border pt-3">
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Shipping Address
              </p>
              <p className="mt-0.5 leading-relaxed text-foreground">
                {order.shippingAddress || "—"}
              </p>
            </div>

            {order.phone && (
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  Buyer Phone
                </p>
                <p className="mt-0.5 tabular-nums text-foreground">
                  {order.phone}
                </p>
              </div>
            )}

            {order.notes && (
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  Order Notes
                </p>
                <p className="mt-0.5 leading-relaxed text-muted-foreground">
                  {order.notes}
                </p>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Review Modal */}
      {reviewModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => {
            if (!submittingReview) setReviewModalOpen(false);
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
                onClick={() => setReviewModalOpen(false)}
                className="rounded-lg p-1 text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              One verified review is allowed per delivered order.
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
                  htmlFor="order-review-comment"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  Comment
                </label>
                <textarea
                  id="order-review-comment"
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
                  onClick={() => setReviewModalOpen(false)}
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
    </div>
  );
}
