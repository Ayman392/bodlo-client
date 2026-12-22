"use client";

import {
  Eye,
  Loader2,
  Package,
  Plus,
  ShoppingBag,
  Star,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import {
  AnimatedCounter,
  useDashboardAnimations,
} from "@/components/dashboard/DashboardMotion";
import { ProtectedRoute } from "@/components/shared/RoleGuard";
import { Button } from "@/components/ui/button";
import { analyticsApi } from "@/lib/api";
import { formatBDT, getStatusBadgeColor } from "@/lib/format";
import { cn } from "@/lib/utils";

interface SellerAnalyticsData {
  overview?: {
    totalRevenue?: number;
    totalOrders?: number;
    deliveredOrders?: number;
    activeListings?: number;
    soldListings?: number;
    pendingListings?: number;
    averageRating?: number;
    totalReviews?: number;
  };
  totalListings?: number;
  salesRevenue?: number;
  ordersReceived?: number;
  deliveredOrders?: number;
  averageRating?: number;
  totalReviews?: number;
  monthlyRevenue?: Array<{ period: string; revenue: number; orders: number }>;
  monthlyRevenueTrend?: Array<{ period: string; revenue: number; orders: number }>;
  orderStatusBreakdown?: Array<{ status: string; count: number }>;
  topListings?: Array<{
    _id: string;
    title: string;
    price: number;
    views: number;
    status: string;
    images?: string[];
  }>;
}

function SellerAnalyticsContent() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [data, setData] = useState<SellerAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useDashboardAnimations(containerRef, [loading, Boolean(data)]);

  useEffect(() => {
    analyticsApi
      .getSellerAnalytics()
      .then((res) => setData(res.data as SellerAnalyticsData))
      .catch((err) => {
        toast.error(
          err instanceof Error ? err.message : "Failed to load seller analytics"
        );
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const overview = data?.overview;
  const totalRevenue = overview?.totalRevenue ?? data?.salesRevenue ?? 0;
  const totalOrders = overview?.totalOrders ?? data?.ordersReceived ?? 0;
  const deliveredOrders =
    overview?.deliveredOrders ?? data?.deliveredOrders ?? 0;
  const activeListings = overview?.activeListings ?? 0;
  const pendingListings = overview?.pendingListings ?? 0;
  const soldListings = overview?.soldListings ?? 0;
  const averageRating = overview?.averageRating ?? data?.averageRating ?? 0;
  const totalReviews = overview?.totalReviews ?? data?.totalReviews ?? 0;

  const revenueSeries =
    data?.monthlyRevenue && data.monthlyRevenue.length > 0
      ? data.monthlyRevenue
      : data?.monthlyRevenueTrend ?? [];
  const statusSeries = data?.orderStatusBreakdown ?? [];
  const topListings = data?.topListings ?? [];

  const totalListingsCount =
    data?.totalListings ?? activeListings + pendingListings + soldListings;

  return (
    <div ref={containerRef} className="space-y-4">
      <div
        data-animate-enter
        className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between"
      >
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Seller Analytics
          </h1>
          <p className="text-xs text-muted-foreground">
            Live revenue, orders, ratings, and listing performance powered by
            MongoDB aggregations.
          </p>
        </div>
        <Link href="/dashboard/seller/listings/new">
          <Button className="bg-[#1b7a53] text-white hover:bg-[#145e40]">
            <Plus className="mr-1.5 size-4" />
            Create Listing
          </Button>
        </Link>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div
          data-animate-enter
          className="rounded-2xl border border-border bg-background p-4"
        >
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Total Revenue</span>
            <TrendingUp className="size-4 text-[#1b7a53]" />
          </div>
          <p className="mt-1 text-xl font-bold text-foreground">
            <AnimatedCounter value={totalRevenue} format="bdt" />
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Server-verified BDT payouts
          </p>
        </div>

        <div
          data-animate-enter
          className="rounded-2xl border border-border bg-background p-4"
        >
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Orders Received</span>
            <ShoppingBag className="size-4" />
          </div>
          <p className="mt-1 text-xl font-bold text-foreground">
            <AnimatedCounter value={totalOrders} />
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {deliveredOrders} delivered
          </p>
        </div>

        <div
          data-animate-enter
          className="rounded-2xl border border-border bg-background p-4"
        >
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Listings</span>
            <Package className="size-4" />
          </div>
          <p className="mt-1 text-xl font-bold text-foreground">
            <AnimatedCounter value={totalListingsCount} />
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {activeListings} active • {pendingListings} pending • {soldListings}{" "}
            sold
          </p>
        </div>

        <div
          data-animate-enter
          className="rounded-2xl border border-border bg-background p-4"
        >
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Average Rating</span>
            <Star className="size-4 text-amber-500" />
          </div>
          <p className="mt-1 text-xl font-bold text-foreground">
            {averageRating > 0 ? (
              <AnimatedCounter value={averageRating} format="decimal" />
            ) : (
              "New"
            )}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {totalReviews} verified review{totalReviews === 1 ? "" : "s"}
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div
          data-animate-enter
          className="rounded-2xl border border-border bg-background p-4"
        >
          <h2 className="text-sm font-semibold text-foreground">
            Monthly Revenue (BDT)
          </h2>
          <p className="text-xs text-muted-foreground">
            Paid sales across recent months
          </p>
          <div data-animate-line className="mt-2.5 h-[185px] w-full">
            {revenueSeries.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                No paid revenue data yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueSeries}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={(value) => [
                      formatBDT(Number(Array.isArray(value) ? value[0] : value ?? 0)),
                      "Revenue",
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#1b7a53"
                    fill="#1b7a53"
                    fillOpacity={0.18}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div
          data-animate-enter
          className="rounded-2xl border border-border bg-background p-4"
        >
          <h2 className="text-sm font-semibold text-foreground">
            Order Status Breakdown
          </h2>
          <p className="text-xs text-muted-foreground">
            Distribution of incoming seller orders
          </p>
          <div data-animate-bar className="mt-2.5 h-[160px] w-full">
            {statusSeries.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                No orders yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusSeries}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#1b7a53" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Top Listings */}
      <div
        data-animate-enter
        className="rounded-2xl border border-border bg-background p-4"
      >
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Top Listings by Views
            </h2>
            <p className="text-xs text-muted-foreground">
              Your most-viewed items on Bodlo
            </p>
          </div>
          <Link
            href="/dashboard/seller/listings"
            className="text-xs font-medium text-[#1b7a53] hover:underline"
          >
            Manage all
          </Link>
        </div>

        {topListings.length === 0 ? (
          <p className="py-5 text-center text-xs text-muted-foreground">
            You haven&apos;t created any listings yet.
          </p>
        ) : (
          <div className="divide-y divide-border">
            {topListings.map((item) => (
              <div
                key={item._id}
                className="flex items-center justify-between gap-4 py-2 first:pt-0 last:pb-0"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {item.images?.[0] ? (
                    <img
                      src={item.images[0]}
                      alt={item.title}
                      className="size-11 shrink-0 rounded-lg border border-border object-cover"
                    />
                  ) : (
                    <div className="grid size-11 shrink-0 place-items-center rounded-lg border border-border bg-muted text-muted-foreground">
                      <Package className="size-4" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <Link
                      href={`/listings/${item._id}`}
                      className="block truncate text-sm font-medium text-foreground hover:underline"
                    >
                      {item.title}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {formatBDT(item.price)}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <Eye className="size-3.5" />
                    {item.views}
                  </span>
                  <span
                    className={cn(
                      "rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase",
                      getStatusBadgeColor(item.status)
                    )}
                  >
                    {item.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function SellerDashboardPage() {
  return (
    <ProtectedRoute requireApprovedSeller>
      <SellerAnalyticsContent />
    </ProtectedRoute>
  );
}
