"use client";

import Link from "next/link";
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Clock,
  Eye,
  Loader2,
  MapPin,
  Package,
  Phone,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  X,
  XCircle,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog";
import { useDashboardAnimations } from "@/components/dashboard/DashboardMotion";
import {
  exportRowsToCsv,
  StatusBadge,
  TableEmptyState,
  TableToolbar,
} from "@/components/dashboard/TablePrimitives";
import { ProtectedRoute } from "@/components/shared/RoleGuard";
import { Button } from "@/components/ui/button";
import { adminApi, sellerApplicationsApi } from "@/lib/api";
import {
  invalidateDashboardCache,
  useCachedDashboardData,
} from "@/lib/dashboardCache";
import { formatBDT, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type {
  AdminSeller,
  AdminSellerDetailsData,
  AdminSellersData,
  ListingItem,
  OrderItem,
} from "@/types/marketplace";

type DetailsTab = "listings" | "sales" | "applications";

function safeFormatDate(value?: string): string {
  return value ? formatDate(value) : "—";
}

function getCategoryLabel(category: ListingItem["categoryId"]): string {
  if (typeof category === "object" && category !== null && "name" in category) {
    return category.name || "Uncategorized";
  }
  return "Uncategorized";
}

function getOrderListingInfo(order: OrderItem): {
  id?: string;
  title: string;
  image?: string;
} {
  if (typeof order.listingId === "object" && order.listingId !== null) {
    return {
      id: order.listingId._id,
      title: order.listingId.title || "Listing no longer available",
      image: order.listingId.images?.[0],
    };
  }
  return {
    id: typeof order.listingId === "string" ? order.listingId : undefined,
    title: "Listing no longer available",
  };
}

function getOrderBuyerInfo(order: OrderItem): { name: string; email?: string } {
  if (typeof order.buyerId === "object" && order.buyerId !== null) {
    return {
      name: order.buyerId.name || "Buyer",
      email: order.buyerId.email,
    };
  }
  return { name: "Buyer" };
}

function getReviewerLabel(
  reviewer?: string | { _id: string; name: string; email?: string }
): string {
  if (!reviewer) return "—";
  if (typeof reviewer === "object") {
    return reviewer.name || reviewer.email || "Admin";
  }
  return "Admin";
}

function SellerAvatar({
  src,
  name,
  size = "sm",
}: {
  src?: string;
  name: string;
  size?: "sm" | "md";
}) {
  const [failed, setFailed] = useState(false);
  const initial = (name || "S").trim().charAt(0).toUpperCase();
  const dimensions = size === "md" ? "size-11 text-sm" : "size-9 text-xs";

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        loading="lazy"
        onError={() => setFailed(true)}
        className={cn(
          dimensions,
          "shrink-0 rounded-full border border-border object-cover"
        )}
      />
    );
  }

  return (
    <div
      className={cn(
        dimensions,
        "flex shrink-0 items-center justify-center rounded-full border border-border bg-[#1b7a53]/10 font-semibold text-[#1b7a53] dark:text-emerald-400"
      )}
    >
      {initial}
    </div>
  );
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
        className="size-11 shrink-0 rounded-lg border border-border object-cover"
      />
    );
  }

  return (
    <div className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground">
      <Package className="size-4" />
    </div>
  );
}

function SellerStatusPill({ status }: { status?: string }) {
  if (status === "pending" || status === "approved" || status === "rejected") {
    return <StatusBadge status={status} />;
  }
  return (
    <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
      Unverified
    </span>
  );
}

