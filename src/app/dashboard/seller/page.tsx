"use client";

import {
  Eye,
  Loader2,
  Package,
  Plus,
  ShoppingBag,
  Star,
  TrendingUp,
  Truck,
} from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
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
import {
  StatusBadge,
  TableEmptyState,
} from "@/components/dashboard/TablePrimitives";
import { ProtectedRoute } from "@/components/shared/RoleGuard";
import { Button } from "@/components/ui/button";
import { analyticsApi } from "@/lib/api";
import { useCachedDashboardData } from "@/lib/dashboardCache";
import { formatBDT, formatDate, getStatusBadgeColor } from "@/lib/format";
import { cn } from "@/lib/utils";

interface SellerAnalyticsData {
  overview?: {
    totalRevenue?: number;
    totalOrders?: number;
    pendingShipments?: number;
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
  pendingShipments?: number;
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
  recentOrders?: Array<{
    _id: string;
    listingId?: string;
    listingTitle?: string;
    buyerName?: string;
    amount: number;
    paymentStatus: string;
    status: string;
    createdAt: string;
  }>;
}

function SellerAnalyticsContent() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { data, isLoading: loading } = useCachedDashboardData<SellerAnalyticsData>(
    "seller:analytics",
    () =>
      analyticsApi
        .getSellerAnalytics()
        .then((res) => res.data as SellerAnalyticsData),
    {
      onError: (err) => {
        toast.error(err.message || "Failed to load seller analytics");
      },
    }
  );

  useDashboardAnimations(containerRef, [loading, Boolean(data)]);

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
  const pendingShipments =
    overview?.pendingShipments ?? data?.pendingShipments ?? 0;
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
  const recentOrders = data?.recentOrders ?? [];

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
        <Link href="/dashboard/seller/listings/create">
          <Button className="bg-[#1b7a53] text-white hover:bg-[#145e40]">
            <Plus className="mr-1.5 size-4" />
            Create Listing
          </Button>
        </Link>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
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
            <span className="text-xs font-medium">Pending Shipments</span>
            <Truck className="size-4 text-amber-500" />
          </div>
          <p className="mt-1 text-xl font-bold text-foreground">
            <AnimatedCounter value={pendingShipments} />
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {pendingShipments > 0
              ? "Paid orders awaiting dispatch"
              : "All paid orders shipped"}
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

      {/* Recent Orders */}
      <div
        data-animate-enter
        className="rounded-2xl border border-border bg-background p-4"
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Recent Orders
            </h2>
            <p className="text-xs text-muted-foreground">
              Latest 5 orders placed on your listings
            </p>
          </div>
          <Link
            href="/dashboard/seller/sales"
            className="shrink-0 text-xs font-medium text-[#1b7a53] hover:underline"
          >
            View all
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <TableEmptyState
            icon={<ShoppingBag className="size-5" />}
            title="No recent orders yet"
            description="Orders placed on your listings will appear here."
          />
        ) : (
          <>
            {/* Desktop / tablet table */}
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="py-2 pr-3 font-medium">Listing</th>
                    <th className="px-3 py-2 font-medium">Buyer</th>
                    <th className="px-3 py-2 font-medium">Amount</th>
                    <th className="px-3 py-2 font-medium">Payment</th>
                    <th className="px-3 py-2 font-medium">Status</th>
                    <th className="py-2 pl-3 text-right font-medium">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {recentOrders.map((order) => (
                    <tr key={order._id}>
                      <td className="max-w-[220px] py-2.5 pr-3">
                        {order.listingId ? (
                          <Link
                            href={`/listings/${order.listingId}`}
                            className="block truncate text-sm font-medium text-foreground hover:underline"
                          >
                            {order.listingTitle || "Untitled Listing"}
                          </Link>
                        ) : (
                          <span className="block truncate text-sm font-medium text-foreground">
                            {order.listingTitle || "Untitled Listing"}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-muted-foreground">
                        {order.buyerName || "Unknown Buyer"}
                      </td>
                      <td className="px-3 py-2.5 font-medium tabular-nums text-foreground">
                        {formatBDT(order.amount)}
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusBadge status={order.paymentStatus} />
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="whitespace-nowrap py-2.5 pl-3 text-right text-muted-foreground">
                        {formatDate(order.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile stacked cards */}
            <div className="divide-y divide-border sm:hidden">
              {recentOrders.map((order) => (
                <div key={order._id} className="space-y-2 py-3 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      {order.listingId ? (
                        <Link
                          href={`/listings/${order.listingId}`}
                          className="block truncate text-sm font-medium text-foreground hover:underline"
                        >
                          {order.listingTitle || "Untitled Listing"}
                        </Link>
                      ) : (
                        <p className="truncate text-sm font-medium text-foreground">
                          {order.listingTitle || "Untitled Listing"}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        {order.buyerName || "Unknown Buyer"} •{" "}
                        {formatDate(order.createdAt)}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground">
                      {formatBDT(order.amount)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge
                      status={order.paymentStatus}
                      label={`Payment: ${order.paymentStatus}`}
                    />
                    <StatusBadge status={order.status} />
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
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
