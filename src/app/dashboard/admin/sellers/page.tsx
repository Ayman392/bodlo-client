"use client";

import { CheckCircle2, Loader2, Store, XCircle } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ProtectedRoute } from "@/components/shared/RoleGuard";
import { Button } from "@/components/ui/button";
import { sellerApplicationsApi } from "@/lib/api";
import { formatDate, getStatusBadgeColor } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { SellerApplicationItem } from "@/types/marketplace";

const STATUS_TABS = ["all", "pending", "approved", "rejected"] as const;

function AdminSellersContent() {
  const [statusFilter, setStatusFilter] =
    useState<(typeof STATUS_TABS)[number]>("pending");
  const [applications, setApplications] = useState<SellerApplicationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadApps = useCallback(async () => {
    setLoading(true);
    try {
      const res = await sellerApplicationsApi.listAll({
        status: statusFilter === "all" ? undefined : statusFilter,
        limit: 50,
      });
      setApplications(res.data ?? []);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to load applications"
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void loadApps();
  }, [loadApps]);

  const handleReview = async (
    id: string,
    decision: "approved" | "rejected"
  ) => {
    try {
      setBusyId(id);
      await sellerApplicationsApi.review(id, {
        status: decision,
        adminNote: notes[id]?.trim() || undefined,
      });
      toast.success(`Seller application ${decision}.`);
      await loadApps();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to review application"
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Seller Applications
        </h1>
        <p className="text-sm text-muted-foreground">
          Review NID/business details and approve or reject seller requests.
        </p>
      </div>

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

      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : applications.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-12 text-center">
          <Store className="mx-auto size-9 text-muted-foreground" />
          <p className="mt-3 text-sm font-medium text-foreground">
            No {statusFilter === "all" ? "" : statusFilter} seller applications
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map((app) => {
            const applicant =
              typeof app.userId === "object" && app.userId ? app.userId : null;
            const isBusy = busyId === app._id;

            return (
              <div
                key={app._id}
                className="space-y-3 rounded-2xl border border-border bg-background p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-foreground">
                      {app.businessName}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Applicant: {applicant?.name || "User"} (
                      {applicant?.email || "—"}) • {formatDate(app.createdAt)}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase",
                      getStatusBadgeColor(app.status)
                    )}
                  >
                    {app.status}
                  </span>
                </div>

                <p className="text-sm text-muted-foreground">
                  {app.businessDescription || app.reason}
                </p>

                <div className="grid grid-cols-1 gap-2 rounded-xl border border-border bg-muted/20 p-3 text-xs sm:grid-cols-3">
                  <p>
                    <strong>NID / Doc:</strong> {app.nidOrDocument}
                  </p>
                  <p>
                    <strong>Phone:</strong> {app.phone || "—"}
                  </p>
                  <p>
                    <strong>Address:</strong> {app.address || "—"}
                  </p>
                </div>

                {app.adminNote && app.status !== "pending" && (
                  <p className="text-xs text-muted-foreground">
                    <strong>Admin Note:</strong> {app.adminNote}
                  </p>
                )}

                {app.status === "pending" && (
                  <div className="flex flex-col gap-2 border-t border-border pt-3 sm:flex-row sm:items-center">
                    <input
                      type="text"
                      value={notes[app._id] || ""}
                      onChange={(e) =>
                        setNotes((prev) => ({
                          ...prev,
                          [app._id]: e.target.value,
                        }))
                      }
                      placeholder="Optional admin note..."
                      className="h-9 flex-1 rounded-lg border border-border bg-background px-3 text-xs focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        disabled={isBusy}
                        onClick={() => void handleReview(app._id, "approved")}
                        className="bg-[#1b7a53] text-white hover:bg-[#145e40]"
                      >
                        {isBusy ? (
                          <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="mr-1.5 size-3.5" />
                        )}
                        Approve
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => void handleReview(app._id, "rejected")}
                        className="text-rose-600 hover:bg-rose-500/10"
                      >
                        <XCircle className="mr-1.5 size-3.5" />
                        Reject
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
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