function AdminSellersContent() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [refreshing, setRefreshing] = useState(false);
  const [busySellerId, setBusySellerId] = useState<string | null>(null);

  // Reject note modal
  const [rejectTarget, setRejectTarget] = useState<AdminSeller | null>(null);
  const [adminNote, setAdminNote] = useState("");

  // Suspend / Unban confirmation dialog
  const [banTarget, setBanTarget] = useState<{
    seller: AdminSeller;
    nextBanned: boolean;
  } | null>(null);

  // Seller details modal
  const [detailsSellerId, setDetailsSellerId] = useState<string | null>(null);
  const [detailsData, setDetailsData] =
    useState<AdminSellerDetailsData | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [detailsTab, setDetailsTab] = useState<DetailsTab>("listings");
  const [detailsRetryKey, setDetailsRetryKey] = useState(0);

  const {
    data: sellersData,
    setData: setSellersData,
    isLoading: loading,
  } = useCachedDashboardData<AdminSellersData>(
    "admin:sellers",
    () =>
      adminApi.getSellers({ limit: 200 }).then(
        (res) =>
          res.data ?? {
            sellers: [],
            summary: {
              totalSellers: 0,
              pendingCount: 0,
              approvedCount: 0,
              rejectedCount: 0,
              bannedCount: 0,
            },
          }
      ),
    {
      onError: (err) => {
        toast.error(err.message || "Failed to load sellers");
      },
    }
  );

  const sellers = useMemo(
    () => sellersData?.sellers ?? [],
    [sellersData?.sellers]
  );

  // Derive live counts from loaded sellers so optimistic edits update KPIs and tabs immediately
  const summary = useMemo(() => {
    let pendingCount = 0;
    let approvedCount = 0;
    let rejectedCount = 0;
    let bannedCount = 0;

    for (const s of sellers) {
      if (s.sellerStatus === "pending") pendingCount += 1;
      else if (s.sellerStatus === "approved") approvedCount += 1;
      else if (s.sellerStatus === "rejected") rejectedCount += 1;
      if (s.isBanned) bannedCount += 1;
    }

    return {
      totalSellers: sellers.length,
      pendingCount,
      approvedCount,
      rejectedCount,
      bannedCount,
    };
  }, [sellers]);

  const statusOptions = useMemo(
    () => [
      { label: "All", value: "all", count: summary.totalSellers },
      { label: "Pending", value: "pending", count: summary.pendingCount },
      { label: "Approved", value: "approved", count: summary.approvedCount },
      { label: "Rejected", value: "rejected", count: summary.rejectedCount },
      { label: "Banned", value: "banned", count: summary.bannedCount },
    ],
    [summary]
  );

  const filteredSellers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sellers.filter((seller) => {
      if (statusFilter === "banned") {
        if (!seller.isBanned) return false;
      } else if (
        statusFilter !== "all" &&
        seller.sellerStatus !== statusFilter
      ) {
        return false;
      }

      if (!q) return true;

      const shopName =
        seller.businessName || seller.latestApplication?.businessName || "";
      const location =
        seller.location ||
        seller.address ||
        seller.latestApplication?.address ||
        "";
      const doc = seller.latestApplication?.nidOrDocument || "";

      return (
        seller._id.toLowerCase().includes(q) ||
        seller.name.toLowerCase().includes(q) ||
        seller.email.toLowerCase().includes(q) ||
        shopName.toLowerCase().includes(q) ||
        (seller.phone || "").toLowerCase().includes(q) ||
        location.toLowerCase().includes(q) ||
        doc.toLowerCase().includes(q)
      );
    });
  }, [sellers, search, statusFilter]);

  useDashboardAnimations(containerRef, [
    loading,
    statusFilter,
    filteredSellers.length,
  ]);

  // Load seller details when details modal opens
  useEffect(() => {
    if (!detailsSellerId) return;

    let cancelled = false;
    setDetailsLoading(true);
    setDetailsError(null);

    adminApi
      .getSellerDetails(detailsSellerId, { listingsLimit: 50, salesLimit: 50 })
      .then((res) => {
        if (cancelled) return;
        setDetailsData(res.data ?? null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setDetailsError(
          err instanceof Error ? err.message : "Failed to load seller details."
        );
      })
      .finally(() => {
        if (!cancelled) setDetailsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [detailsSellerId, detailsRetryKey]);

  // Escape key closes Reject and Details modals
  useEffect(() => {
    if (!rejectTarget && !detailsSellerId) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (rejectTarget && !busySellerId) {
        setRejectTarget(null);
      } else if (detailsSellerId && !busySellerId) {
        setDetailsSellerId(null);
        setDetailsData(null);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [rejectTarget, detailsSellerId, busySellerId]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await adminApi.getSellers({ limit: 200 });
      if (res.data) {
        setSellersData(res.data);
      }
      if (detailsSellerId) {
        setDetailsRetryKey((k) => k + 1);
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to refresh sellers"
      );
    } finally {
      setRefreshing(false);
    }
  };

  const openSellerDetails = (sellerId: string) => {
    setDetailsSellerId(sellerId);
    setDetailsData(null);
    setDetailsError(null);
    setDetailsTab("listings");
  };

  const handleReviewApplication = async (
    seller: AdminSeller,
    decision: "approved" | "rejected",
    note?: string
  ) => {
    const appId = seller.latestApplication?._id;
    if (!appId) {
      toast.error("No pending seller application found for this account.");
      return;
    }

    const prevData = sellersData;
    const prevDetails = detailsData;
    const trimmedNote = note?.trim();

    // Optimistic update
    setSellersData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        sellers: prev.sellers.map((item) =>
          item._id === seller._id
            ? {
                ...item,
                role: decision === "approved" ? "seller" : item.role,
                sellerStatus: decision,
                isVerified: decision === "approved" ? true : item.isVerified,
                businessName:
                  decision === "approved"
                    ? item.businessName || item.latestApplication?.businessName
                    : item.businessName,
                latestApplication: item.latestApplication
                  ? {
                      ...item.latestApplication,
                      status: decision,
                      adminNote: trimmedNote || item.latestApplication.adminNote,
                      reviewedAt: new Date().toISOString(),
                    }
                  : null,
              }
            : item
        ),
      };
    });

    if (detailsData && detailsData.seller._id === seller._id) {
      setDetailsData({
        ...detailsData,
        seller: {
          ...detailsData.seller,
          role: decision === "approved" ? "seller" : detailsData.seller.role,
          sellerStatus: decision,
          isVerified:
            decision === "approved" ? true : detailsData.seller.isVerified,
        },
        applications: detailsData.applications.map((app) =>
          app._id === appId
            ? {
                ...app,
                status: decision,
                adminNote: trimmedNote || app.adminNote,
                reviewedAt: new Date().toISOString(),
              }
            : app
        ),
        latestApplication:
          detailsData.latestApplication?._id === appId
            ? {
                ...detailsData.latestApplication,
                status: decision,
                adminNote:
                  trimmedNote || detailsData.latestApplication.adminNote,
                reviewedAt: new Date().toISOString(),
              }
            : detailsData.latestApplication,
      });
    }

    setRejectTarget(null);
    setAdminNote("");
    setBusySellerId(seller._id);

    try {
      await sellerApplicationsApi.review(appId, {
        status: decision,
        adminNote: trimmedNote || undefined,
      });
      invalidateDashboardCache("admin:analytics");
      invalidateDashboardCache("admin:users");
      toast.success(`Seller application ${decision}.`);
    } catch (err) {
      setSellersData(prevData);
      if (prevDetails && prevDetails.seller._id === seller._id) {
        setDetailsData(prevDetails);
      }
      toast.error(
        err instanceof Error ? err.message : "Failed to review application"
      );
    } finally {
      setBusySellerId(null);
    }
  };

  const handleConfirmBan = async () => {
    if (!banTarget) return;
    const { seller, nextBanned } = banTarget;
    const prevData = sellersData;
    const prevDetails = detailsData;

    setSellersData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        sellers: prev.sellers.map((item) =>
          item._id === seller._id ? { ...item, isBanned: nextBanned } : item
        ),
      };
    });

    if (detailsData && detailsData.seller._id === seller._id) {
      setDetailsData({
        ...detailsData,
        seller: { ...detailsData.seller, isBanned: nextBanned },
      });
    }

    setBusySellerId(seller._id);

    try {
      await adminApi.toggleBanUser(seller._id, nextBanned);
      invalidateDashboardCache("admin:analytics");
      invalidateDashboardCache("admin:users");
      toast.success(
        nextBanned
          ? `${seller.name}'s account has been suspended.`
          : `${seller.name}'s account has been restored.`
      );
      setBanTarget(null);
    } catch (err) {
      setSellersData(prevData);
      if (prevDetails && prevDetails.seller._id === seller._id) {
        setDetailsData(prevDetails);
      }
      toast.error(
        err instanceof Error ? err.message : "Failed to update account status"
      );
    } finally {
      setBusySellerId(null);
    }
  };

  const handleExportCsv = () => {
    exportRowsToCsv(
      "bodlo-sellers.csv",
      [
        "Seller ID",
        "Name",
        "Email",
        "Shop Name",
        "Phone",
        "Location",
        "NID / Doc",
        "Seller Status",
        "Account Status",
        "Listings",
        "Active Listings",
        "Sold Listings",
        "Paid Orders",
        "Total Sales (BDT)",
        "Avg Rating",
        "Joined",
      ],
      filteredSellers.map((seller) => [
        seller._id,
        seller.name,
        seller.email,
        seller.businessName || seller.latestApplication?.businessName || "—",
        seller.phone || seller.latestApplication?.phone || "—",
        seller.location ||
          seller.address ||
          seller.latestApplication?.address ||
          "—",
        seller.latestApplication?.nidOrDocument || "—",
        seller.sellerStatus || "none",
        seller.isBanned ? "banned" : "active",
        String(seller.totalListings),
        String(seller.activeListings),
        String(seller.soldListings),
        String(seller.paidOrders),
        String(seller.totalSalesAmount),
        seller.totalReviews > 0 ? String(seller.averageRating) : "—",
        safeFormatDate(seller.createdAt),
      ])
    );
  };

  const activeDetailsSeller = useMemo(() => {
    if (!detailsSellerId) return null;
    return sellers.find((s) => s._id === detailsSellerId) ?? null;
  }, [detailsSellerId, sellers]);

  const isFiltered = Boolean(search.trim() || statusFilter !== "all");

  const summaryCards = [
    {
      label: "Total Sellers",
      value: summary.totalSellers,
      icon: Store,
      accent: "text-[#1b7a53] dark:text-emerald-400",
    },
    {
      label: "Pending",
      value: summary.pendingCount,
      icon: Clock,
      accent: "text-amber-600 dark:text-amber-400",
    },
    {
      label: "Approved",
      value: summary.approvedCount,
      icon: CheckCircle2,
      accent: "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Rejected",
      value: summary.rejectedCount,
      icon: XCircle,
      accent: "text-slate-600 dark:text-slate-400",
    },
    {
      label: "Suspended",
      value: summary.bannedCount,
      icon: Ban,
      accent: "text-rose-600 dark:text-rose-400",
    },
  ];

  return (
    <div ref={containerRef} className="space-y-4">
      <div
        data-animate-enter
        className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
      >
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Seller Management
          </h1>
          <p className="text-xs text-muted-foreground">
            Review seller applications, inspect listings and sales, and suspend
            or restore seller accounts.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          disabled={refreshing || loading}
          onClick={() => void handleRefresh()}
          className="h-8 w-fit gap-1.5 text-xs"
        >
          <RefreshCw className={cn("size-3.5", refreshing && "animate-spin")} />
          Refresh
        </Button>
      </div>

      {/* Summary KPI Cards */}
      <div
        data-animate-enter
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
      >
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3"
            >
              <div>
                <p className="text-[11px] font-medium text-muted-foreground">
                  {card.label}
                </p>
                <p className="mt-0.5 text-xl font-semibold tabular-nums text-foreground">
                  {card.value.toLocaleString("en-BD")}
                </p>
              </div>
              <Icon className={cn("size-4 shrink-0", card.accent)} />
            </div>
          );
        })}
      </div>

      <TableToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by name, email, shop, phone, location, or NID..."
        statusOptions={statusOptions}
        activeStatus={statusFilter}
        onStatusChange={setStatusFilter}
        shownCount={filteredSellers.length}
        totalCount={sellers.length}
        onExportCsv={filteredSellers.length > 0 ? handleExportCsv : undefined}
      />

      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center rounded-xl border bg-card">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div
          data-animate-enter
          className="overflow-hidden rounded-xl border bg-card"
        >
          {filteredSellers.length === 0 ? (
            <TableEmptyState
              icon={<Store className="size-5" />}
              title={
                isFiltered ? "No matching sellers" : "No sellers found yet"
              }
              description={
                isFiltered
                  ? "No sellers or applications match your current search or filter."
                  : "Submitted seller applications and approved sellers will appear here."
              }
              isFiltered={isFiltered}
              onResetFilters={() => {
                setSearch("");
                setStatusFilter("all");
              }}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] text-sm">
                <thead className="border-b bg-muted/50 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Seller</th>
                    <th className="px-4 py-3">Shop / Verification</th>
                    <th className="px-4 py-3">Listings</th>
                    <th className="px-4 py-3">Sales</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredSellers.map((seller) => {
                    const isBusy = busySellerId === seller._id;
                    const shopName =
                      seller.businessName ||
                      seller.latestApplication?.businessName ||
                      "—";
                    const doc = seller.latestApplication?.nidOrDocument;
                    const contactLocation =
                      seller.location ||
                      seller.address ||
                      seller.latestApplication?.address;
                    const hasPendingApp =
                      seller.sellerStatus === "pending" &&
                      seller.latestApplication?.status === "pending";

                    return (
                      <tr
                        key={seller._id}
                        className="transition-colors hover:bg-muted/40"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <SellerAvatar
                              src={seller.profileImage || seller.image}
                              name={seller.name}
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <p className="max-w-[170px] truncate font-medium text-foreground">
                                  {seller.name}
                                </p>
                                {seller.isVerified && (
                                  <ShieldCheck
                                    className="size-3.5 shrink-0 text-[#1b7a53] dark:text-emerald-400"
                                    aria-label="Verified seller"
                                  />
                                )}
                              </div>
                              <p className="max-w-[200px] truncate text-xs text-muted-foreground">
                                {seller.email}
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                Joined {safeFormatDate(seller.createdAt)}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <p className="max-w-[200px] truncate font-medium text-foreground">
                            {shopName}
                          </p>
                          {doc && (
                            <p className="max-w-[200px] truncate font-mono text-[11px] text-muted-foreground">
                              NID/Doc: {doc}
                            </p>
                          )}
                          {contactLocation && (
                            <p className="max-w-[200px] truncate text-[11px] text-muted-foreground">
                              {contactLocation}
                            </p>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3">
                          <p className="font-medium tabular-nums text-foreground">
                            {seller.totalListings} total
                          </p>
                          <p className="text-[11px] tabular-nums text-muted-foreground">
                            {seller.activeListings} active ·{" "}
                            {seller.soldListings} sold
                          </p>
                        </td>

                        <td className="whitespace-nowrap px-4 py-3">
                          <p className="font-medium tabular-nums text-foreground">
                            {formatBDT(seller.totalSalesAmount)}
                          </p>
                          <p className="text-[11px] tabular-nums text-muted-foreground">
                            {seller.paidOrders} paid · {seller.deliveredOrders}{" "}
                            delivered
                          </p>
                          {seller.totalReviews > 0 && (
                            <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-400">
                              <Star className="size-3 fill-amber-400 text-amber-400" />
                              {seller.averageRating.toFixed(1)} (
                              {seller.totalReviews})
                            </p>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3">
                          <div className="flex flex-col items-start gap-1">
                            <SellerStatusPill status={seller.sellerStatus} />
                            {seller.isBanned && (
                              <span className="inline-flex items-center rounded-full bg-rose-500/10 px-2 py-0.5 text-[11px] font-medium text-rose-700 ring-1 ring-inset ring-rose-500/20 dark:text-rose-400">
                                Suspended
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openSellerDetails(seller._id)}
                              className="h-7 px-2.5 text-xs"
                            >
                              <Eye className="mr-1 size-3" />
                              Details
                            </Button>

                            {hasPendingApp && (
                              <>
                                <Button
                                  size="sm"
                                  disabled={isBusy}
                                  onClick={() =>
                                    void handleReviewApplication(
                                      seller,
                                      "approved"
                                    )
                                  }
                                  className="h-7 bg-[#1b7a53] px-2.5 text-xs text-white hover:bg-[#145e40]"
                                >
                                  {isBusy ? (
                                    <Loader2 className="mr-1 size-3 animate-spin" />
                                  ) : (
                                    <CheckCircle2 className="mr-1 size-3" />
                                  )}
                                  Approve
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  disabled={isBusy}
                                  onClick={() => {
                                    setRejectTarget(seller);
                                    setAdminNote("");
                                  }}
                                  className="h-7 px-2.5 text-xs text-rose-600 hover:bg-rose-500/10 hover:text-rose-700 dark:text-rose-400"
                                >
                                  <XCircle className="mr-1 size-3" />
                                  Reject
                                </Button>
                              </>
                            )}

                            {seller.role !== "admin" && (
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={isBusy}
                                onClick={() =>
                                  setBanTarget({
                                    seller,
                                    nextBanned: !seller.isBanned,
                                  })
                                }
                                className={cn(
                                  "h-7 px-2.5 text-xs",
                                  seller.isBanned
                                    ? "text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-400"
                                    : "text-rose-600 hover:bg-rose-500/10 hover:text-rose-700 dark:text-rose-400"
                                )}
                              >
                                {seller.isBanned ? (
                                  <>
                                    <ShieldCheck className="mr-1 size-3" />
                                    Restore
                                  </>
                                ) : (
                                  <>
                                    <Ban className="mr-1 size-3" />
                                    Suspend
                                  </>
                                )}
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

      {/* Reject Application Modal */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => {
            if (!busySellerId) setRejectTarget(null);
          }}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-foreground">
                Reject Seller Application
              </h2>
              <button
                type="button"
                disabled={Boolean(busySellerId)}
                onClick={() => setRejectTarget(null)}
                className="rounded-lg p-1 text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Add an optional reason for rejecting{" "}
              <strong className="text-foreground">
                {rejectTarget.businessName ||
                  rejectTarget.latestApplication?.businessName ||
                  rejectTarget.name}
              </strong>
              .
            </p>
            <textarea
              rows={3}
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              placeholder="e.g. NID document could not be verified, please resubmit..."
              className="mt-3 w-full rounded-xl border border-border bg-background p-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <div className="mt-4 flex justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                disabled={Boolean(busySellerId)}
                onClick={() => setRejectTarget(null)}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                disabled={Boolean(busySellerId)}
                onClick={() =>
                  void handleReviewApplication(
                    rejectTarget,
                    "rejected",
                    adminNote
                  )
                }
                className="bg-rose-600 text-white hover:bg-rose-700"
              >
                {busySellerId === rejectTarget._id && (
                  <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                )}
                Confirm Reject
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Suspend / Restore Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(banTarget)}
        title={
          banTarget?.nextBanned
            ? "Suspend seller account?"
            : "Restore seller account?"
        }
        description={
          banTarget?.nextBanned
            ? `${banTarget.seller.name} will be blocked from signing in, creating listings, or managing sales until restored.`
            : `${banTarget?.seller.name ?? "This seller"} will regain access to their Bodlo account and dashboard.`
        }
        confirmLabel={banTarget?.nextBanned ? "Suspend Account" : "Restore Account"}
        variant={banTarget?.nextBanned ? "destructive" : "primary"}
        loading={Boolean(banTarget && busySellerId === banTarget.seller._id)}
        onConfirm={() => void handleConfirmBan()}
        onCancel={() => {
          if (!busySellerId) setBanTarget(null);
        }}
      />

      {/* Seller Details Modal */}
      {detailsSellerId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-6 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => {
            if (!busySellerId) {
              setDetailsSellerId(null);
              setDetailsData(null);
            }
          }}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
              <div className="flex min-w-0 items-center gap-3">
                <SellerAvatar
                  src={
                    detailsData?.seller.profileImage ||
                    detailsData?.seller.image ||
                    activeDetailsSeller?.profileImage
                  }
                  name={
                    detailsData?.seller.name ||
                    activeDetailsSeller?.name ||
                    "Seller"
                  }
                  size="md"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-base font-semibold text-foreground">
                      {detailsData?.seller.name ||
                        activeDetailsSeller?.name ||
                        "Seller Details"}
                    </h2>
                    {detailsData && (
                      <SellerStatusPill
                        status={detailsData.seller.sellerStatus}
                      />
                    )}
                    {detailsData?.seller.isBanned && (
                      <span className="inline-flex items-center rounded-full bg-rose-500/10 px-2 py-0.5 text-[11px] font-medium text-rose-700 ring-1 ring-inset ring-rose-500/20 dark:text-rose-400">
                        Suspended
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {detailsData?.seller.businessName ||
                      detailsData?.latestApplication?.businessName ||
                      "No business name"}
                    {" · "}
                    {detailsData?.seller.email || activeDetailsSeller?.email}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setDetailsSellerId(null);
                  setDetailsData(null);
                }}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted"
                aria-label="Close seller details"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-5">
              {detailsLoading ? (
                <div className="flex min-h-[240px] items-center justify-center">
                  <Loader2 className="size-6 animate-spin text-muted-foreground" />
                </div>
              ) : detailsError ? (
                <div className="rounded-xl border border-dashed border-rose-500/30 p-8 text-center">
                  <AlertCircle className="mx-auto size-7 text-rose-500" />
                  <p className="mt-2 text-sm font-medium text-foreground">
                    Could not load seller details
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {detailsError}
                  </p>
                  <Button
                    size="sm"
                    onClick={() => setDetailsRetryKey((k) => k + 1)}
                    className="mt-4 bg-[#1b7a53] text-xs text-white hover:bg-[#145e40]"
                  >
                    <RefreshCw className="mr-1.5 size-3.5" />
                    Retry
                  </Button>
                </div>
              ) : detailsData ? (
                <div className="space-y-5">
                  {/* Profile Meta + Quick Actions */}
                  <div className="flex flex-col gap-3 rounded-xl border border-border bg-muted/30 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <Phone className="size-3.5" />
                        {detailsData.seller.phone ||
                          detailsData.latestApplication?.phone ||
                          "No phone"}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="size-3.5" />
                        {detailsData.seller.location ||
                          detailsData.seller.address ||
                          detailsData.latestApplication?.address ||
                          "No address"}
                      </span>
                      {detailsData.latestApplication?.nidOrDocument && (
                        <span className="font-mono">
                          NID/Doc: {detailsData.latestApplication.nidOrDocument}
                        </span>
                      )}
                    </div>

                    {activeDetailsSeller && (
                      <div className="flex flex-wrap gap-2">
                        {activeDetailsSeller.sellerStatus === "pending" &&
                          activeDetailsSeller.latestApplication?.status ===
                            "pending" && (
                            <>
                              <Button
                                size="sm"
                                disabled={busySellerId === activeDetailsSeller._id}
                                onClick={() =>
                                  void handleReviewApplication(
                                    activeDetailsSeller,
                                    "approved"
                                  )
                                }
                                className="h-7 bg-[#1b7a53] px-2.5 text-xs text-white hover:bg-[#145e40]"
                              >
                                <CheckCircle2 className="mr-1 size-3" />
                                Approve
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={busySellerId === activeDetailsSeller._id}
                                onClick={() => {
                                  setRejectTarget(activeDetailsSeller);
                                  setAdminNote("");
                                }}
                                className="h-7 px-2.5 text-xs text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
                              >
                                <XCircle className="mr-1 size-3" />
                                Reject
                              </Button>
                            </>
                          )}
                        {activeDetailsSeller.role !== "admin" && (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={busySellerId === activeDetailsSeller._id}
                            onClick={() =>
                              setBanTarget({
                                seller: activeDetailsSeller,
                                nextBanned: !activeDetailsSeller.isBanned,
                              })
                            }
                            className={cn(
                              "h-7 px-2.5 text-xs",
                              detailsData.seller.isBanned
                                ? "text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-400"
                                : "text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
                            )}
                          >
                            {detailsData.seller.isBanned ? (
                              <>
                                <ShieldCheck className="mr-1 size-3" />
                                Restore
                              </>
                            ) : (
                              <>
                                <Ban className="mr-1 size-3" />
                                Suspend
                              </>
                            )}
                          </Button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Stats Strip */}
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    <div className="rounded-xl border border-border bg-background p-3">
                      <p className="text-[11px] text-muted-foreground">
                        Listings
                      </p>
                      <p className="mt-1 text-lg font-semibold tabular-nums text-foreground">
                        {detailsData.stats.totalListings}
                      </p>
                    </div>
                    <div className="rounded-xl border border-border bg-background p-3">
                      <p className="text-[11px] text-muted-foreground">
                        Active / Sold
                      </p>
                      <p className="mt-1 text-lg font-semibold tabular-nums text-foreground">
                        {detailsData.stats.activeListings} /{" "}
                        {detailsData.stats.soldListings}
                      </p>
                    </div>
                    <div className="rounded-xl border border-border bg-background p-3">
                      <p className="text-[11px] text-muted-foreground">
                        Sales Revenue
                      </p>
                      <p className="mt-1 text-base font-semibold tabular-nums text-foreground">
                        {formatBDT(detailsData.stats.totalSalesAmount)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-border bg-background p-3">
                      <p className="text-[11px] text-muted-foreground">
                        Paid Orders
                      </p>
                      <p className="mt-1 text-lg font-semibold tabular-nums text-foreground">
                        {detailsData.stats.paidOrders}
                      </p>
                    </div>
                    <div className="rounded-xl border border-border bg-background p-3">
                      <p className="text-[11px] text-muted-foreground">
                        To Ship
                      </p>
                      <p className="mt-1 text-lg font-semibold tabular-nums text-foreground">
                        {detailsData.stats.pendingShipments}
                      </p>
                    </div>
                    <div className="rounded-xl border border-border bg-background p-3">
                      <p className="text-[11px] text-muted-foreground">
                        Rating
                      </p>
                      <p className="mt-1 flex items-center gap-1 text-base font-semibold tabular-nums text-foreground">
                        <Star className="size-3.5 fill-amber-400 text-amber-400" />
                        {detailsData.stats.totalReviews > 0
                          ? `${detailsData.stats.averageRating.toFixed(1)} (${detailsData.stats.totalReviews})`
                          : "—"}
                      </p>
                    </div>
                  </div>

                  {/* Modal Tabs */}
                  <div className="flex flex-wrap gap-1 border-b border-border">
                    {(
                      [
                        {
                          id: "listings" as const,
                          label: "Listings",
                          count: detailsData.listings.length,
                          icon: Package,
                        },
                        {
                          id: "sales" as const,
                          label: "Sales",
                          count: detailsData.sales.length,
                          icon: ShoppingBag,
                        },
                        {
                          id: "applications" as const,
                          label: "Applications",
                          count: detailsData.applications.length,
                          icon: Store,
                        },
                      ] as const
                    ).map((tab) => {
                      const Icon = tab.icon;
                      const active = detailsTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setDetailsTab(tab.id)}
                          className={cn(
                            "inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium transition-colors",
                            active
                              ? "border-[#1b7a53] text-[#1b7a53] dark:text-emerald-400"
                              : "border-transparent text-muted-foreground hover:text-foreground"
                          )}
                        >
                          <Icon className="size-3.5" />
                          {tab.label}
                          <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] tabular-nums text-muted-foreground">
                            {tab.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Tab Panels */}
                  {detailsTab === "listings" && (
                    <div className="divide-y divide-border rounded-xl border border-border bg-background">
                      {detailsData.listings.length === 0 ? (
                        <div className="py-10 text-center text-xs text-muted-foreground">
                          This seller has not posted any listings yet.
                        </div>
                      ) : (
                        detailsData.listings.map((item) => (
                          <div
                            key={item._id}
                            className="flex items-center justify-between gap-3 px-4 py-3"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <ListingThumb
                                src={item.images?.[0]}
                                alt={item.title}
                              />
                              <div className="min-w-0">
                                {item.status === "approved" ||
                                item.status === "active" ||
                                item.status === "sold" ? (
                                  <Link
                                    href={`/listings/${item._id}`}
                                    className="block truncate text-sm font-medium text-foreground hover:text-[#1b7a53] hover:underline dark:hover:text-emerald-400"
                                  >
                                    {item.title}
                                  </Link>
                                ) : (
                                  <p className="truncate text-sm font-medium text-foreground">
                                    {item.title}
                                  </p>
                                )}
                                <p className="truncate text-xs text-muted-foreground">
                                  {getCategoryLabel(item.categoryId)} ·{" "}
                                  {item.location} · {item.views} views ·{" "}
                                  {safeFormatDate(item.createdAt)}
                                </p>
                              </div>
                            </div>

                            <div className="flex shrink-0 flex-col items-end gap-1">
                              <span className="text-sm font-semibold tabular-nums text-foreground">
                                {formatBDT(item.price)}
                              </span>
                              <StatusBadge status={item.status} />
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {detailsTab === "sales" && (
                    <div className="divide-y divide-border rounded-xl border border-border bg-background">
                      {detailsData.sales.length === 0 ? (
                        <div className="py-10 text-center text-xs text-muted-foreground">
                          No sales orders recorded for this seller yet.
                        </div>
                      ) : (
                        detailsData.sales.map((order) => {
                          const listingInfo = getOrderListingInfo(order);
                          const buyerInfo = getOrderBuyerInfo(order);
                          return (
                            <div
                              key={order._id}
                              className="flex flex-col justify-between gap-2 px-4 py-3 sm:flex-row sm:items-center"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <ListingThumb
                                  src={listingInfo.image}
                                  alt={listingInfo.title}
                                />
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-medium text-foreground">
                                    {listingInfo.title}
                                  </p>
                                  <p className="truncate text-xs text-muted-foreground">
                                    Buyer: {buyerInfo.name}
                                    {buyerInfo.email
                                      ? ` (${buyerInfo.email})`
                                      : ""}
                                    {" · "}
                                    {safeFormatDate(order.createdAt)}
                                  </p>
                                  <p className="font-mono text-[10px] text-muted-foreground">
                                    Order #{order._id.slice(-8)}
                                  </p>
                                </div>
                              </div>

                              <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end sm:gap-1">
                                <span className="text-sm font-semibold tabular-nums text-foreground">
                                  {formatBDT(order.amount)}
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <StatusBadge status={order.status} />
                                  <StatusBadge status={order.paymentStatus} />
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}

                  {detailsTab === "applications" && (
                    <div className="space-y-3">
                      {detailsData.applications.length === 0 ? (
                        <div className="rounded-xl border border-border bg-background py-10 text-center text-xs text-muted-foreground">
                          No seller application records (this account may have
                          been promoted directly by an administrator).
                        </div>
                      ) : (
                        detailsData.applications.map((app) => (
                          <div
                            key={app._id}
                            className="rounded-xl border border-border bg-background p-4 text-xs"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <p className="text-sm font-semibold text-foreground">
                                  {app.businessName}
                                </p>
                                <p className="font-mono text-[11px] text-muted-foreground">
                                  NID / Document: {app.nidOrDocument}
                                </p>
                              </div>
                              <StatusBadge status={app.status} />
                            </div>
                            <p className="mt-2 leading-relaxed text-foreground/90">
                              {app.businessDescription}
                            </p>
                            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-muted-foreground">
                              <span>
                                Submitted: {safeFormatDate(app.createdAt)}
                              </span>
                              {app.reviewedAt && (
                                <span>
                                  Reviewed: {safeFormatDate(app.reviewedAt)} by{" "}
                                  {getReviewerLabel(app.reviewedBy)}
                                </span>
                              )}
                              {app.phone && <span>Phone: {app.phone}</span>}
                              {app.address && (
                                <span>Address: {app.address}</span>
                              )}
                            </div>
                            {app.adminNote && (
                              <p className="mt-2 rounded-lg bg-muted/60 px-3 py-2 text-foreground/90">
                                <strong>Admin note:</strong> {app.adminNote}
                              </p>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminSellersPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminSellersContent />
    </ProtectedRoute>
  );
}
