"use client";

import { CheckCircle2, Loader2, Store, X, XCircle } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useDashboardAnimations } from "@/components/dashboard/DashboardMotion";
import {
  exportRowsToCsv,
  StatusBadge,
  TableEmptyState,
  TableToolbar,
} from "@/components/dashboard/TablePrimitives";
import { ProtectedRoute } from "@/components/shared/RoleGuard";
import { Button } from "@/components/ui/button";
import { sellerApplicationsApi } from "@/lib/api";
import {
  invalidateDashboardCache,
  useCachedDashboardData,
} from "@/lib/dashboardCache";
import { formatDate } from "@/lib/format";
import type { SellerApplicationItem } from "@/types/marketplace";

function AdminSellersContent() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("pending");
  const [busyId, setBusyId] = useState<string | null>(null);

  // Optional review note modal for Reject / Approve with feedback
  const [reviewTarget, setReviewTarget] = useState<{
    app: SellerApplicationItem;
    decision: "approved" | "rejected";
  } | null>(null);
  const [adminNote, setAdminNote] = useState("");

  const {
    data: applicationsData,
    setData: setApplications,
    isLoading: loading,
  } = useCachedDashboardData<SellerApplicationItem[]>(
    "admin:sellers",
    () => sellerApplicationsApi.listAll({ limit: 100 }).then((res) => res.data ?? []),
    {
      onError: (err) => {
        toast.error(err.message || "Failed to load applications");
      },
    }
  );
  const applications = useMemo(() => applicationsData ?? [], [applicationsData]);

  const statusOptions = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const app of applications) {
      const s = (app.status || "").toLowerCase();
      counts[s] = (counts[s] ?? 0) + 1;
    }
    return [
      { label: "Pending", value: "pending", count: counts.pending ?? 0 },
      { label: "All", value: "all", count: applications.length },
      { label: "Approved", value: "approved", count: counts.approved ?? 0 },
      { label: "Rejected", value: "rejected", count: counts.rejected ?? 0 },
    ];
  }, [applications]);

  const filteredApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications.filter((app) => {
      if (statusFilter !== "all" && app.status !== statusFilter) return false;
      if (!q) return true;
      const applicant =
        typeof app.userId === "object" && app.userId ? app.userId : null;
      return (
        app._id.toLowerCase().includes(q) ||
        app.businessName.toLowerCase().includes(q) ||
        (applicant?.name || "").toLowerCase().includes(q) ||
        (applicant?.email || "").toLowerCase().includes(q) ||
        (app.address || "").toLowerCase().includes(q)
      );
    });
  }, [applications, search, statusFilter]);

  useDashboardAnimations(containerRef, [
    loading,
    statusFilter,
    filteredApps.length,
  ]);

  const handleReview = async (
    id: string,
    decision: "approved" | "rejected",
    note?: string
  ) => {
    const prevApps = applications;
    const trimmedNote = note?.trim();

    // Optimistic state update (< 50ms UI feedback, no full refetch)
    setApplications((prev) =>
      (prev ?? []).map((app) =>
        app._id === id
          ? {
              ...app,
              status: decision,
              adminNote: trimmedNote || app.adminNote,
            }
          : app
      )
    );
    setReviewTarget(null);
    setAdminNote("");
    setBusyId(id);

    try {
      await sellerApplicationsApi.review(id, {
        status: decision,
        adminNote: trimmedNote || undefined,
      });
      invalidateDashboardCache("admin:analytics");
      invalidateDashboardCache("admin:users");
      toast.success(`Seller application ${decision}.`);
    } catch (err) {
      // Roll back on failure
      setApplications(prevApps);
      toast.error(
        err instanceof Error ? err.message : "Failed to review application"
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = () => {
    exportRowsToCsv(
      "bodlo-seller-applications.csv",
      ["ID", "Applicant", "Email", "Shop Name", "Location", "NID / Doc", "Status", "Submitted"],
      filteredApps.map((app) => {
        const applicant =
          typeof app.userId === "object" && app.userId ? app.userId : null;
        return [
          app._id,
          applicant?.name || "—",
          applicant?.email || "—",
          app.businessName,
          app.address || "—",
          app.nidOrDocument,
          app.status,
          formatDate(app.createdAt),
        ];
      })
    );
  };

  const isFiltered = Boolean(search.trim() || statusFilter !== "all");

  return (
    <div ref={containerRef} className="space-y-4">
      <div data-animate-enter>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Seller Applications
        </h1>
        <p className="text-xs text-muted-foreground">
          Review NID/business details and approve or reject seller requests.
        </p>
      </div>

      <TableToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by applicant, email, shop, or location..."
        statusOptions={statusOptions}
        activeStatus={statusFilter}
        onStatusChange={setStatusFilter}
        shownCount={filteredApps.length}
        totalCount={applications.length}
        onExportCsv={filteredApps.length > 0 ? handleExportCsv : undefined}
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
          {filteredApps.length === 0 ? (
            <TableEmptyState
              icon={<Store className="size-5" />}
              title={
                isFiltered
                  ? "No matching applications"
                  : "No seller applications yet"
              }
              description={
                isFiltered
                  ? "No applications match your current search or status tab."
                  : "Submitted seller applications will appear here for review."
              }
              isFiltered={isFiltered}
              onResetFilters={() => {
                setSearch("");
                setStatusFilter("all");
              }}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-sm">
                <thead className="border-b bg-muted/50 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Applicant</th>
                    <th className="px-4 py-3">Shop / Business</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Submitted</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredApps.map((app) => {
                    const applicant =
                      typeof app.userId === "object" && app.userId
                        ? app.userId
                        : null;
                    const isBusy = busyId === app._id;

                    return (
                      <tr
                        key={app._id}
                        className="transition-colors hover:bg-muted/40"
                      >
                        <td className="px-4 py-3">
                          <p className="font-medium text-foreground">
                            {applicant?.name || "User"}
                          </p>
                          <p className="max-w-[200px] truncate text-xs text-muted-foreground">
                            {applicant?.email || "—"}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="max-w-[200px] truncate font-medium text-foreground">
                            {app.businessName}
                          </p>
                          <p className="max-w-[200px] truncate font-mono text-[11px] text-muted-foreground">
                            NID/Doc: {app.nidOrDocument}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          <p className="max-w-[160px] truncate">
                            {app.address || "—"}
                          </p>
                          {app.phone && <p>{app.phone}</p>}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                          {formatDate(app.createdAt)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <StatusBadge status={app.status || "pending"} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          {app.status === "pending" ? (
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <Button
                                size="sm"
                                disabled={isBusy}
                                onClick={() =>
                                  void handleReview(app._id, "approved")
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
                                  setReviewTarget({ app, decision: "rejected" });
                                  setAdminNote("");
                                }}
                                className="h-7 px-2.5 text-xs text-rose-600 hover:bg-rose-500/10 hover:text-rose-700 dark:text-rose-400"
                              >
                                <XCircle className="mr-1 size-3" />
                                Reject
                              </Button>
                            </div>
                          ) : (
                            <span
                              title={app.adminNote || undefined}
                              className="max-w-[160px] truncate text-xs text-muted-foreground"
                            >
                              {app.adminNote || "Reviewed"}
                            </span>
                          )}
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

      {/* Reject Note Modal */}
      {reviewTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => {
            if (!busyId) setReviewTarget(null);
          }}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-border bg-background p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-foreground">
                Reject Seller Application
              </h2>
              <button
                type="button"
                disabled={Boolean(busyId)}
                onClick={() => setReviewTarget(null)}
                className="rounded-lg p-1 text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Add an optional reason for rejecting{" "}
              <strong className="text-foreground">
                {reviewTarget.app.businessName}
              </strong>
              .
            </p>
            <textarea
              rows={3}
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              placeholder="e.g. NID photo is unreadable, please resubmit..."
              className="mt-3 w-full rounded-xl border border-border bg-background p-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <div className="mt-4 flex justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                disabled={Boolean(busyId)}
                onClick={() => setReviewTarget(null)}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                disabled={Boolean(busyId)}
                onClick={() =>
                  void handleReview(
                    reviewTarget.app._id,
                    reviewTarget.decision,
                    adminNote
                  )
                }
                className="bg-rose-600 text-white hover:bg-rose-700"
              >
                {busyId === reviewTarget.app._id && (
                  <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                )}
                Confirm Reject
              </Button>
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
