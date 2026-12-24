"use client";

import {
  Eye,
  Loader2,
  Package,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import {
  useMemo,
  useRef,
  useState,
  type SyntheticEvent,
} from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog";
import { useDashboardAnimations } from "@/components/dashboard/DashboardMotion";
import { ImageUploader } from "@/components/dashboard/ImageUploader";
import {
  recordToSpecsArray,
  SpecificationsEditor,
  specsArrayToRecord,
  type SpecRow,
} from "@/components/dashboard/SpecificationsEditor";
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
import type { Listing, ListingCondition } from "@/types/marketplace";

function SellerListingsContent() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Listing | null>(null);

  // Edit modal state
  const [editing, setEditing] = useState<Listing | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editCondition, setEditCondition] = useState<ListingCondition>("good");
  const [editLocation, setEditLocation] = useState("");
  const [editNegotiable, setEditNegotiable] = useState(false);
  const [editImages, setEditImages] = useState<string[]>([]);
  const [editSpecs, setEditSpecs] = useState<SpecRow[]>([]);
  const [saving, setSaving] = useState(false);

  const {
    data: listingsData,
    setData: setListings,
    isLoading: loading,
    refetch,
  } = useCachedDashboardData<Listing[]>(
    "seller:listings",
    () => listingsApi.getMine({ limit: 50 }).then((res) => res.data ?? []),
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
      { label: "All", value: "all", count: listings.length },
      {
        label: "Approved",
        value: "approved",
        count: (counts.approved ?? 0) + (counts.active ?? 0),
      },
      { label: "Pending", value: "pending", count: counts.pending ?? 0 },
      { label: "Sold", value: "sold", count: counts.sold ?? 0 },
      { label: "Rejected", value: "rejected", count: counts.rejected ?? 0 },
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
      const categoryName =
        typeof item.categoryId === "object" && item.categoryId
          ? item.categoryId.name
          : item.categorySlug || "";
      return (
        item.title.toLowerCase().includes(q) ||
        item._id.toLowerCase().includes(q) ||
        categoryName.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q)
      );
    });
  }, [listings, search, statusFilter]);

  useDashboardAnimations(containerRef, [
    loading,
    statusFilter,
    filteredListings.length,
  ]);

  const openEditModal = (listing: Listing) => {
    setEditing(listing);
    setEditTitle(listing.title);
    setEditDescription(listing.description);
    setEditPrice(String(listing.price));
    setEditCondition(listing.condition);
    setEditLocation(listing.location);
    setEditNegotiable(Boolean(listing.isNegotiable));
    setEditImages(listing.images ?? []);
    setEditSpecs(recordToSpecsArray(listing.specifications));
  };

  const handleSaveEdit = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editing) return;
    if (editImages.length === 0) {
      toast.error("At least one image is required.");
      return;
    }

    try {
      setSaving(true);
      await listingsApi.update(editing._id, {
        title: editTitle.trim(),
        description: editDescription.trim(),
        price: Number(editPrice),
        condition: editCondition,
        location: editLocation.trim(),
        isNegotiable: editNegotiable,
        images: editImages,
        specifications: specsArrayToRecord(editSpecs),
      });
      invalidateDashboardCache("seller:listings");
      invalidateDashboardCache("seller:analytics");
      invalidateDashboardCache("admin:listings");
      toast.success("Listing updated successfully.");
      setEditing(null);
      await refetch({ force: true, silent: true });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update listing"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleteTarget.status === "sold") return;
    const target = deleteTarget;

    try {
      setDeletingId(target._id);
      await listingsApi.remove(target._id);
      invalidateDashboardCache("seller:listings");
      invalidateDashboardCache("seller:analytics");
      invalidateDashboardCache("admin:listings");
      toast.success("Listing deleted.");
      setListings((prev) =>
        (prev ?? []).filter((item) => item._id !== target._id)
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete listing"
      );
    } finally {
      setDeletingId(null);
      setDeleteTarget(null);
    }
  };

  const handleExportCsv = () => {
    exportRowsToCsv(
      "bodlo-seller-listings.csv",
      [
        "ID",
        "Title",
        "Category",
        "Price (BDT)",
        "Condition",
        "Status",
        "Views",
        "Created",
      ],
      filteredListings.map((item) => {
        const categoryName =
          typeof item.categoryId === "object" && item.categoryId
            ? item.categoryId.name
            : item.categorySlug || "—";
        return [
          item._id,
          item.title,
          categoryName,
          item.price,
          item.condition,
          item.status,
          item.views,
          formatDate(item.createdAt),
        ];
      })
    );
  };

  const isFiltered = Boolean(search.trim() || statusFilter !== "all");

  return (
    <div ref={containerRef} className="space-y-4">
      <div
        data-animate-enter
        className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between"
      >
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            My Listings
          </h1>
          <p className="text-xs text-muted-foreground">
            Manage your pre-owned inventory, edit prices (triggers price-drop
            alerts), or remove unsold items.
          </p>
        </div>
        <Link href="/dashboard/seller/listings/create">
          <Button
            size="sm"
            className="bg-[#1b7a53] text-white hover:bg-[#145e40]"
          >
            <Plus className="mr-1.5 size-4" />
            Create Listing
          </Button>
        </Link>
      </div>

      <TableToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by title, ID, category, or location..."
        statusOptions={statusOptions}
        activeStatus={statusFilter}
        onStatusChange={setStatusFilter}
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
              title={isFiltered ? "No matching listings" : "No listings yet"}
              description={
                isFiltered
                  ? "No listings match your current search or status filter."
                  : "Create your first pre-owned listing to start selling on Bodlo."
              }
              isFiltered={isFiltered}
              onResetFilters={() => {
                setSearch("");
                setStatusFilter("all");
              }}
              action={
                !isFiltered ? (
                  <Link href="/dashboard/seller/listings/create">
                    <Button
                      size="sm"
                      className="bg-[#1b7a53] text-white hover:bg-[#145e40]"
                    >
                      Create Listing
                    </Button>
                  </Link>
                ) : undefined
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-sm">
                <thead className="border-b bg-muted/50 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Listing</th>
                    <th className="px-4 py-3 text-right">Price</th>
                    <th className="px-4 py-3">Condition</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Views / Date</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredListings.map((item) => {
                    const categoryName =
                      typeof item.categoryId === "object" && item.categoryId
                        ? item.categoryId.name
                        : item.categorySlug || "Uncategorized";
                    const isSold = item.status === "sold";
                    const isDeleting = deletingId === item._id;

                    return (
                      <tr
                        key={item._id}
                        className="transition-colors hover:bg-muted/40"
                      >
                        <td className="px-4 py-3">
                          <div className="flex min-w-[220px] items-center gap-3">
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
                                className="block max-w-[240px] truncate font-medium text-foreground hover:underline"
                              >
                                {item.title}
                              </Link>
                              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                <span className="truncate">{categoryName}</span>
                                {item.isFeatured && (
                                  <span className="rounded bg-emerald-500/10 px-1.5 py-px text-[10px] font-medium text-emerald-700 dark:text-emerald-300">
                                    Featured
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-foreground">
                          {formatBDT(item.price)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs capitalize text-muted-foreground">
                          {item.condition}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <StatusBadge status={item.status} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                          <p className="inline-flex items-center gap-1 font-medium tabular-nums text-foreground">
                            <Eye className="size-3 text-muted-foreground" />
                            {item.views}
                          </p>
                          <p>{formatDate(item.createdAt)}</p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <Link
                              href={`/listings/${item._id}`}
                              title="View listing"
                              aria-label="View listing"
                              className="grid size-8 place-items-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                            >
                              <Eye className="size-3.5" />
                            </Link>
                            {isSold ? (
                              <Button
                                variant="outline"
                                size="sm"
                                disabled
                                title="Sold listings cannot be edited"
                                aria-label="Edit listing disabled"
                                className="size-8 p-0"
                              >
                                <Pencil className="size-3.5" />
                              </Button>
                            ) : (
                              <Link
                                href={`/dashboard/seller/listings/${item._id}/edit`}
                                title="Edit listing"
                                aria-label="Edit listing"
                                className="grid size-8 place-items-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                              >
                                <Pencil className="size-3.5" />
                              </Link>
                            )}
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={isSold || isDeleting}
                              onClick={() => {
                                if (!isSold) setDeleteTarget(item);
                              }}
                              title="Delete listing"
                              aria-label="Delete listing"
                              className="size-8 p-0 text-rose-600 hover:bg-rose-500/10 hover:text-rose-700 dark:text-rose-400"
                            >
                              {isDeleting ? (
                                <Loader2 className="size-3.5 animate-spin" />
                              ) : (
                                <Trash2 className="size-3.5" />
                              )}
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

      {/* Edit Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => {
            if (!saving) setEditing(null);
          }}
        >
          <div
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-border bg-background p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="text-lg font-semibold text-foreground">
                Edit Listing
              </h2>
              <button
                type="button"
                disabled={saving}
                onClick={() => setEditing(null)}
                className="rounded-lg p-1 text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => void handleSaveEdit(e)}
              className="mt-4 space-y-4"
            >
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-foreground">
                    Price (BDT)
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-foreground">
                    Condition
                  </label>
                  <select
                    value={editCondition}
                    onChange={(e) =>
                      setEditCondition(e.target.value as ListingCondition)
                    }
                    className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="like-new">Like New</option>
                    <option value="good">Good</option>
                    <option value="fair">Fair</option>
                    <option value="new">New</option>
                    <option value="used">Used</option>
                    <option value="refurbished">Refurbished</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-foreground">
                    Location
                  </label>
                  <input
                    type="text"
                    required
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                    className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
                <input
                  type="checkbox"
                  checked={editNegotiable}
                  onChange={(e) => setEditNegotiable(e.target.checked)}
                  className="size-4 accent-[#1b7a53]"
                />
                Price is negotiable
              </label>

              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">
                  Description
                </label>
                <textarea
                  rows={3}
                  required
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background p-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-foreground">
                  Photos
                </label>
                <ImageUploader
                  images={editImages}
                  onChange={setEditImages}
                  maxImages={6}
                />
              </div>

              <div className="border-t border-border pt-3">
                <label className="mb-1.5 block text-xs font-medium text-foreground">
                  Specifications (Optional)
                </label>
                <SpecificationsEditor rows={editSpecs} onChange={setEditSpecs} />
              </div>

              <div className="flex justify-end gap-2 border-t border-border pt-4">
                <Button
                  type="button"
                  variant="ghost"
                  disabled={saving}
                  onClick={() => setEditing(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={saving}
                  className="bg-[#1b7a53] text-white hover:bg-[#145e40]"
                >
                  {saving ? (
                    <>
                      <Loader2 className="mr-1.5 size-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save Changes"
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete listing?"
        description={`Permanently delete "${deleteTarget?.title ?? "this listing"}"? This action cannot be undone.`}
        confirmLabel="Delete Listing"
        variant="destructive"
        loading={Boolean(deleteTarget && deletingId === deleteTarget._id)}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => {
          if (!deletingId) setDeleteTarget(null);
        }}
      />
    </div>
  );
}

export default function SellerListingsPage() {
  return (
    <ProtectedRoute requireApprovedSeller>
      <SellerListingsContent />
    </ProtectedRoute>
  );
}
