"use client";

import {
  Ban,
  Check,
  CreditCard,
  FolderKanban,
  LayoutDashboard,
  Loader2,
  Package,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Trash2,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { RoleGuard as ProtectedRoute } from "@/components/shared/RoleGuard";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";
import { formatTaka } from "@/lib/utils";
import type {
  CategoryItem,
  ListingItem,
  OrderItem,
  PaymentRecord,
  ReviewItem,
  SellerApplicationItem,
  UserProfile,
} from "@/types/marketplace";

type AdminTab =
  | "overview"
  | "users"
  | "sellers"
  | "listings"
  | "categories"
  | "orders"
  | "transactions"
  | "reviews";

interface AdminAnalyticsData {
  totalUsers: number;
  usersByRole: Array<{ role: string; count: number; bannedCount: number }>;
  sellersByStatus: Array<{ status: string; count: number }>;
  totalListings: number;
  listingsByStatus: Array<{ status: string; count: number }>;
  totalOrders: number;
  paidOrders: number;
  totalRevenue: number;
  refundedOrders: number;
  monthlyListingTrends: Array<{ period: string; listings: number }>;
  monthlyOrderTrends: Array<{
    period: string;
    orders: number;
    revenue: number;
  }>;
  popularCategories: Array<{
    categoryId: string;
    name: string;
    listingCount: number;
    totalViews: number;
  }>;
  sellerApplications: {
    pendingCount: number;
    byStatus: Array<{ status: string; count: number }>;
    approvalTrends: Array<{
      period: string;
      total: number;
      approved: number;
      rejected: number;
      pending: number;
    }>;
  };
}

const TABS: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "users", label: "Users", icon: Users },
  { id: "sellers", label: "Seller Apps", icon: UserCheck },
  { id: "listings", label: "Listings", icon: Store },
  { id: "categories", label: "Categories", icon: FolderKanban },
  { id: "orders", label: "Orders", icon: Package },
  { id: "transactions", label: "Transactions", icon: CreditCard },
  { id: "reviews", label: "Reviews", icon: Star },
];

