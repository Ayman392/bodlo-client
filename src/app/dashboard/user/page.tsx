"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Heart,
  Loader2,
  Package,
  RefreshCw,
  ShoppingBag,
  Star,
  Store,
  Truck,
  Wallet,
} from "lucide-react";
import { analyticsApi } from "@/lib/api";
import { formatBDT } from "@/lib/format";
import { cn } from "@/lib/utils";

interface RecentOrderListing {
  _id?: string;
  title?: string;
  images?: string[];
  price?: number;
}

interface RecentOrderSeller {
  _id?: string;
  name?: string;
  businessName?: string;
}

interface RecentOrder {
  _id: string;
  amount: number;
  status: string;
  paymentStatus: string;
  shippingAddress?: string;
  createdAt: string;
  listing?: RecentOrderListing;
  seller?: RecentOrderSeller;
}

interface RecentReview {
  _id: string;
  orderId: string;
  rating: number;
  comment?: string;
  createdAt: string;
  listing?: Pick<RecentOrderListing, "_id" | "title" | "images">;
  seller?: RecentOrderSeller;
}

interface UserAnalyticsData {
  totalOrders: number;
  totalSpent: number;
  pendingOrders: number;
  confirmedOrders: number;
  shippedOrders: number;
  deliveredOrders: number;
  wishlistCount: number;
  recentOrders: RecentOrder[];
  recentReviews: RecentReview[];
}

const EMPTY_ANALYTICS: UserAnalyticsData = {
  totalOrders: 0,
  totalSpent: 0,
  pendingOrders: 0,
  confirmedOrders: 0,
  shippedOrders: 0,
  deliveredOrders: 0,
  wishlistCount: 0,
  recentOrders: [],
  recentReviews: [],
};

function formatShortDate(value?: string): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatStatusLabel(value: string): string {
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function getOrderStatusClasses(status: string): string {
  switch (status) {
    case "delivered":
      return "bg-emerald-500/10 text-emerald-700 ring-emerald-500/20 dark:text-emerald-400";
    case "shipped":
      return "bg-sky-500/10 text-sky-700 ring-sky-500/20 dark:text-sky-400";
    case "confirmed":
      return "bg-indigo-500/10 text-indigo-700 ring-indigo-500/20 dark:text-indigo-400";
    case "cancelled":
    case "refunded":
      return "bg-rose-500/10 text-rose-700 ring-rose-500/20 dark:text-rose-400";
    case "pending":
    default:
      return "bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:text-amber-400";
  }
}

function getPaymentStatusClasses(paymentStatus: string): string {
  switch (paymentStatus) {
    case "paid":
    case "succeeded":
      return "bg-emerald-500/10 text-emerald-700 ring-emerald-500/20 dark:text-emerald-400";
    case "refund_required":
      return "bg-amber-500/15 text-amber-800 ring-amber-500/30 dark:text-amber-300";
    case "refunded":
      return "bg-zinc-500/10 text-zinc-700 ring-zinc-500/20 dark:text-zinc-300";
    case "failed":
      return "bg-rose-500/10 text-rose-700 ring-rose-500/20 dark:text-rose-400";
    case "unpaid":
    case "pending":
    default:
      return "bg-zinc-500/10 text-zinc-600 ring-zinc-500/20 dark:text-zinc-400";
  }
}

function ListingThumb({ src, alt }: { src?: string; alt: string }) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onError={() => setFailed(true)}
        className="size-12 shrink-0 rounded-lg border border-border object-cover"
      />
    );
  }

  return (
    <div className="flex size-12 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground">
      <Package className="size-5" />
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="h-7 w-48 animate-pulse rounded-md bg-muted" />
          <div className="h-4 w-72 animate-pulse rounded-md bg-muted" />
        </div>
        <div className="h-9 w-32 animate-pulse rounded-md bg-muted" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-28 animate-pulse rounded-xl border border-border bg-card p-5"
          />
        ))}
      </div>

      <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-20 animate-pulse rounded-xl border border-border bg-card"
          />
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-80 animate-pulse rounded-xl border border-border bg-card" />
        <div className="h-80 animate-pulse rounded-xl border border-border bg-card" />
      </div>
    </div>
  );
}

function resolveLegacyRedirect(tab: string | null): string | null {
  if (tab === "wishlist") return "/dashboard/user/wishlist";
  if (tab === "become-seller" || tab === "apply-seller") {
    return "/dashboard/user/become-seller";
  }
  if (tab === "orders") return "/dashboard/user/orders";
  return null;
}

function UserDashboardOverviewContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = resolveLegacyRedirect(searchParams.get("tab"));

  const [data, setData] = useState<UserAnalyticsData>(EMPTY_ANALYTICS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    if (redirectTarget) {
      router.replace(redirectTarget);
    }
  }, [redirectTarget, router]);

  useEffect(() => {
    if (redirectTarget) return;

    let cancelled = false;

    analyticsApi
      .getUserAnalytics()
      .then((res) => {
        if (cancelled) return;
        const raw = (res.data ?? {}) as unknown as Partial<UserAnalyticsData>;
        setData({
          totalOrders: Number(raw.totalOrders ?? 0),
          totalSpent: Number(raw.totalSpent ?? 0),
          pendingOrders: Number(raw.pendingOrders ?? 0),
          confirmedOrders: Number(raw.confirmedOrders ?? 0),
          shippedOrders: Number(raw.shippedOrders ?? 0),
          deliveredOrders: Number(raw.deliveredOrders ?? 0),
          wishlistCount: Number(raw.wishlistCount ?? 0),
          recentOrders: Array.isArray(raw.recentOrders) ? raw.recentOrders : [],
          recentReviews: Array.isArray(raw.recentReviews)
            ? raw.recentReviews
            : [],
        });
        setError(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const message =
          err instanceof Error
            ? err.message
            : "Could not load your dashboard overview.";
        setError(message);
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [redirectTarget, retryKey]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setRetryKey((k) => k + 1);
  };

  if (redirectTarget) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (loading) {
    return <OverviewSkeleton />;
  }

  if (error) {
    return (
      <div className="rounded-xl border border-dashed border-rose-500/30 bg-card p-8 text-center">
        <AlertCircle className="mx-auto size-8 text-rose-500" />
        <h2 className="mt-3 text-base font-semibold text-foreground">
          Failed to load dashboard overview
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{error}</p>
        <button
          type="button"
          onClick={handleRetry}
          className="mt-5 inline-flex h-9 cursor-pointer items-center gap-2 rounded-md bg-[#1b7a53] px-4 text-sm font-medium text-white transition-colors hover:bg-[#145e40]"
        >
          <RefreshCw className="size-4" />
          Try again
        </button>
      </div>
    );
  }

  const statCards = [
    {
      label: "Total Orders",
      value: data.totalOrders.toLocaleString("en-BD"),
      helper: "All orders placed on Bodlo",
      icon: ShoppingBag,
      href: "/dashboard/user/orders",
    },
    {
      label: "Total Amount Spent",
      value: formatBDT(data.totalSpent),
      helper: "Paid orders only",
      icon: Wallet,
      href: "/dashboard/user/orders",
    },
    {
      label: "Wishlist Items",
      value: data.wishlistCount.toLocaleString("en-BD"),
      helper: "Saved for later",
      icon: Heart,
      href: "/dashboard/user/wishlist",
    },
    {
      label: "Delivered Orders",
      value: data.deliveredOrders.toLocaleString("en-BD"),
      helper: "Ready for reviews",
      icon: CheckCircle2,
      href: "/dashboard/user/reviews",
    },
  ];

  const orderStatusBreakdown = [
    {
      label: "Pending",
      value: data.pendingOrders,
      icon: Clock,
      accent: "text-amber-600 dark:text-amber-400",
    },
    {
      label: "Confirmed",
      value: data.confirmedOrders,
      icon: ShoppingBag,
      accent: "text-indigo-600 dark:text-indigo-400",
    },
    {
      label: "Shipped",
      value: data.shippedOrders,
      icon: Truck,
      accent: "text-sky-600 dark:text-sky-400",
    },
    {
      label: "Delivered",
      value: data.deliveredOrders,
      icon: CheckCircle2,
      accent: "text-emerald-600 dark:text-emerald-400",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Buyer Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track your orders, spending, saved items, and recent seller reviews.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/listings"
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            Browse listings
          </Link>
          <Link
            href="/dashboard/user/become-seller"
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#1b7a53] px-3.5 text-sm font-medium text-white transition-colors hover:bg-[#145e40]"
          >
            <Store className="size-4" />
            Become a seller
          </Link>
        </div>
      </div>

      {/* Primary KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className="group rounded-xl border border-border bg-card p-5 transition-colors hover:border-[#1b7a53]/40"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-medium text-muted-foreground">
                  {card.label}
                </p>
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#1b7a53]/10 text-[#1b7a53] dark:text-emerald-400">
                  <Icon className="size-4" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-semibold tabular-nums text-foreground">
                {card.value}
              </p>
              <p className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
                <span>{card.helper}</span>
                <ArrowRight className="size-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
              </p>
            </Link>
          );
        })}
      </div>

      {/* Order Status Breakdown */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {orderStatusBreakdown.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3.5"
            >
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  {item.label}
                </p>
                <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">
                  {item.value.toLocaleString("en-BD")}
                </p>
              </div>
              <Icon className={cn("size-5", item.accent)} />
            </div>
          );
        })}
      </div>

      {/* Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Orders */}
        <section className="flex flex-col rounded-xl border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Recent Orders
              </h2>
              <p className="text-xs text-muted-foreground">
                Your latest 5 purchases
              </p>
            </div>
            <Link
              href="/dashboard/user/orders"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1b7a53] hover:underline dark:text-emerald-400"
            >
              View all
              <ArrowRight className="size-3.5" />
            </Link>
          </div>

          <div className="flex-1 divide-y divide-border">
            {data.recentOrders.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
                <ShoppingBag className="size-8 text-muted-foreground/60" />
                <p className="mt-3 text-sm font-medium text-foreground">
                  No orders yet
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Once you buy a listing, your orders will appear here.
                </p>
                <Link
                  href="/listings"
                  className="mt-4 inline-flex h-8 items-center rounded-md bg-[#1b7a53] px-3 text-xs font-medium text-white transition-colors hover:bg-[#145e40]"
                >
                  Explore listings
                </Link>
              </div>
            ) : (
              data.recentOrders.map((order) => {
                const title =
                  order.listing?.title || "Listing no longer available";
                const sellerName =
                  order.seller?.businessName || order.seller?.name || "Seller";

                return (
                  <div
                    key={order._id}
                    className="flex items-start justify-between gap-3 px-5 py-4 transition-colors hover:bg-muted/40"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <ListingThumb
                        src={order.listing?.images?.[0]}
                        alt={title}
                      />
                      <div className="min-w-0">
                        <Link
                          href={`/dashboard/user/orders/${order._id}`}
                          className="block truncate text-sm font-medium text-foreground hover:text-[#1b7a53] dark:hover:text-emerald-400"
                        >
                          {title}
                        </Link>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {sellerName} · {formatShortDate(order.createdAt)}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          <span
                            className={cn(
                              "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset",
                              getOrderStatusClasses(order.status)
                            )}
                          >
                            {formatStatusLabel(order.status)}
                          </span>
                          <span
                            className={cn(
                              "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset",
                              getPaymentStatusClasses(order.paymentStatus)
                            )}
                          >
                            {formatStatusLabel(order.paymentStatus)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="text-sm font-semibold tabular-nums text-foreground">
                        {formatBDT(order.amount)}
                      </p>
                      <Link
                        href={`/dashboard/user/orders/${order._id}`}
                        className="mt-1 inline-flex items-center gap-0.5 text-xs text-muted-foreground hover:text-foreground"
                      >
                        Details
                        <ArrowRight className="size-3" />
                      </Link>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Recent Reviews */}
        <section className="flex flex-col rounded-xl border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Recent Reviews
              </h2>
              <p className="text-xs text-muted-foreground">
                Feedback you have shared with sellers
              </p>
            </div>
            <Link
              href="/dashboard/user/reviews"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1b7a53] hover:underline dark:text-emerald-400"
            >
              View all
              <ArrowRight className="size-3.5" />
            </Link>
          </div>

          <div className="flex-1 divide-y divide-border">
            {data.recentReviews.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
                <Star className="size-8 text-muted-foreground/60" />
                <p className="mt-3 text-sm font-medium text-foreground">
                  No reviews submitted yet
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  After an order is delivered, leave a rating to help the Bodlo
                  community.
                </p>
                <Link
                  href="/dashboard/user/orders"
                  className="mt-4 inline-flex h-8 items-center rounded-md border border-border px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                >
                  Check delivered orders
                </Link>
              </div>
            ) : (
              data.recentReviews.map((review) => {
                const title =
                  review.listing?.title || "Listing no longer available";
                const sellerName =
                  review.seller?.businessName || review.seller?.name || "Seller";
                const rating = Math.max(
                  0,
                  Math.min(5, Math.round(review.rating || 0))
                );

                return (
                  <div
                    key={review._id}
                    className="flex items-start gap-3 px-5 py-4 transition-colors hover:bg-muted/40"
                  >
                    <ListingThumb
                      src={review.listing?.images?.[0]}
                      alt={title}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Link
                          href={`/dashboard/user/orders/${review.orderId}`}
                          className="truncate text-sm font-medium text-foreground hover:text-[#1b7a53] dark:hover:text-emerald-400"
                        >
                          {title}
                        </Link>
                        <div
                          className="flex items-center gap-0.5"
                          aria-label={`${rating} out of 5 stars`}
                        >
                          {Array.from({ length: 5 }).map((_, idx) => (
                            <Star
                              key={idx}
                              className={cn(
                                "size-3.5",
                                idx < rating
                                  ? "fill-amber-400 text-amber-400"
                                  : "text-zinc-300 dark:text-zinc-700"
                              )}
                            />
                          ))}
                        </div>
                      </div>

                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {sellerName} · {formatShortDate(review.createdAt)}
                      </p>

                      {review.comment && (
                        <p className="mt-1.5 line-clamp-2 text-sm text-foreground/90">
                          {review.comment}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export default function UserDashboardIndexPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <UserDashboardOverviewContent />
    </Suspense>
  );
}
