"use client";

import {
  CheckCircle2,
  Loader2,
  Package,
  Search,
  Sparkles,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ProtectedRoute } from "@/components/shared/RoleGuard";
import { Button } from "@/components/ui/button";
import { listingsApi } from "@/lib/api";
import { formatBDT, formatDate, getStatusBadgeColor } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Listing } from "@/types/marketplace";

const STATUS_TABS = [
  "all",
  "pending",
  "approved",
  "rejected",
  "sold",
] as const;

function AdminListingsContent() {
  const [statusFilter, setStatusFilter] =
    useState<(typeof STATUS_TABS)[number]>("pending");
  const [search, setSearch] = useState("");
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadListings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listingsApi.listAdmin({
        status: statusFilter === "all" ? undefined : statusFilter,
        search: search.trim() || undefined,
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
  }, [statusFilter, search]);

  useEffect(() => {
    const timer = setTimeout(() => void loadListings(), 250);
    return () => clearTimeout(timer);
  }, [loadListings]);

  const handleModerate = async (
    id: string,
    payload: { status?: "approved" | "rejected" | "pending"; isFeatured?: boolean }
  ) => {
    try {
      setBusyId(id);
      await listingsApi.moderate(id, payload);
      toast.success("Listing updated.");
      await loadListings();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to moderate listing"
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Listing Moderation
        </h1>
        <p className="text-sm text-muted-foreground">
          Approve, reject, or feature seller listings across the marketplace.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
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

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search listings..."
            className="h-9 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-xs focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : listings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-12 text-center">
          <Package className="mx-auto size-9 text-muted-foreground" />
          <p className="mt-3 text-sm font-medium text-foreground">
            No matching listings found
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {listings.map((item) => {
            const seller =
              typeof item.sellerId === "object" && item.sellerId
                ? item.sellerId
                : null;
            const isBusy = busyId === item._id;

            return (
              <div
                key={item._id}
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
                    <p className="text-xs text-muted-foreground">
                      <strong className="text-foreground">
                        {formatBDT(item.price)}
                      </strong>{" "}
                      • Seller: {seller?.name || "Unknown"} • {item.location} •{" "}
                      {formatDate(item.createdAt)}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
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
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {item.status !== "sold" && item.status !== "approved" && (
                    <Button
                      size="sm"
                      disabled={isBusy}
                      onClick={() =>
                        void handleModerate(item._id, { status: "approved" })
                      }
                      className="bg-[#1b7a53] text-white hover:bg-[#145e40]"
                    >
                      <CheckCircle2 className="mr-1.5 size-3.5" />
                      Approve
                    </Button>
                  )}
                  {item.status !== "sold" && item.status !== "rejected" && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isBusy}
                      onClick={() =>
                        void handleModerate(item._id, { status: "rejected" })
                      }
                      className="text-rose-600 hover:bg-rose-500/10"
                    >
                      <XCircle className="mr-1.5 size-3.5" />
                      Reject
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={isBusy}
                    onClick={() =>
                      void handleModerate(item._id, {
                        isFeatured: !item.isFeatured,
                      })
                    }
                  >
                    <Sparkles className="mr-1.5 size-3.5" />
                    {item.isFeatured ? "Unfeature" : "Feature"}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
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