function AdminDashboardInner() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialTab = (searchParams.get("tab") as AdminTab) || "overview";
  const [activeTab, setActiveTab] = useState<AdminTab>(
    TABS.some((t) => t.id === initialTab) ? initialTab : "overview"
  );
  const [loadingTab, setLoadingTab] = useState(false);

  // Data states
  const [analytics, setAnalytics] = useState<AdminAnalyticsData | null>(null);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [userSearch, setUserSearch] = useState("");
  const [applications, setApplications] = useState<SellerApplicationItem[]>([]);
  const [appStatusFilter, setAppStatusFilter] = useState("");
  const [listings, setListings] = useState<ListingItem[]>([]);
  const [listingStatusFilter, setListingStatusFilter] = useState("");
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);

  // Category CRUD form state
  const [catName, setCatName] = useState("");
  const [catDescription, setCatDescription] = useState("");
  const [catImage, setCatImage] = useState("");
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [savingCat, setSavingCat] = useState(false);

  useEffect(() => {
    const paramTab = searchParams.get("tab") as AdminTab | null;
    if (paramTab && TABS.some((t) => t.id === paramTab)) {
      setActiveTab(paramTab);
    }
  }, [searchParams]);

  const switchTab = (tab: AdminTab) => {
    setActiveTab(tab);
    router.replace(`/dashboard/admin?tab=${tab}`);
  };

  const loadTabData = useCallback(
    async (tab: AdminTab) => {
      setLoadingTab(true);
      try {
        if (tab === "overview") {
          const res = await apiFetch<AdminAnalyticsData>(
            "/api/analytics/admin",
            { auth: true }
          );
          setAnalytics(res.data);
        } else if (tab === "users") {
          const res = await apiFetch<UserProfile[]>("/api/users", {
            auth: true,
            query: { search: userSearch || undefined, limit: 50 },
          });
          setUsers(res.data ?? []);
        } else if (tab === "sellers") {
          const res = await apiFetch<SellerApplicationItem[]>(
            "/api/seller-applications",
            {
              auth: true,
              query: { status: appStatusFilter || undefined, limit: 50 },
            }
          );
          setApplications(res.data ?? []);
        } else if (tab === "listings") {
          const res = await apiFetch<ListingItem[]>("/api/listings/admin", {
            auth: true,
            query: { status: listingStatusFilter || undefined, limit: 50 },
          });
          setListings(res.data ?? []);
        } else if (tab === "categories") {
          const res = await apiFetch<CategoryItem[]>("/api/categories/admin", {
            auth: true,
          });
          setCategories(res.data ?? []);
        } else if (tab === "orders") {
          const res = await apiFetch<OrderItem[]>("/api/orders/admin", {
            auth: true,
            query: { limit: 50 },
          });
          setOrders(res.data ?? []);
        } else if (tab === "transactions") {
          const res = await apiFetch<PaymentRecord[]>("/api/payments/admin", {
            auth: true,
            query: { limit: 50 },
          });
          setPayments(res.data ?? []);
        } else if (tab === "reviews") {
          const res = await apiFetch<ReviewItem[]>("/api/reviews/admin", {
            auth: true,
            query: { limit: 50 },
          });
          setReviews(res.data ?? []);
        }
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Failed to load admin data"
        );
      } finally {
        setLoadingTab(false);
      }
    },
    [userSearch, appStatusFilter, listingStatusFilter]
  );

  useEffect(() => {
    void loadTabData(activeTab);
  }, [activeTab, loadTabData]);

  // User actions
  const handleToggleBan = async (u: UserProfile) => {
    try {
      await apiFetch(`/api/users/${u._id}/ban`, {
        method: "PATCH",
        auth: true,
        body: { isBanned: !u.isBanned },
      });
      toast.success(u.isBanned ? "User unbanned" : "User banned");
      await loadTabData("users");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Action failed");
    }
  };

  const handlePromoteUser = async (u: UserProfile) => {
    try {
      await apiFetch(`/api/users/${u._id}/promote`, {
        method: "PATCH",
        auth: true,
        body: {},
      });
      toast.success(`${u.name} promoted to approved seller`);
      await loadTabData("users");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Promotion failed");
    }
  };

  // Seller application actions
  const handleReviewApplication = async (
    id: string,
    decision: "approve" | "reject"
  ) => {
    try {
      await apiFetch(`/api/seller-applications/${id}/${decision}`, {
        method: "PATCH",
        auth: true,
        body: decision === "reject" ? { reason: "Did not meet verification criteria" } : undefined,
      });
      toast.success(
        decision === "approve"
          ? "Seller application approved & email sent!"
          : "Seller application rejected & email sent!"
      );
      await loadTabData("sellers");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Review failed");
    }
  };

  // Listing moderation actions
  const handleListingAction = async (
    id: string,
    action: "approve" | "reject" | "feature" | "remove"
  ) => {
    try {
      if (action === "remove") {
        await apiFetch(`/api/listings/${id}/admin`, {
          method: "DELETE",
          auth: true,
        });
        toast.success("Listing removed & seller notified");
      } else {
        await apiFetch(`/api/listings/${id}/${action}`, {
          method: "PATCH",
          auth: true,
          body: {},
        });
        toast.success(`Listing ${action}d successfully`);
      }
      await loadTabData("listings");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Action failed");
    }
  };

  // Category CRUD
  const handleSaveCategory = async (e: FormEvent) => {
    e.preventDefault();
    try {
      setSavingCat(true);
      const body = {
        name: catName.trim(),
        description: catDescription.trim(),
        image: catImage.trim(),
      };
      if (editingCatId) {
        await apiFetch(`/api/categories/${editingCatId}`, {
          method: "PATCH",
          auth: true,
          body,
        });
        toast.success("Category updated");
      } else {
        await apiFetch("/api/categories", {
          method: "POST",
          auth: true,
          body,
        });
        toast.success("Category created");
      }
      setCatName("");
      setCatDescription("");
      setCatImage("");
      setEditingCatId(null);
      await loadTabData("categories");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to save category"
      );
    } finally {
      setSavingCat(false);
    }
  };

  const handleToggleCategoryActive = async (cat: CategoryItem) => {
    try {
      await apiFetch(`/api/categories/${cat._id}`, {
        method: "PATCH",
        auth: true,
        body: { isActive: !cat.isActive },
      });
      toast.success(
        cat.isActive ? "Category deactivated" : "Category activated"
      );
      await loadTabData("categories");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Update failed");
    }
  };

  const handleDeleteCategory = async (id: string) => {
    try {
      await apiFetch(`/api/categories/${id}`, {
        method: "DELETE",
        auth: true,
      });
      toast.success("Category deleted");
      await loadTabData("categories");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete category"
      );
    }
  };

  // Order admin actions
  const handleOrderAdminStatus = async (
    id: string,
    status: "cancelled" | "refunded"
  ) => {
    try {
      await apiFetch(`/api/orders/${id}/admin-status`, {
        method: "PATCH",
        auth: true,
        body: { status },
      });
      toast.success(`Order marked as ${status}`);
      await loadTabData("orders");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Update failed");
    }
  };

  // Review admin delete
  const handleDeleteReview = async (id: string) => {
    try {
      await apiFetch(`/api/reviews/${id}`, {
        method: "DELETE",
        auth: true,
      });
      toast.success("Review deleted");
      await loadTabData("reviews");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Delete failed");
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-6 w-6" />
          <h1 className="text-2xl font-bold tracking-tight">
            Bodlo Admin Console
          </h1>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Platform analytics, moderation, seller approvals, and marketplace
          operations.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Sidebar */}
        <aside className="lg:col-span-3">
          <nav className="flex flex-row gap-1 overflow-x-auto rounded-xl border bg-card p-2 lg:flex-col">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => switchTab(tab.id)}
                  className={`flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Content */}
        <div className="lg:col-span-9 space-y-6">
          {loadingTab ? (
            <div className="flex h-64 items-center justify-center rounded-xl border bg-card">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <>
              {/* 1. OVERVIEW WITH RECHARTS AGGREGATION ANALYTICS */}
              {activeTab === "overview" && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                    <div className="rounded-xl border bg-card p-4">
                      <p className="text-xs text-muted-foreground">Total Users</p>
                      <p className="mt-1 text-2xl font-bold">
                        {analytics?.totalUsers ?? 0}
                      </p>
                    </div>
                    <div className="rounded-xl border bg-card p-4">
                      <p className="text-xs text-muted-foreground">
                        Total Listings
                      </p>
                      <p className="mt-1 text-2xl font-bold">
                        {analytics?.totalListings ?? 0}
                      </p>
                    </div>
                    <div className="rounded-xl border bg-card p-4">
                      <p className="text-xs text-muted-foreground">
                        Total Orders
                      </p>
                      <p className="mt-1 text-2xl font-bold">
                        {analytics?.totalOrders ?? 0}
                      </p>
                    </div>
                    <div className="rounded-xl border bg-card p-4">
                      <p className="text-xs text-muted-foreground">
                        Total Revenue
                      </p>
                      <p className="mt-1 text-2xl font-bold">
                        {formatTaka(analytics?.totalRevenue ?? 0)}
                      </p>
                    </div>
                    <div className="rounded-xl border bg-card p-4">
                      <p className="text-xs text-muted-foreground">
                        Pending Sellers
                      </p>
                      <p className="mt-1 text-2xl font-bold">
                        {analytics?.sellerApplications?.pendingCount ?? 0}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    {/* Monthly Orders & Revenue */}
                    <div className="rounded-xl border bg-card p-5">
                      <h2 className="mb-4 text-sm font-semibold">
                        Monthly Orders &amp; Revenue Trend
                      </h2>
                      <div className="h-64 w-full">
                        {analytics?.monthlyOrderTrends?.length ? (
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={analytics.monthlyOrderTrends}>
                              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                              <XAxis dataKey="period" fontSize={12} />
                              <YAxis fontSize={12} />
                              <Tooltip />
                              <Legend />
                              <Line
                                type="monotone"
                                dataKey="revenue"
                                name="Revenue (৳)"
                                stroke="#111827"
                                strokeWidth={2}
                              />
                              <Line
                                type="monotone"
                                dataKey="orders"
                                name="Orders"
                                stroke="#6b7280"
                                strokeWidth={2}
                              />
                            </LineChart>
                          </ResponsiveContainer>
                        ) : (
                          <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                            No monthly order trend data yet.
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Popular Categories */}
                    <div className="rounded-xl border bg-card p-5">
                      <h2 className="mb-4 text-sm font-semibold">
                        Popular Categories by Listing Count
                      </h2>
                      <div className="h-64 w-full">
                        {analytics?.popularCategories?.length ? (
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={analytics.popularCategories}>
                              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                              <XAxis dataKey="name" fontSize={11} />
                              <YAxis allowDecimals={false} fontSize={12} />
                              <Tooltip />
                              <Bar
                                dataKey="listingCount"
                                name="Listings"
                                fill="#111827"
                                radius={[6, 6, 0, 0]}
                              />
                            </BarChart>
                          </ResponsiveContainer>
                        ) : (
                          <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                            No categorized listings yet.
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Monthly Listing Growth */}
                    <div className="rounded-xl border bg-card p-5">
                      <h2 className="mb-4 text-sm font-semibold">
                        Monthly Listing Trends
                      </h2>
                      <div className="h-64 w-full">
                        {analytics?.monthlyListingTrends?.length ? (
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={analytics.monthlyListingTrends}>
                              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                              <XAxis dataKey="period" fontSize={12} />
                              <YAxis allowDecimals={false} fontSize={12} />
                              <Tooltip />
                              <Bar
                                dataKey="listings"
                                name="New Listings"
                                fill="#374151"
                                radius={[6, 6, 0, 0]}
                              />
                            </BarChart>
                          </ResponsiveContainer>
                        ) : (
                          <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                            No monthly listing data yet.
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Seller Application Approval Trends */}
                    <div className="rounded-xl border bg-card p-5">
                      <h2 className="mb-4 text-sm font-semibold">
                        Seller Application Approval Trends
                      </h2>
                      <div className="h-64 w-full">
                        {analytics?.sellerApplications?.approvalTrends?.length ? (
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                              data={analytics.sellerApplications.approvalTrends}
                            >
                              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                              <XAxis dataKey="period" fontSize={12} />
                              <YAxis allowDecimals={false} fontSize={12} />
                              <Tooltip />
                              <Legend />
                              <Bar
                                dataKey="approved"
                                name="Approved"
                                fill="#059669"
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
                                fill="#dc2626"
                                radius={[4, 4, 0, 0]}
                              />
                            </BarChart>
                          </ResponsiveContainer>
                        ) : (
                          <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                            No seller application trend data yet.
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 2. MANAGE USERS */}
              {activeTab === "users" && (
                <div className="rounded-xl border bg-card p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-lg font-semibold">Manage Users</h2>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void loadTabData("users");
                      }}
                      className="flex gap-2"
                    >
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                        <input
                          type="search"
                          value={userSearch}
                          onChange={(e) => setUserSearch(e.target.value)}
                          placeholder="Search name or email..."
                          className="h-9 rounded-lg border bg-background pl-8 pr-3 text-xs"
                        />
                      </div>
                      <Button type="submit" size="sm" variant="outline">
                        Search
                      </Button>
                    </form>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b text-xs uppercase text-muted-foreground">
                        <tr>
                          <th className="pb-2.5 pr-4">User</th>
                          <th className="pb-2.5 pr-4">Role</th>
                          <th className="pb-2.5 pr-4">Status</th>
                          <th className="pb-2.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {users.map((u) => (
                          <tr key={u._id}>
                            <td className="py-3 pr-4">
                              <p className="font-medium">{u.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {u.email}
                              </p>
                            </td>
                            <td className="py-3 pr-4 capitalize">
                              {u.role}
                              {u.sellerStatus ? ` (${u.sellerStatus})` : ""}
                            </td>
                            <td className="py-3 pr-4">
                              <span
                                className={`rounded-full px-2 py-0.5 text-xs ${
                                  u.isBanned
                                    ? "bg-destructive/15 text-destructive"
                                    : "bg-muted"
                                }`}
                              >
                                {u.isBanned ? "Banned" : "Active"}
                              </span>
                            </td>
                            <td className="py-3 text-right">
                              <div className="inline-flex gap-1.5">
                                {u.role !== "admin" &&
                                  !(
                                    u.role === "seller" &&
                                    u.sellerStatus === "approved"
                                  ) && (
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => void handlePromoteUser(u)}
                                    >
                                      Promote Seller
                                    </Button>
                                  )}
                                {u.role !== "admin" && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => void handleToggleBan(u)}
                                    className="text-destructive"
                                  >
                                    <Ban className="mr-1 h-3.5 w-3.5" />
                                    {u.isBanned ? "Unban" : "Ban"}
                                  </Button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 3. MANAGE SELLER APPLICATIONS */}
              {activeTab === "sellers" && (
                <div className="rounded-xl border bg-card p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-lg font-semibold">
                      Seller Applications
                    </h2>
                    <select
                      value={appStatusFilter}
                      onChange={(e) => setAppStatusFilter(e.target.value)}
                      className="h-9 rounded-lg border bg-background px-3 text-sm"
                    >
                      <option value="">All Statuses</option>
                      <option value="pending">Pending</option>
                      <option value="approved">Approved</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>

                  {applications.length === 0 ? (
                    <p className="py-10 text-center text-sm text-muted-foreground">
                      No seller applications found.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {applications.map((app) => {
                        const applicant =
                          typeof app.userId === "object" && app.userId
                            ? app.userId
                            : null;
                        return (
                          <div
                            key={app._id}
                            className="flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <p className="font-semibold">
                                  {app.businessName}
                                </p>
                                <span className="rounded-full border px-2 py-0.5 text-xs capitalize">
                                  {app.status}
                                </span>
                              </div>
                              <p className="text-xs text-muted-foreground">
                                Applicant: {applicant?.name || "User"} (
                                {applicant?.email || ""})
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {app.businessDescription}
                              </p>
                              <p className="text-xs">
                                <strong>Document / NID:</strong>{" "}
                                {app.nidOrDocument}
                              </p>
                            </div>

                            {app.status === "pending" && (
                              <div className="flex gap-2 shrink-0">
                                <Button
                                  size="sm"
                                  onClick={() =>
                                    void handleReviewApplication(
                                      app._id,
                                      "approve"
                                    )
                                  }
                                >
                                  <Check className="mr-1 h-3.5 w-3.5" />
                                  Approve
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    void handleReviewApplication(
                                      app._id,
                                      "reject"
                                    )
                                  }
                                  className="text-destructive"
                                >
                                  <X className="mr-1 h-3.5 w-3.5" />
                                  Reject
                                </Button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* 4. MANAGE LISTINGS */}
              {activeTab === "listings" && (
                <div className="rounded-xl border bg-card p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-lg font-semibold">Moderate Listings</h2>
                    <select
                      value={listingStatusFilter}
                      onChange={(e) => setListingStatusFilter(e.target.value)}
                      className="h-9 rounded-lg border bg-background px-3 text-sm"
                    >
                      <option value="">All Statuses</option>
                      <option value="pending">Pending</option>
                      <option value="approved">Approved</option>
                      <option value="active">Active</option>
                      <option value="rejected">Rejected</option>
                      <option value="sold">Sold</option>
                    </select>
                  </div>

                  {listings.length === 0 ? (
                    <p className="py-10 text-center text-sm text-muted-foreground">
                      No listings match this filter.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {listings.map((item) => {
                        const seller =
                          typeof item.sellerId === "object" && item.sellerId
                            ? item.sellerId
                            : null;
                        return (
                          <div
                            key={item._id}
                            className="flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center"
                          >
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-semibold">{item.title}</p>
                                <span className="rounded-full border px-2 py-0.5 text-xs capitalize">
                                  {item.status}
                                </span>
                                {item.isFeatured && (
                                  <span className="inline-flex items-center gap-0.5 rounded-full bg-foreground px-2 py-0.5 text-[10px] text-background">
                                    <Sparkles className="h-2.5 w-2.5" />
                                    Featured
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-muted-foreground">
                                {formatTaka(item.price)} • {item.condition} •{" "}
                                {item.location} • Seller:{" "}
                                {seller?.businessName || seller?.name || "Seller"}
                              </p>
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                              {item.status !== "approved" &&
                                item.status !== "sold" && (
                                  <Button
                                    size="sm"
                                    onClick={() =>
                                      void handleListingAction(
                                        item._id,
                                        "approve"
                                      )
                                    }
                                  >
                                    Approve
                                  </Button>
                                )}
                              {item.status !== "rejected" &&
                                item.status !== "sold" && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() =>
                                      void handleListingAction(
                                        item._id,
                                        "reject"
                                      )
                                    }
                                  >
                                    Reject
                                  </Button>
                                )}
                              {(item.status === "approved" ||
                                item.status === "active") && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    void handleListingAction(
                                      item._id,
                                      "feature"
                                    )
                                  }
                                >
                                  {item.isFeatured ? "Unfeature" : "Feature"}
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() =>
                                  void handleListingAction(item._id, "remove")
                                }
                                className="text-destructive"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* 5. MANAGE CATEGORIES */}
              {activeTab === "categories" && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleSaveCategory}
                    className="rounded-xl border bg-card p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <h2 className="font-semibold">
                        {editingCatId ? "Edit Category" : "Create Category"}
                      </h2>
                      {editingCatId && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingCatId(null);
                            setCatName("");
                            setCatDescription("");
                            setCatImage("");
                          }}
                        >
                          Cancel
                        </Button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <input
                        type="text"
                        required
                        value={catName}
                        onChange={(e) => setCatName(e.target.value)}
                        placeholder="Category name (e.g. Electronics)"
                        className="h-9 rounded-lg border bg-background px-3 text-sm"
                      />
                      <input
                        type="text"
                        value={catDescription}
                        onChange={(e) => setCatDescription(e.target.value)}
                        placeholder="Short description"
                        className="h-9 rounded-lg border bg-background px-3 text-sm"
                      />
                      <input
                        type="url"
                        value={catImage}
                        onChange={(e) => setCatImage(e.target.value)}
                        placeholder="Image URL (optional)"
                        className="h-9 rounded-lg border bg-background px-3 text-sm"
                      />
                    </div>
                    <Button type="submit" size="sm" disabled={savingCat}>
                      {savingCat
                        ? "Saving..."
                        : editingCatId
                          ? "Update Category"
                          : "Add Category"}
                    </Button>
                  </form>

                  <div className="rounded-xl border bg-card p-5">
                    <h2 className="mb-4 font-semibold">All Categories</h2>
                    <div className="divide-y text-sm">
                      {categories.map((cat) => (
                        <div
                          key={cat._id}
                          className="flex flex-wrap items-center justify-between gap-3 py-3"
                        >
                          <div>
                            <p className="font-medium">
                              {cat.name}{" "}
                              <span className="ml-1 text-xs text-muted-foreground">
                                ({cat.listingCount ?? 0} listings)
                              </span>
                            </p>
                            {cat.description && (
                              <p className="text-xs text-muted-foreground">
                                {cat.description}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                void handleToggleCategoryActive(cat)
                              }
                            >
                              {cat.isActive ? "Active" : "Inactive"}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setEditingCatId(cat._id);
                                setCatName(cat.name);
                                setCatDescription(cat.description || "");
                                setCatImage(cat.image || "");
                              }}
                            >
                              Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => void handleDeleteCategory(cat._id)}
                              className="text-destructive"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 6. MANAGE ORDERS */}
              {activeTab === "orders" && (
                <div className="rounded-xl border bg-card p-5">
                  <h2 className="mb-4 text-lg font-semibold">Manage Orders</h2>
                  {orders.length === 0 ? (
                    <p className="py-10 text-center text-sm text-muted-foreground">
                      No orders found.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {orders.map((order) => {
                        const title =
                          typeof order.listingId === "object" && order.listingId
                            ? order.listingId.title
                            : "Listing";
                        const buyer =
                          typeof order.buyerId === "object" && order.buyerId
                            ? order.buyerId.name
                            : "Buyer";
                        return (
                          <div
                            key={order._id}
                            className="flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center"
                          >
                            <div>
                              <p className="font-semibold">{title}</p>
                              <p className="text-xs text-muted-foreground capitalize">
                                Buyer: {buyer} • {formatTaka(order.amount)} •{" "}
                                {order.status} ({order.paymentStatus})
                              </p>
                            </div>
                            <div className="flex gap-2">
                              {order.status !== "cancelled" && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    void handleOrderAdminStatus(
                                      order._id,
                                      "cancelled"
                                    )
                                  }
                                >
                                  Cancel
                                </Button>
                              )}
                              {order.paymentStatus === "paid" &&
                                order.status !== "refunded" && (
                                  <Button
                                    size="sm"
                                    variant="destructive"
                                    onClick={() =>
                                      void handleOrderAdminStatus(
                                        order._id,
                                        "refunded"
                                      )
                                    }
                                  >
                                    Refund
                                  </Button>
                                )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* 7. MANAGE TRANSACTIONS */}
              {activeTab === "transactions" && (
                <div className="rounded-xl border bg-card p-5">
                  <h2 className="mb-4 text-lg font-semibold">
                    Payment Transactions
                  </h2>
                  {payments.length === 0 ? (
                    <p className="py-10 text-center text-sm text-muted-foreground">
                      No payment transactions recorded yet.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="border-b text-xs uppercase text-muted-foreground">
                          <tr>
                            <th className="pb-2.5 pr-4">Transaction ID</th>
                            <th className="pb-2.5 pr-4">Amount</th>
                            <th className="pb-2.5 pr-4">Method</th>
                            <th className="pb-2.5 pr-4">Status</th>
                            <th className="pb-2.5">Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {payments.map((p) => (
                            <tr key={p._id}>
                              <td className="py-3 pr-4 font-mono text-xs">
                                {p.transactionId}
                              </td>
                              <td className="py-3 pr-4 font-semibold">
                                {formatTaka(p.amount)}
                              </td>
                              <td className="py-3 pr-4 uppercase text-xs">
                                {p.method}
                              </td>
                              <td className="py-3 pr-4 capitalize">
                                <span className="rounded-full border px-2 py-0.5 text-xs">
                                  {p.status}
                                </span>
                              </td>
                              <td className="py-3 text-xs text-muted-foreground">
                                {new Date(p.createdAt).toLocaleString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* 8. MANAGE REVIEWS */}
              {activeTab === "reviews" && (
                <div className="rounded-xl border bg-card p-5">
                  <h2 className="mb-4 text-lg font-semibold">Manage Reviews</h2>
                  {reviews.length === 0 ? (
                    <p className="py-10 text-center text-sm text-muted-foreground">
                      No reviews submitted yet.
                    </p>
                  ) : (
                    <div className="divide-y">
                      {reviews.map((rev) => {
                        const reviewer =
                          typeof rev.reviewerId === "object" && rev.reviewerId
                            ? rev.reviewerId.name
                            : "Buyer";
                        const listing =
                          typeof rev.listingId === "object" && rev.listingId
                            ? rev.listingId.title
                            : "Listing";
                        return (
                          <div
                            key={rev._id}
                            className="flex items-start justify-between gap-4 py-3.5"
                          >
                            <div>
                              <p className="text-sm font-medium">
                                {listing} —{" "}
                                <span className="text-amber-600">
                                  {rev.rating}/5 ★
                                </span>
                              </p>
                              <p className="text-xs text-muted-foreground">
                                By {reviewer} •{" "}
                                {new Date(rev.createdAt).toLocaleDateString()}
                              </p>
                              {rev.comment && (
                                <p className="mt-1 text-sm text-muted-foreground">
                                  {rev.comment}
                                </p>
                              )}
                            </div>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => void handleDeleteReview(rev._id)}
                              className="text-destructive"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <Suspense
        fallback={
          <div className="flex min-h-[60vh] items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        }
      >
        <AdminDashboardInner />
      </Suspense>
    </ProtectedRoute>
  );
}
