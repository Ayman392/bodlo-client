"use client";

import { Loader2, Star, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useRef, useState, type SyntheticEvent } from "react";
import { toast } from "sonner";
import { useDashboardAnimations } from "@/components/dashboard/DashboardMotion";
import {
  TableEmptyState,
  TableToolbar,
} from "@/components/dashboard/TablePrimitives";
import { Button } from "@/components/ui/button";
import { ApiError, ordersApi, reviewsApi } from "@/lib/api";
import {
  invalidateDashboardCache,
  useCachedDashboardData,
} from "@/lib/dashboardCache";
import { formatBDT, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Order, Review } from "@/types/marketplace";

interface UserReviewsCacheData {
  reviews: Review[];
  deliveredOrders: Order[];
}

export default function UserReviewsPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [search, setSearch] = useState("");
  const [ratingFilter, setRatingFilter] = useState("all");

  // Modal state for unreviewed delivered orders
  const [reviewOrder, setReviewOrder] = useState<Order | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const {
    data: payload,
    isLoading: loading,
    refetch,
  } = useCachedDashboardData<UserReviewsCacheData>(
    "user:reviews",
    async () => {
      const [reviewsRes, ordersRes] = await Promise.all([
        reviewsApi.getMyReviews({ scope: "written", limit: 100 }),
        ordersApi
          .getBuyerOrders({ limit: 100 })
          .catch(() => ({ data: [] as Order[] })),
      ]);

      return {
        reviews: reviewsRes.data ?? [],
        deliveredOrders: (ordersRes.data ?? []).filter(
          (o) =>
            o.paymentStatus === "paid" &&
            (o.orderStatus || o.status) === "delivered"
        ),
      };
    },
    {
      onError: (err) => {
        toast.error(err.message || "Failed to load your reviews");
      },
    }
  );

  const reviews = useMemo(() => payload?.reviews ?? [], [payload]);
  const reviewedOrderIds = useMemo(() => {
    const ids = new Set<string>();
    for (const r of reviews) {
      const oid =
        typeof r.orderId === "object" && r.orderId
          ? r.orderId._id
          : String(r.orderId);
      if (oid) ids.add(oid);
    }
    return ids;
  }, [reviews]);

  const unreviewedOrders = useMemo(
    () =>
      (payload?.deliveredOrders ?? []).filter(
        (order) => !reviewedOrderIds.has(order._id)
      ),
    [payload, reviewedOrderIds]
  );

  const ratingOptions = useMemo(() => {
    const counts = { r5: 0, r4: 0, r3: 0, low: 0 };
    for (const rev of reviews) {
      if (rev.rating >= 5) counts.r5 += 1;
      else if (rev.rating === 4) counts.r4 += 1;
      else if (rev.rating === 3) counts.r3 += 1;
      else counts.low += 1;
    }
    return [
      { label: "All", value: "all", count: reviews.length },
      { label: "5★", value: "5", count: counts.r5 },
      { label: "4★", value: "4", count: counts.r4 },
      { label: "3★", value: "3", count: counts.r3 },
      { label: "1–2★", value: "low", count: counts.low },
    ];
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reviews.filter((rev) => {
      if (ratingFilter === "5" && rev.rating !== 5) return false;
      if (ratingFilter === "4" && rev.rating !== 4) return false;
      if (ratingFilter === "3" && rev.rating !== 3) return false;
      if (ratingFilter === "low" && rev.rating > 2) return false;
      if (!q) return true;
      const listing =
        typeof rev.listingId === "object" && rev.listingId
          ? rev.listingId.title
          : "";
      const seller =
        typeof rev.sellerId === "object" && rev.sellerId
          ? rev.sellerId.businessName || rev.sellerId.name
          : "";
      return (
        listing.toLowerCase().includes(q) ||
        seller.toLowerCase().includes(q) ||
        (rev.comment || "").toLowerCase().includes(q)
      );
    });
  }, [reviews, search, ratingFilter]);

  useDashboardAnimations(containerRef, [
    loading,
    ratingFilter,
    filteredReviews.length,
  ]);

  const handleSubmitReview = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!reviewOrder) return;
    if (!comment.trim()) {
      toast.error("Please enter a comment before submitting.");
      return;
    }

    try {
      setSubmitting(true);
      await reviewsApi.create({
        orderId: reviewOrder._id,
        rating,
        comment: comment.trim(),
      });
      invalidateDashboardCache("user:reviews");
      invalidateDashboardCache("user:orders");
      invalidateDashboardCache("admin:reviews");
      invalidateDashboardCache(`user:order:${reviewOrder._id}`);
      toast.success("Verified review submitted!");
      setReviewOrder(null);
      setRating(5);
      setComment("");
      await refetch({ force: true, silent: true });
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setReviewOrder(null);
        toast.info("This order has already been reviewed.");
        await refetch({ force: true, silent: true });
      } else {
        toast.error(
          err instanceof Error ? err.message : "Failed to submit review"
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const isFiltered = Boolean(search.trim() || ratingFilter !== "all");

  return (
    <div ref={containerRef} className="space-y-4">
      <div data-animate-enter>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          My Reviews
        </h1>
        <p className="text-xs text-muted-foreground">
          Reviews are verified and limited to one review per delivered order.
        </p>
      </div>

      {/* Pending delivered orders eligible for review */}
      {!loading && unreviewedOrders.length > 0 && (
        <section
          data-animate-enter
          className="rounded-xl border border-border bg-card p-4"
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Ready to Review
            </h2>
            <span className="rounded-md border border-border bg-muted/60 px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-foreground">
              {unreviewedOrders.length}
            </span>
          </div>
          <div className="divide-y divide-border">
            {unreviewedOrders.map((order) => {
              const listing =
                typeof order.listingId === "object" && order.listingId
                  ? order.listingId
                  : null;
              return (
                <div
                  key={order._id}
                  className="flex flex-col gap-2 py-2.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {listing?.title || "Delivered Order"}
                    </p>
                    <p className="text-xs tabular-nums text-muted-foreground">
                      <span className="font-mono">
                        #{order._id.slice(-8).toUpperCase()}
                      </span>{" "}
                      · {formatBDT(order.amount)} · {formatDate(order.createdAt)}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => {
                      setReviewOrder(order);
                      setRating(5);
                      setComment("");
                    }}
                    className="h-8 shrink-0 bg-[#1b7a53] px-3 text-xs text-white hover:bg-[#145e40]"
                  >
                    <Star className="mr-1.5 size-3.5" />
                    Leave a Review
                  </Button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <TableToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by listing, seller, or comment..."
        statusOptions={ratingOptions}
        activeStatus={ratingFilter}
        onStatusChange={setRatingFilter}
        shownCount={filteredReviews.length}
        totalCount={reviews.length}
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
          {filteredReviews.length === 0 ? (
            <TableEmptyState
              icon={<Star className="size-5" />}
              title={isFiltered ? "No matching reviews" : "No reviews submitted yet"}
              description={
                isFiltered
                  ? "No reviews match your search or rating filter."
                  : "Once an order is delivered, you can leave one verified review here."
              }
              isFiltered={isFiltered}
              onResetFilters={() => {
                setSearch("");
                setRatingFilter("all");
              }}
              action={
                !isFiltered ? (
                  <Link href="/dashboard/user/orders">
                    <Button variant="outline" size="sm">
                      View My Orders
                    </Button>
                  </Link>
                ) : undefined
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="border-b border-border bg-muted/50 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2.5">Listing</th>
                    <th className="px-4 py-2.5">Seller</th>
                    <th className="px-4 py-2.5">Rating</th>
                    <th className="px-4 py-2.5">Comment</th>
                    <th className="px-4 py-2.5">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredReviews.map((review) => {
                    const listing =
                      typeof review.listingId === "object" && review.listingId
                        ? review.listingId
                        : null;
                    const seller =
                      typeof review.sellerId === "object" && review.sellerId
                        ? review.sellerId
                        : null;
                    return (
                      <tr
                        key={review._id}
                        className="align-top transition-colors hover:bg-muted/40"
                      >
                        <td className="px-4 py-3">
                          {listing ? (
                            <Link
                              href={`/listings/${listing._id}`}
                              className="block max-w-[200px] truncate text-xs font-medium text-foreground hover:underline"
                            >
                              {listing.title}
                            </Link>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          <span className="block max-w-[160px] truncate font-medium text-foreground">
                            {seller?.businessName || seller?.name || "—"}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <span className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-0.5 text-xs font-medium tabular-nums text-foreground">
                            {review.rating.toFixed(1)}
                            <Star
                              aria-hidden="true"
                              className="size-3 fill-amber-500 text-amber-500"
                            />
                          </span>
                        </td>
                        <td className="max-w-[340px] px-4 py-3 text-xs leading-relaxed text-foreground">
                          {review.comment || "—"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs tabular-nums text-muted-foreground">
                          {formatDate(review.createdAt)}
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

      {/* Review Modal */}
      {reviewOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => {
            if (!submitting) setReviewOrder(null);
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
                disabled={submitting}
                onClick={() => setReviewOrder(null)}
                className="rounded-lg p-1 text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Only delivered orders can be reviewed (one review per order).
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
                  htmlFor="user-review-comment"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  Comment
                </label>
                <textarea
                  id="user-review-comment"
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
                  disabled={submitting}
                  onClick={() => setReviewOrder(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={submitting}
                  className="bg-[#1b7a53] text-white hover:bg-[#145e40]"
                >
                  {submitting ? (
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
