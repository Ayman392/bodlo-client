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
import { useCallback, useEffect, useRef, useState, type SyntheticEvent } from "react";
import { toast } from "sonner";
import { CloudinaryUploader } from "@/components/dashboard/CloudinaryUploader";
import { useDashboardAnimations } from "@/components/dashboard/DashboardMotion";
import { ProtectedRoute } from "@/components/shared/RoleGuard";
import { Button } from "@/components/ui/button";
import { listingsApi } from "@/lib/api";
import { formatBDT, formatDate, getStatusBadgeColor } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Listing, ListingCondition } from "@/types/marketplace";

const STATUS_TABS = ["all", "approved", "pending", "sold", "rejected"] as const;

function SellerListingsContent() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [statusFilter, setStatusFilter] =
    useState<(typeof STATUS_TABS)[number]>("all");
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useDashboardAnimations(containerRef, [loading, statusFilter, listings.length]);

  // Edit modal state
  const [editing, setEditing] = useState<Listing | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editCondition, setEditCondition] = useState<ListingCondition>("good");
  const [editLocation, setEditLocation] = useState("");
  const [editNegotiable, setEditNegotiable] = useState(false);
  const [editImages, setEditImages] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const loadListings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listingsApi.getMine({
        status: statusFilter === "all" ? undefined : statusFilter,
        limit: 50,
      });
      setListings(res.data ?? []);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to load listings"
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void loadListings();
  }, [loadListings]);

  const openEditModal = (listing: Listing) => {
    setEditing(listing);
    setEditTitle(listing.title);
    setEditDescription(listing.description);
    setEditPrice(String(listing.price));
    setEditCondition(listing.condition);
    setEditLocation(listing.location);
    setEditNegotiable(Boolean(listing.isNegotiable));
    setEditImages(listing.images ?? []);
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
      });
      toast.success("Listing updated successfully.");
      setEditing(null);
      await loadListings();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update listing"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (listing: Listing) => {
    if (listing.status === "sold") return;
    if (!window.confirm(`Delete "${listing.title}" permanently?`)) return;

    try {
      setDeletingId(listing._id);
      await listingsApi.remove(listing._id);
      toast.success("Listing deleted.");
      setListings((prev) => prev.filter((item) => item._id !== listing._id));
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete listing"
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div ref={containerRef} className="space-y-6">
      <div
        data-animate-enter
        className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
      >
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            My Listings
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage your pre-owned inventory, edit prices (triggers price-drop
            alerts), or remove unsold items.
          </p>
        </div>
        <Link href="/dashboard/seller/listings/new">
          <Button className="bg-[#1b7a53] text-white hover:bg-[#145e40]">
            <Plus className="mr-1.5 size-4" />
            Create Listing
          </Button>
        </Link>
      </div>

      {/* Status Filter Tabs */}
      <div data-animate-enter className="flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setStatusFilter(tab)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-xs font-medium capitalize transition-colors",
              statusFilter === tab
                ? "border-[#1b7a53] bg-[#1b7a53] text-white"
                : "border-border bg-background text-muted-foreground hover:text-foreground"
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : listings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-12 text-center">
          <Package className="mx-auto size-9 text-muted-foreground" />
          <p className="mt-3 text-sm font-medium text-foreground">
            No {statusFilter === "all" ? "" : statusFilter} listings found
          </p>
          <Link href="/dashboard/seller/listings/new" className="mt-4 inline-block">
            <Button variant="outline" size="sm">
              Create your first listing
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {listings.map((item) => (
            <div
              key={item._id}
              data-animate-enter
              className="flex flex-col gap-4 rounded-2xl border border-border bg-background p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                {item.images?.[0] ? (
                  <img
                    src={item.images[0]}
                    alt={item.title}
                    className="size-16 shrink-0 rounded-xl border border-border object-cover"
                  />
                ) : (
                  <div className="grid size-16 shrink-0 place-items-center rounded-xl border border-border bg-muted text-muted-foreground">
                    <Package className="size-5" />
                  </div>
                )}

                <div className="min-w-0 space-y-1">
                  <Link
                    href={`/listings/${item._id}`}
                    className="block truncate text-sm font-semibold text-foreground hover:underline"
                  >
                    {item.title}
                  </Link>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">
                      {formatBDT(item.price)}
                    </span>
                    <span>•</span>
                    <span className="capitalize">{item.condition}</span>
                    <span>•</span>
                    <span>{item.location}</span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <Eye className="size-3" />
                      {item.views}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase",
                        getStatusBadgeColor(item.status)
                      )}
                    >
                      {item.status}
                    </span>
                    {item.isFeatured && (
                      <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                        Featured
                      </span>
                    )}
                    <span className="text-[11px] text-muted-foreground">
                      {formatDate(item.createdAt)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openEditModal(item)}
                  disabled={item.status === "sold"}
                >
                  <Pencil className="mr-1.5 size-3.5" />
                  Edit
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={item.status === "sold" || deletingId === item._id}
                  onClick={() => void handleDelete(item)}
                  className="text-rose-600 hover:bg-rose-500/10 hover:text-rose-700 dark:text-rose-400"
                >
                  {deletingId === item._id ? (
                    <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="mr-1.5 size-3.5" />
                  )}
                  Delete
                </Button>
              </div>
            </div>
          ))}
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
                  Images
                </label>
                <CloudinaryUploader
                  images={editImages}
                  onChange={setEditImages}
                />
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
