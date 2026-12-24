"use client";

import {
  CheckCircle2,
  Eye,
  Loader2,
  Package,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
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
import { listingsApi } from "@/lib/api";
import {
  invalidateDashboardCache,
  useCachedDashboardData,
} from "@/lib/dashboardCache";
import { formatBDT, formatDate } from "@/lib/format";
import type { Listing } from "@/types/marketplace";

type AdminListingSort =
  | "newest"
  | "oldest"
  | "price_asc"
  | "price_desc"
  | "views_desc"
  | "status";

function AdminListingsContent() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [statusFilter, setStatusFilter] = useState("pending");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<AdminListingSort>("newest");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [removeTarget, setRemoveTarget] = useState<Listing | null>(null);

  const {
    data: listingsData,
    setData: setListings,
    isLoading: loading,
  } = useCachedDashboardData<Listing[]>(
    `admin:listings:${sort}`,
    () =>
      listingsApi
        .listAdmin({ limit: 100, sort })
        .then((res) => res.data ?? []),
    {
      onError: (err) => {
        toast.error(err.message || "Failed to load listings");
      },
    }
  );
  const listings = useMemo(() => listingsData ?? [], [listingsData]);

  const statusOptions = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of listings) {
      const s = item.status.toLowerCase();
      counts[s] = (counts[s] ?? 0) + 1;
    }
    return [
      { label: "Pending", value: "pending", count: counts.pending ?? 0 },
      { label: "All", value: "all", count: listings.length },
      {
        label: "Approved",
        value: "approved",
        count: (counts.approved ?? 0) + (counts.active ?? 0),
      },
      { label: "Rejected", value: "rejected", count: counts.rejected ?? 0 },
      { label: "Sold", value: "sold", count: counts.sold ?? 0 },
    ];
  }, [listings]);

  const filteredListings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return listings.filter((item) => {
      const s = item.status.toLowerCase();
      if (statusFilter !== "all") {
        if (statusFilter === "approved") {
          if (s !== "approved" && s !== "active") return false;
        } else if (s !== statusFilter) {
          return false;
        }
      }
      if (!q) return true;
      const seller =
        typeof item.sellerId === "object" && item.sellerId
          ? item.sellerId
          : null;
      const category =
        typeof item.categoryId === "object" && item.categoryId
          ? item.categoryId.name
          : item.categorySlug || "";
      return (
        item.title.toLowerCase().includes(q) ||
        item._id.toLowerCase().includes(q) ||
        (seller?.name || "").toLowerCase().includes(q) ||
        (seller?.email || "").toLowerCase().includes(q) ||
        category.toLowerCase().includes(q)
      );
    });
  }, [listings, search, statusFilter]);

  useDashboardAnimations(containerRef, [
    loading,
    statusFilter,
    sort,
    filteredListings.length,
  ]);

  const handleModerate = async (
    id: string,
    payload: {
      status?: "approved" | "rejected" | "pending";
      isFeatured?: boolean;
    }
  ) => {
    const prevListings = listings;

    // Optimistic state update (< 50ms UI feedback, no full refetch)
    setListings((prev) =>
      (prev ?? []).map((item) => {
        if (item._id !== id) return item;
        const nextStatus = payload.status ?? item.status;
        const nextFeatured =
          payload.isFeatured !== undefined
            ? payload.isFeatured
            : payload.status !== undefined && payload.status !== "approved"
              ? false
              : item.isFeatured;
        return {
          ...item,
          status: nextStatus,
          isFeatured: nextFeatured,
        };
      })
    );
    setBusyId(id);

    try {
      await listingsApi.moderate(id, payload);
      invalidateDashboardCache("admin:listings");
      invalidateDashboardCache("admin:analytics");
      invalidateDashboardCache("seller:listings");
      toast.success("Listing updated.");
    } catch (err) {
      // Roll back on failure
      setListings(prevListings);
      toast.error(
        err instanceof Error ? err.message : "Failed to moderate listing"
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmRemove = async () => {
    if (!removeTarget) return;
    const target = removeTarget;
    setBusyId(target._id);

    try {
      await listingsApi.removeAdmin(target._id);
      setListings((prev) => (prev ?? []).filter((item) => item._id !== target._id));
      invalidateDashboardCache("admin:listings");
      invalidateDashboardCache("admin:analytics");
      invalidateDashboardCache("seller:listings");
      toast.success("Listing removed.");
      setRemoveTarget(null);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to remove listing"
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = () => {
    exportRowsToCsv(
      "bodlo-admin-listings.csv",
      ["ID", "Title", "Seller", "Category", "Price (BDT)", "Status", "Featured", "Created"],
      filteredListings.map((item) => {
        const seller =
          typeof item.sellerId === "object" && item.sellerId
            ? item.sellerId.name
            : "—";
        const category =
          typeof item.categoryId === "object" && item.categoryId
            ? item.categoryId.name
            : item.categorySlug || "—";
        return [
          item._id,
          item.title,
          seller,
          category,
          item.price,
          item.status,
          item.isFeatured ? "Yes" : "No",
          formatDate(item.createdAt),
        ];
      })
    );
  };

  const isFiltered = Boolean(search.trim() || statusFilter !== "all");

  return (
    <div ref={containerRef} className="space-y-4">
      <div data-animate-enter>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Listing Moderation
        </h1>
        <p className="text-xs text-muted-foreground">
          Approve, reject, preview, or feature seller listings across the
          marketplace.
        </p>
      </div>

      <TableToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by title, ID, seller, or category..."
        statusOptions={statusOptions}
        activeStatus={statusFilter}
        onStatusChange={setStatusFilter}
        secondaryFilter={
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as AdminListingSort)}
            aria-label="Sort listings"
            className="h-9 rounded-lg border border-border bg-background px-3 text-xs text-foreground outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
          >
            <option value="newest">Sort: Newest</option>
            <option value="oldest">Sort: Oldest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="views_desc">Most Viewed</option>
            <option value="status">Sort: Status</option>
          </select>
        }
        shownCount={filteredListings.length}
        totalCount={listings.length}
        onExportCsv={filteredListings.length > 0 ? handleExportCsv : undefined}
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
          {filteredListings.length === 0 ? (
            <TableEmptyState
              icon={<Package className="size-5" />}
              title={
                isFiltered
                  ? "No matching listings"
                  : "No listings submitted yet"
              }
              description={
                isFiltered
                  ? "No listings match your current search or moderation status."
                  : "Seller listings will appear here for review."
              }
              isFiltered={isFiltered}
              onResetFilters={() => {
                setSearch("");
                setStatusFilter("all");
              }}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-sm">
                <thead className="border-b bg-muted/50 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Listing</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3 text-right">Price</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredListings.map((item) => {
                    const seller =
                      typeof item.sellerId === "object" && item.sellerId
                        ? item.sellerId
                        : null;
                    const category =
                      typeof item.categoryId === "object" && item.categoryId
                        ? item.categoryId.name
                        : item.categorySlug || "—";
                    const isBusy = busyId === item._id;

                    return (
                      <tr
                        key={item._id}
                        className="transition-colors hover:bg-muted/40"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3 min-w-[220px]">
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
                                className="block max-w-[230px] truncate font-medium text-foreground hover:underline"
                              >
                                {item.title}
                              </Link>
                              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                <span className="truncate">
                                  {seller?.businessName || seller?.name || "Seller"}
                                </span>
                                {item.isFeatured && (
                                  <span className="rounded bg-emerald-500/10 px-1.5 py-px text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
                                    Featured
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                          {category}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-foreground">
                          {formatBDT(item.price)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <StatusBadge status={item.status} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                          {formatDate(item.createdAt)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <Link
                              href={`/listings/${item._id}`}
                              title="Preview listing"
                              className="inline-flex h-7 items-center gap-1 rounded-lg border border-border px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                            >
                              <Eye className="size-3" />
                              Preview
                            </Link>
                            {item.status !== "sold" &&
                              item.status !== "approved" && (
                                <Button
                                  size="sm"
                                  disabled={isBusy}
                                  onClick={() =>
                                    void handleModerate(item._id, {
                                      status: "approved",
                                    })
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
                              )}
                            {item.status !== "sold" &&
                              item.status !== "rejected" && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  disabled={isBusy}
                                  onClick={() =>
                                    void handleModerate(item._id, {
                                      status: "rejected",
                                    })
                                  }
                                  className="h-7 px-2.5 text-xs text-rose-600 hover:bg-rose-500/10 hover:text-rose-700 dark:text-rose-400"
                                >
                                  <XCircle className="mr-1 size-3" />
                                  Reject
                                </Button>
                              )}
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={isBusy}
                              title={
                                item.isFeatured
                                  ? "Remove from featured"
                                  : "Mark as featured"
                              }
                              aria-label={
                                item.isFeatured ? "Unfeature" : "Feature"
                              }
                              onClick={() =>
                                void handleModerate(item._id, {
                                  isFeatured: !item.isFeatured,
                                })
                              }
                              className="h-7 w-7 p-0"
                            >
                              <Sparkles
                                className={
                                  item.isFeatured
                                    ? "size-3.5 fill-amber-500 text-amber-500"
                                    : "size-3.5"
                                }
                              />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={isBusy}
                              title="Remove listing"
                              onClick={() => setRemoveTarget(item)}
                              className="h-7 px-2 text-xs text-rose-600 hover:bg-rose-500/10 hover:text-rose-700 dark:text-rose-400"
                            >
                              <Trash2 className="mr-1 size-3" />
                              Remove
                            </Button>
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

      <ConfirmDialog
        open={Boolean(removeTarget)}
        title="Remove listing?"
        description={`Permanently remove "${removeTarget?.title ?? "this listing"}" from Bodlo? Listings with active or delivered orders cannot be removed.`}
        confirmLabel="Remove Listing"
        variant="destructive"
        loading={Boolean(removeTarget && busyId === removeTarget._id)}
        onConfirm={() => void handleConfirmRemove()}
        onCancel={() => {
          if (removeTarget && busyId === removeTarget._id) return;
          setRemoveTarget(null);
        }}
      />
    </div>
  );
}

export default function AdminListingsPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminListingsContent />
    </ProtectedRoute>
  );
}
