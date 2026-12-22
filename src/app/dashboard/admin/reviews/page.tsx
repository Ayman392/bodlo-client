"use client";

import { Loader2, Star } from "lucide-react";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog";
import { useDashboardAnimations } from "@/components/dashboard/DashboardMotion";
import {
  TableEmptyState,
  TableToolbar,
} from "@/components/dashboard/TablePrimitives";
import { ProtectedRoute } from "@/components/shared/RoleGuard";
import { Button } from "@/components/ui/button";
import { adminApi } from "@/lib/api";
import {
  invalidateDashboardCache,
  useCachedDashboardData,
} from "@/lib/dashboardCache";
import { formatDate } from "@/lib/format";
import type { Review } from "@/types/marketplace";

function AdminReviewsContent() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [search, setSearch] = useState("");
  const [ratingFilter, setRatingFilter] = useState("all");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [deleteTarget, setDeleteTarget] = useState<Review | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const {
    data: reviewsData,
    setData: setReviews,
    isLoading: loading,
  } = useCachedDashboardData<Review[]>(
    "admin:reviews",
    () => adminApi.getReviews({ limit: 200 }).then((res) => res.data ?? []),
    {
      onError: (err) => {
        toast.error(err.message || "Failed to load reviews");
      },
    }
  );
  const reviews = useMemo(() => reviewsData ?? [], [reviewsData]);

  const ratingOptions = useMemo(() => {
    const counts = { r5: 0, r4: 0, r3: 0, low: 0 };
    for (const review of reviews) {
      if (review.rating >= 5) counts.r5 += 1;
      else if (review.rating === 4) counts.r4 += 1;
      else if (review.rating === 3) counts.r3 += 1;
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
    return reviews.filter((review) => {
      if (ratingFilter === "5" && review.rating !== 5) return false;
      if (ratingFilter === "4" && review.rating !== 4) return false;
      if (ratingFilter === "3" && review.rating !== 3) return false;
      if (ratingFilter === "low" && review.rating > 2) return false;

      if (!q) return true;

      const reviewer =
        typeof review.reviewerId === "object" && review.reviewerId
          ? review.reviewerId
          : null;
      const seller =
        typeof review.sellerId === "object" && review.sellerId
          ? review.sellerId
          : null;
      const listing =
        typeof review.listingId === "object" && review.listingId
          ? review.listingId
          : null;

      return (
        (reviewer?.name || "").toLowerCase().includes(q) ||
        (reviewer?.email || "").toLowerCase().includes(q) ||
        (seller?.businessName || seller?.name || "").toLowerCase().includes(q) ||
        (listing?.title || "").toLowerCase().includes(q) ||
        (review.comment || "").toLowerCase().includes(q)
      );
    });
  }, [reviews, search, ratingFilter]);

  useDashboardAnimations(containerRef, [
    loading,
    ratingFilter,
    filteredReviews.length,
  ]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    const prevReviews = reviews;

    setDeleteTarget(null);
    setBusyId(target._id);
    setReviews((prev) => (prev ?? []).filter((r) => r._id !== target._id));

    try {
      await adminApi.deleteReview(target._id);
      invalidateDashboardCache("admin:analytics");
      toast.success("Review deleted.");
    } catch (err) {
      setReviews(prevReviews);
      toast.error(
        err instanceof Error ? err.message : "Failed to delete review"
      );
    } finally {
      setBusyId(null);
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const isFiltered = Boolean(search.trim() || ratingFilter !== "all");

  return (
    <div ref={containerRef} className="space-y-4">
      <div data-animate-enter>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Reviews
        </h1>
        <p className="text-xs text-muted-foreground">
          Moderate verified buyer reviews and remove abusive or fraudulent
          feedback.
        </p>
      </div>

      <TableToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by reviewer, seller, listing, or comment..."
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
              title={isFiltered ? "No matching reviews" : "No reviews yet"}
              description={
                isFiltered
                  ? "No reviews match your current search or rating filter."
                  : "Verified buyer reviews will appear here once submitted."
              }
              isFiltered={isFiltered}
              onResetFilters={() => {
                setSearch("");
                setRatingFilter("all");
              }}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-sm">
                <thead className="border-b border-border bg-muted/50 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2.5">Reviewer</th>
                    <th className="px-4 py-2.5">Listing & Seller</th>
                    <th className="px-4 py-2.5">Rating</th>
                    <th className="px-4 py-2.5">Comment</th>
                    <th className="px-4 py-2.5">Date</th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredReviews.map((review) => {
                    const reviewer =
                      typeof review.reviewerId === "object" && review.reviewerId
                        ? review.reviewerId
                        : null;
                    const seller =
                      typeof review.sellerId === "object" && review.sellerId
                        ? review.sellerId
                        : null;
                    const listing =
                      typeof review.listingId === "object" && review.listingId
                        ? review.listingId
                        : null;

                    const comment = (review.comment || "").trim();
                    const isLong = comment.length > 120;
                    const isExpanded = Boolean(expandedIds[review._id]);
                    const isBusy = busyId === review._id;

                    return (
                      <tr
                        key={review._id}
                        className="align-top transition-colors hover:bg-muted/40"
                      >
                        <td className="px-4 py-3">
                          <p className="max-w-[160px] truncate text-xs font-medium text-foreground">
                            {reviewer?.name || "—"}
                          </p>
                          {reviewer?.email && (
                            <p className="max-w-[160px] truncate text-[11px] text-muted-foreground">
                              {reviewer.email}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {listing ? (
                            <Link
                              href={`/listings/${listing._id}`}
                              className="block max-w-[200px] truncate text-xs font-medium text-foreground hover:underline"
                            >
                              {listing.title}
                            </Link>
                          ) : (
                            <p className="text-xs text-muted-foreground">—</p>
                          )}
                          <p className="max-w-[200px] truncate text-[11px] text-muted-foreground">
                            {seller?.businessName || seller?.name || "—"}
                          </p>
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
                        <td className="max-w-[320px] px-4 py-3 text-xs leading-relaxed text-foreground">
                          {comment ? (
                            <div>
                              <p className={isExpanded ? "" : "line-clamp-2"}>
                                {comment}
                              </p>
                              {isLong && (
                                <button
                                  type="button"
                                  onClick={() => toggleExpand(review._id)}
                                  className="mt-1 text-[11px] font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                                >
                                  {isExpanded ? "Show less" : "Show more"}
                                </button>
                              )}
                            </div>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs tabular-nums text-muted-foreground">
                          {formatDate(review.createdAt)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => setDeleteTarget(review)}
                            className="h-7 px-2.5 text-xs text-rose-600 hover:bg-rose-500/10 hover:text-rose-700 dark:text-rose-400"
                          >
                            Delete
                          </Button>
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
        open={Boolean(deleteTarget)}
        title="Delete this review?"
        description="This action permanently removes the review from the seller's profile and marketplace ratings. It cannot be undone."
        confirmLabel="Delete Review"
        variant="destructive"
        loading={Boolean(deleteTarget && busyId === deleteTarget._id)}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export default function AdminReviewsPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminReviewsContent />
    </ProtectedRoute>
  );
}
