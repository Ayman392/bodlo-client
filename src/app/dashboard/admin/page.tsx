"use client";

import {
  FolderKanban,
  Loader2,
  Package,
  ShieldCheck,
  Store,
  TrendingUp,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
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
import { analyticsApi } from "@/lib/api";
import { useCachedDashboardData } from "@/lib/dashboardCache";
import { formatBDT } from "@/lib/format";

interface AdminAnalyticsData {
  overview?: {
    totalGMV?: number;
    totalUsers?: number;
    totalSellers?: number;
    pendingSellerApplications?: number;
    totalListings?: number;
    pendingListings?: number;
    approvedListings?: number;
    soldListings?: number;
    totalOrders?: number;
  };
  totalUsers?: number;
  totalRevenue?: number;
  totalOrders?: number;
  totalListings?: number;
  monthlyRevenue?: Array<{ period: string; revenue: number; orders: number }>;
  monthlyListingTrends?: Array<{
    period: string;
    listings: number;
    year?: number;
    month?: number;
  }>;
  monthlyOrderTrends?: Array<{ period: string; revenue: number; orders: number }>;
  categoryDistribution?: Array<{ name: string; listingCount: number }>;
  popularCategories?: Array<{ name: string; listingCount: number }>;
  orderStatusBreakdown?: Array<{ status: string; count: number }>;
  topSellers?: Array<{
    sellerId: string;
    name?: string;
    businessName?: string;
    location?: string;
    orderCount: number;
    totalSales: number;
  }>;
  sellerApplications?: {
    pendingCount?: number;
    byStatus?: Array<{ status: string; count: number }>;
    approvalTrends?: Array<{
      period: string;
      year?: number;
      month?: number;
      total: number;
      approved: number;
      rejected: number;
      pending: number;
    }>;
  };
  sellerApplicationApprovalTrends?: Array<{
    period: string;
    year?: number;
    month?: number;
    total: number;
    approved: number;
    rejected: number;
    pending: number;
  }>;
}

function AdminAnalyticsContent() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { data, isLoading: loading } = useCachedDashboardData<AdminAnalyticsData>(
    "admin:analytics",
    () => analyticsApi.getAdminAnalytics().then((res) => res.data as AdminAnalyticsData),
    {
      onError: (err) => {
        toast.error(err.message || "Failed to load admin analytics");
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

  const ov = data?.overview;
  const totalGMV = ov?.totalGMV ?? data?.totalRevenue ?? 0;
  const totalUsers = ov?.totalUsers ?? data?.totalUsers ?? 0;
  const totalSellers = ov?.totalSellers ?? 0;
  const pendingSellers =
    data?.sellerApplications?.pendingCount ?? ov?.pendingSellerApplications ?? 0;
  const pendingListings = ov?.pendingListings ?? 0;
  const totalOrders = ov?.totalOrders ?? data?.totalOrders ?? 0;

  const revenueSeries =
    data?.monthlyRevenue && data.monthlyRevenue.length > 0
      ? data.monthlyRevenue
      : data?.monthlyOrderTrends ?? [];
  const listingTrendsSeries = data?.monthlyListingTrends ?? [];
  const orderTrendsSeries = data?.monthlyOrderTrends ?? [];
  const categorySeries =
    data?.categoryDistribution && data.categoryDistribution.length > 0
      ? data.categoryDistribution
      : data?.popularCategories ?? [];
  const statusSeries = data?.orderStatusBreakdown ?? [];
  const topSellers = data?.topSellers ?? [];
  const approvalTrendsSeries =
    data?.sellerApplications?.approvalTrends ??
    data?.sellerApplicationApprovalTrends ??
    [];

  const totalListingsCount = ov?.totalListings ?? data?.totalListings ?? 0;

  return (
    <div ref={containerRef} className="space-y-4">
      <div
        data-animate-enter
        className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between"
      >
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Admin Analytics
          </h1>
          <p className="text-xs text-muted-foreground">
            Platform-wide GMV, moderation queues, category distribution, and top
            sellers.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <Link
            href="/dashboard/admin/sellers"
            className="rounded-lg border border-border px-3 py-1.5 font-medium hover:bg-muted"
          >
            {pendingSellers} Pending Sellers
          </Link>
          <Link
            href="/dashboard/admin/listings"
            className="rounded-lg border border-border px-3 py-1.5 font-medium hover:bg-muted"
          >
            {pendingListings} Pending Listings
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div
          data-animate-enter
          className="rounded-2xl border border-border bg-background p-4"
        >
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Total GMV (BDT)</span>
            <TrendingUp className="size-4 text-[#1b7a53]" />
          </div>
          <p className="mt-1 text-xl font-bold text-foreground">
            <AnimatedCounter value={totalGMV} format="bdt" />
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {totalOrders} total orders
          </p>
        </div>

        <div
          data-animate-enter
          className="rounded-2xl border border-border bg-background p-4"
        >
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Users</span>
            <Users className="size-4" />
          </div>
          <p className="mt-1 text-xl font-bold text-foreground">
            <AnimatedCounter value={totalUsers} />
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {totalSellers} seller accounts
          </p>
        </div>

        <div
          data-animate-enter
          className="rounded-2xl border border-border bg-background p-4"
        >
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Pending Approvals</span>
            <Store className="size-4 text-amber-500" />
          </div>
          <p className="mt-1 text-xl font-bold text-foreground">
            <AnimatedCounter value={pendingSellers + pendingListings} />
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {pendingSellers} sellers • {pendingListings} listings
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
            {ov?.approvedListings ?? 0} live • {ov?.soldListings ?? 0} sold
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
            Platform transaction volume over the last 6 months
          </p>
          <div data-animate-line className="mt-2.5 h-[185px] w-full">
            {revenueSeries.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                No revenue records yet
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
            Category Distribution
          </h2>
          <p className="text-xs text-muted-foreground">
            Listings count per category
          </p>
          <div data-animate-bar className="mt-2.5 h-[185px] w-full">
            {categorySeries.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                No category data yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categorySeries}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar
                    dataKey="listingCount"
                    fill="#1b7a53"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Monthly Listing & Order Trends */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div
          data-animate-enter
          className="rounded-2xl border border-border bg-background p-4"
        >
          <h2 className="text-sm font-semibold text-foreground">
            Monthly Listing Trends
          </h2>
          <p className="text-xs text-muted-foreground">
            New listings created per month
          </p>
          <div data-animate-line className="mt-2.5 h-[185px] w-full">
            {listingTrendsSeries.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                No listing trend data yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={listingTrendsSeries}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={(value) => [
                      Number(Array.isArray(value) ? value[0] : value ?? 0),
                      "Listings",
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey="listings"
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
            Monthly Order Trends
          </h2>
          <p className="text-xs text-muted-foreground">
            Total orders placed per month
          </p>
          <div data-animate-bar className="mt-2.5 h-[185px] w-full">
            {orderTrendsSeries.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                No order trend data yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={orderTrendsSeries}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={(value) => [
                      Number(Array.isArray(value) ? value[0] : value ?? 0),
                      "Orders",
                    ]}
                  />
                  <Bar
                    dataKey="orders"
                    fill="#1b7a53"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Seller Application Approval Trends */}
      <div
        data-animate-enter
        className="rounded-2xl border border-border bg-background p-4"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Seller Application Approval Trends
            </h2>
            <p className="text-xs text-muted-foreground">
              Monthly approved, pending, and rejected seller applications
            </p>
          </div>
          <Link
            href="/dashboard/admin/sellers"
            className="inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full border border-amber-500/25 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-700 transition-colors hover:bg-amber-500/20 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-300"
          >
            <span
              aria-hidden="true"
              className="size-1.5 shrink-0 rounded-full bg-amber-500 dark:bg-amber-400"
            />
            {pendingSellers} Pending Application{pendingSellers === 1 ? "" : "s"}
          </Link>
        </div>
        <div data-animate-bar className="mt-3 h-[210px] w-full">
          {approvalTrendsSeries.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
              No seller application trend data yet
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={approvalTrendsSeries}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar
                  dataKey="approved"
                  name="Approved"
                  fill="#1b7a53"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="pending"
                  name="Pending"
                  fill="#d97706"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="rejected"
                  name="Rejected"
                  fill="#e11d48"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Order Status Breakdown */}
        <div
          data-animate-enter
          className="rounded-2xl border border-border bg-background p-4"
        >
          <div className="flex items-center gap-2">
            <FolderKanban className="size-4 text-muted-foreground" />
            <h2 className="text-sm font-semibold text-foreground">
              Order Status Breakdown
            </h2>
          </div>
          <div data-animate-bar className="mt-2.5 h-[160px] w-full">
            {statusSeries.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                No order data yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusSeries}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#2f855a" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Top Sellers */}
        <div
          data-animate-enter
          className="rounded-2xl border border-border bg-background p-4"
        >
          <div className="mb-2 flex items-center gap-2">
            <ShieldCheck className="size-4 text-[#1b7a53]" />
            <h2 className="text-sm font-semibold text-foreground">
              Top Sellers
            </h2>
          </div>

          {topSellers.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">
              No completed seller sales yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-muted-foreground">
                    <th className="pb-1.5 font-medium">Seller</th>
                    <th className="pb-1.5 font-medium">Orders</th>
                    <th className="pb-1.5 text-right font-medium">Sales</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {topSellers.map((seller) => (
                    <tr key={seller.sellerId}>
                      <td className="py-2">
                        <p className="font-medium text-foreground">
                          {seller.businessName || seller.name || "Seller"}
                        </p>
                        {seller.location && (
                          <p className="text-xs text-muted-foreground">
                            {seller.location}
                          </p>
                        )}
                      </td>
                      <td className="py-2 text-muted-foreground">
                        {seller.orderCount}
                      </td>
                      <td className="py-2 text-right font-semibold text-foreground">
                        {formatBDT(seller.totalSales)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminAnalyticsContent />
    </ProtectedRoute>
  );
}
