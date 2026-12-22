"use client";

import { Loader2, Users } from "lucide-react";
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
import { UserDetailsDrawer } from "@/components/dashboard/UserDetailsDrawer";
import { ProtectedRoute } from "@/components/shared/RoleGuard";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { adminApi } from "@/lib/api";
import {
  invalidateDashboardCache,
  useCachedDashboardData,
} from "@/lib/dashboardCache";
import { formatDate } from "@/lib/format";
import type { AdminUser } from "@/types/marketplace";

type ConfirmAction = {
  type: "ban" | "promote";
  user: AdminUser;
} | null;

function AdminUsersContent() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { user: currentAdmin } = useAuth();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const {
    data: usersData,
    setData: setUsers,
    isLoading: loading,
  } = useCachedDashboardData<AdminUser[]>(
    "admin:users",
    () => adminApi.getUsers({ limit: 200 }).then((res) => res.data ?? []),
    {
      onError: (err) => {
        toast.error(err.message || "Failed to load users");
      },
    }
  );
  const users = useMemo(() => usersData ?? [], [usersData]);

  const statusOptions = useMemo(() => {
    let activeCount = 0;
    let bannedCount = 0;
    for (const u of users) {
      if (u.isBanned) bannedCount += 1;
      else activeCount += 1;
    }
    return [
      { label: "All", value: "all", count: users.length },
      { label: "Active", value: "active", count: activeCount },
      { label: "Banned", value: "banned", count: bannedCount },
    ];
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (statusFilter === "active" && u.isBanned) return false;
      if (statusFilter === "banned" && !u.isBanned) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
      );
    });
  }, [users, search, statusFilter]);

  useDashboardAnimations(containerRef, [
    loading,
    statusFilter,
    filteredUsers.length,
  ]);

  const handleConfirm = async () => {
    if (!confirmAction) return;
    const { type, user: target } = confirmAction;
    const prevUsers = users;
    const prevSelected = selectedUser;

    setConfirmAction(null);
    setBusyId(target._id);

    if (type === "ban") {
      const nextBanned = !target.isBanned;
      setUsers((prev) =>
        (prev ?? []).map((u) =>
          u._id === target._id ? { ...u, isBanned: nextBanned } : u
        )
      );
      setSelectedUser((prev) =>
        prev && prev._id === target._id ? { ...prev, isBanned: nextBanned } : prev
      );

      try {
        await adminApi.toggleBanUser(target._id, nextBanned);
        invalidateDashboardCache("admin:analytics");
        toast.success(
          nextBanned
            ? `${target.name} has been banned.`
            : `${target.name} has been unbanned.`
        );
      } catch (err) {
        setUsers(prevUsers);
        setSelectedUser(prevSelected);
        toast.error(
          err instanceof Error ? err.message : "Failed to update user status"
        );
      } finally {
        setBusyId(null);
      }
      return;
    }

    // Promote user to seller
    setUsers((prev) =>
      (prev ?? []).map((u) =>
        u._id === target._id
          ? { ...u, role: "seller", sellerStatus: "approved", isVerified: true }
          : u
      )
    );
    setSelectedUser((prev) =>
      prev && prev._id === target._id
        ? {
            ...prev,
            role: "seller",
            sellerStatus: "approved",
            isVerified: true,
          }
        : prev
    );

    try {
      await adminApi.promoteUser(target._id);
      invalidateDashboardCache("admin:analytics");
      toast.success(`${target.name} promoted to approved seller.`);
    } catch (err) {
      setUsers(prevUsers);
      setSelectedUser(prevSelected);
      toast.error(
        err instanceof Error ? err.message : "Failed to promote user"
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = () => {
    exportRowsToCsv(
      "bodlo-admin-users.csv",
      ["User ID", "Name", "Email", "Role", "Orders", "Status", "Joined"],
      filteredUsers.map((u) => [
        u._id,
        u.name,
        u.email,
        u.role,
        u.orderCount ?? 0,
        u.isBanned ? "banned" : "active",
        formatDate(u.createdAt),
      ])
    );
  };

  const isFiltered = Boolean(search.trim() || statusFilter !== "all");

  return (
    <div ref={containerRef} className="space-y-4">
      <div data-animate-enter>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Manage Users
        </h1>
        <p className="text-xs text-muted-foreground">
          View accounts, inspect order history, promote buyers to sellers, or
          suspend access.
        </p>
      </div>

      <TableToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by name or email..."
        statusOptions={statusOptions}
        activeStatus={statusFilter}
        onStatusChange={setStatusFilter}
        shownCount={filteredUsers.length}
        totalCount={users.length}
        onExportCsv={filteredUsers.length > 0 ? handleExportCsv : undefined}
      />

      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center rounded-xl border border-border bg-card">
          <Loader2 className="size-5 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div
          data-animate-enter
          className="overflow-hidden rounded-xl border border-border bg-card"
        >
          {filteredUsers.length === 0 ? (
            <TableEmptyState
              icon={<Users className="size-5" />}
              title={isFiltered ? "No matching users" : "No users found"}
              description={
                isFiltered
                  ? "Try clearing your search query or switching the status filter."
                  : "Registered accounts will appear here."
              }
              isFiltered={isFiltered}
              onResetFilters={() => {
                setSearch("");
                setStatusFilter("all");
              }}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-sm">
                <thead className="border-b border-border bg-muted/50 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2.5">User</th>
                    <th className="px-4 py-2.5">Role</th>
                    <th className="px-4 py-2.5 text-right">Orders</th>
                    <th className="px-4 py-2.5">Joined</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredUsers.map((u) => {
                    const isSelf = currentAdmin?._id === u._id;
                    const isBusy = busyId === u._id;

                    return (
                      <tr
                        key={u._id}
                        className="transition-colors hover:bg-muted/40"
                      >
                        <td className="px-4 py-3">
                          <p className="max-w-[220px] truncate text-sm font-medium text-foreground">
                            {u.name}
                          </p>
                          <p className="max-w-[240px] truncate text-xs text-muted-foreground">
                            {u.email}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <span className="inline-flex rounded-md border border-border bg-background px-2 py-0.5 text-[11px] font-medium capitalize text-foreground">
                            {u.role}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right text-xs font-medium tabular-nums text-foreground">
                          {u.orderCount ?? 0}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs tabular-nums text-muted-foreground">
                          {formatDate(u.createdAt)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <StatusBadge status={u.isBanned ? "banned" : "active"} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedUser(u)}
                              className="h-7 px-2.5 text-xs"
                            >
                              Details
                            </Button>
                            {u.role === "user" && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={isBusy}
                                onClick={() =>
                                  setConfirmAction({ type: "promote", user: u })
                                }
                                className="h-7 px-2.5 text-xs"
                              >
                                Promote
                              </Button>
                            )}
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={isBusy || isSelf}
                              title={
                                isSelf
                                  ? "You cannot ban your own account"
                                  : undefined
                              }
                              onClick={() =>
                                setConfirmAction({ type: "ban", user: u })
                              }
                              className={
                                u.isBanned
                                  ? "h-7 px-2.5 text-xs"
                                  : "h-7 px-2.5 text-xs text-rose-600 hover:bg-rose-500/10 hover:text-rose-700 dark:text-rose-400"
                              }
                            >
                              {u.isBanned ? "Unban" : "Ban"}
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

      <UserDetailsDrawer
        user={selectedUser}
        currentAdminId={currentAdmin?._id}
        busy={Boolean(selectedUser && busyId === selectedUser._id)}
        disableEscape={Boolean(confirmAction)}
        onClose={() => setSelectedUser(null)}
        onPromote={(u) => setConfirmAction({ type: "promote", user: u })}
        onToggleBan={(u) => setConfirmAction({ type: "ban", user: u })}
      />

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={
          confirmAction?.type === "promote"
            ? "Promote to approved seller?"
            : confirmAction?.user.isBanned
              ? "Unban this user?"
              : "Ban this user?"
        }
        description={
          confirmAction?.type === "promote"
            ? `${confirmAction.user.name} will be granted approved seller access and can publish marketplace listings immediately.`
            : confirmAction?.user.isBanned
              ? `Restore account access for ${confirmAction.user.name} (${confirmAction.user.email}). They will be able to sign in and trade again.`
              : `Suspend ${confirmAction?.user.name ?? "this user"} (${confirmAction?.user.email ?? ""}). Their session will be blocked until unbanned.`
        }
        confirmLabel={
          confirmAction?.type === "promote"
            ? "Promote"
            : confirmAction?.user.isBanned
              ? "Unban User"
              : "Ban User"
        }
        variant={
          confirmAction?.type === "ban" && !confirmAction.user.isBanned
            ? "destructive"
            : "primary"
        }
        loading={Boolean(confirmAction && busyId === confirmAction.user._id)}
        onConfirm={() => void handleConfirm()}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminUsersContent />
    </ProtectedRoute>
  );
}
