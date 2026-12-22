"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { StatusBadge } from "@/components/dashboard/TablePrimitives";
import { Button } from "@/components/ui/button";
import { adminApi } from "@/lib/api";
import { formatBDT, formatDate } from "@/lib/format";
import type { AdminUser, Order } from "@/types/marketplace";

interface UserDetailsDrawerProps {
  user: AdminUser | null;
  currentAdminId?: string;
  busy?: boolean;
  disableEscape?: boolean;
  onClose: () => void;
  onPromote: (user: AdminUser) => void;
  onToggleBan: (user: AdminUser) => void;
}

function getInitials(name?: string): string {
  if (!name) return "U";
  const parts = name.trim().split(/\s+/);
  return (
    parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`
      : name.slice(0, 2)
  ).toUpperCase();
}

export function UserDetailsDrawer({
  user,
  currentAdminId,
  busy = false,
  disableEscape = false,
  onClose,
  onPromote,
  onToggleBan,
}: UserDetailsDrawerProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);

  const fetchOrders = useCallback(async (userId: string) => {
    setOrdersLoading(true);
    setOrdersError(null);
    try {
      const res = await adminApi.getUserOrders(userId);
      setOrders(res.data ?? []);
    } catch (err) {
      setOrdersError(
        err instanceof Error ? err.message : "Failed to load user orders"
      );
      setOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user?._id) {
      setOrders([]);
      setOrdersError(null);
      return;
    }

    let cancelled = false;
    setOrdersLoading(true);
    setOrdersError(null);

    adminApi
      .getUserOrders(user._id)
      .then((res) => {
        if (!cancelled) setOrders(res.data ?? []);
      })
      .catch((err) => {
        if (!cancelled) {
          setOrdersError(
            err instanceof Error ? err.message : "Failed to load user orders"
          );
          setOrders([]);
        }
      })
      .finally(() => {
        if (!cancelled) setOrdersLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user?._id]);

  useEffect(() => {
    if (!user) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !disableEscape) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [user, disableEscape, onClose]);

  if (!user) return null;

  const avatarSrc = user.profileImage || user.image;
  const isSelf = Boolean(currentAdminId && user._id === currentAdminId);
  const roleLabel =
    user.role === "seller" && user.sellerStatus && user.sellerStatus !== "none"
      ? `Seller (${user.sellerStatus})`
      : user.role;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px]"
        aria-hidden="true"
        onClick={onClose}
      />

      {/* Slide-over panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="User details"
        className="fixed inset-y-0 right-0 z-40 flex w-full max-w-md flex-col border-l border-border bg-card shadow-xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            {avatarSrc ? (
              <img
                src={avatarSrc}
                alt={user.name}
                className="size-10 shrink-0 rounded-full border border-border object-cover"
              />
            ) : (
              <span className="grid size-10 shrink-0 place-items-center rounded-full border border-border bg-muted text-xs font-semibold text-foreground">
                {getInitials(user.name)}
              </span>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-sm font-semibold text-foreground">
                  {user.name}
                </h2>
                <StatusBadge status={user.isBanned ? "banned" : "active"} />
              </div>
              <p className="truncate text-xs text-muted-foreground">
                {user.email}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="shrink-0 rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {/* Metadata grid */}
          <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-background/60 p-3.5 text-xs">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Role
              </p>
              <p className="mt-0.5 font-medium capitalize text-foreground">
                {roleLabel}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Phone
              </p>
              <p className="mt-0.5 font-medium tabular-nums text-foreground">
                {user.phone || "—"}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Address
              </p>
              <p className="mt-0.5 truncate font-medium text-foreground">
                {user.address || user.location || "—"}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Joined
              </p>
              <p className="mt-0.5 font-medium tabular-nums text-foreground">
                {formatDate(user.createdAt)}
              </p>
            </div>
          </div>

          {/* Orders history */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Orders
              </h3>
              <span className="rounded-md border border-border bg-muted/60 px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-foreground">
                {ordersLoading ? "…" : orders.length}
              </span>
            </div>

            {ordersLoading ? (
              <div className="space-y-2">
                {[0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="h-14 animate-pulse rounded-lg border border-border bg-muted/50"
                  />
                ))}
              </div>
            ) : ordersError ? (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background/50 px-3.5 py-3 text-xs text-muted-foreground">
                <span>{ordersError}</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void fetchOrders(user._id)}
                  className="h-7 px-2.5 text-xs"
                >
                  Retry
                </Button>
              </div>
            ) : orders.length === 0 ? (
              <div className="rounded-lg border border-border bg-background/40 px-4 py-6 text-center text-xs text-muted-foreground">
                No orders found for this user.
              </div>
            ) : (
              <ul className="divide-y divide-border rounded-lg border border-border bg-background/40">
                {orders.map((order) => {
                  const listing =
                    typeof order.listingId === "object" && order.listingId
                      ? order.listingId
                      : null;
                  const statusValue = order.orderStatus || order.status;

                  return (
                    <li key={order._id} className="px-3.5 py-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          {listing ? (
                            <Link
                              href={`/listings/${listing._id}`}
                              className="block truncate text-xs font-medium text-foreground hover:underline"
                            >
                              {listing.title}
                            </Link>
                          ) : (
                            <p className="truncate text-xs font-medium text-muted-foreground">
                              Listing unavailable
                            </p>
                          )}
                          <p className="mt-0.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                            <span className="font-mono">
                              #{order._id.slice(-8).toUpperCase()}
                            </span>
                            <span>·</span>
                            <span className="tabular-nums">
                              {formatDate(order.createdAt)}
                            </span>
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <span className="text-xs font-semibold tabular-nums text-foreground">
                            {formatBDT(order.amount)}
                          </span>
                          <StatusBadge status={statusValue} />
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-border px-5 py-3.5">
          {user.role === "user" && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => onPromote(user)}
              className="h-8 px-3 text-xs"
            >
              Promote to Seller
            </Button>
          )}
          <Button
            type="button"
            variant={user.isBanned ? "outline" : "destructive"}
            size="sm"
            disabled={busy || isSelf}
            onClick={() => onToggleBan(user)}
            title={isSelf ? "You cannot ban your own account" : undefined}
            className={
              user.isBanned
                ? "h-8 px-3 text-xs"
                : "h-8 bg-rose-600 px-3 text-xs text-white hover:bg-rose-700"
            }
          >
            {user.isBanned ? "Unban User" : "Ban User"}
          </Button>
        </div>
      </aside>
    </>
  );
}
