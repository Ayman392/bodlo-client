"use client";

import {
  Bell,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  Settings,
  ShoppingBag,
  Store,
  User as UserIcon,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/AuthProvider";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";
import type { NotificationItem } from "@/types/marketplace";

function getDashboardHref(role?: string): string {
  if (role === "admin") return "/dashboard/admin";
  if (role === "seller") return "/dashboard/seller";
  return "/dashboard/user";
}

export function Navbar() {
  const router = useRouter();
  const { user, isLoading, logout } = useAuth();
  const [searchText, setSearchText] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const profileRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target as Node)
      ) {
        setProfileOpen(false);
      }
      if (
        notifRef.current &&
        !notifRef.current.contains(event.target as Node)
      ) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    let cancelled = false;
    apiFetch<NotificationItem[]>("/api/notifications", {
      auth: true,
      query: { limit: 8 },
    })
      .then((res) => {
        if (!cancelled) {
          setNotifications(res.data ?? []);
          setUnreadCount(res.meta?.unreadCount ?? 0);
        }
      })
      .catch(() => {
        // Silently ignore background notification polling errors
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchText.trim();
    setMobileOpen(false);
    router.push(
      trimmed ? `/listings?search=${encodeURIComponent(trimmed)}` : "/listings"
    );
  };

  const handleMarkNotificationRead = async (id: string) => {
    try {
      await apiFetch(`/api/notifications/${id}/read`, {
        method: "PATCH",
        auth: true,
      });
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      toast.error("Failed to update notification");
    }
  };

  const handleLogout = async () => {
    setProfileOpen(false);
    setMobileOpen(false);
    await logout();
    toast.success("Logged out of Bodlo");
    router.push("/");
  };

  const dashboardHref = getDashboardHref(user?.role);
  const ordersHref =
    user?.role === "seller"
      ? "/dashboard/seller?tab=purchases"
      : user?.role === "admin"
        ? "/dashboard/admin?tab=orders"
        : "/dashboard/user?tab=orders";
  const profileHref =
    user?.role === "seller"
      ? "/dashboard/seller?tab=profile"
      : "/dashboard/user?tab=profile";

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2 font-bold text-xl tracking-tight">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-foreground text-background text-sm font-black">
            B
          </span>
          <span>Bodlo</span>
        </Link>

        {/* Desktop Search Bar */}
        <form
          onSubmit={handleSearch}
          className="hidden flex-1 max-w-md md:flex items-center relative"
        >
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-muted-foreground" />
          <input
            type="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search pre-owned goods on Bodlo..."
            className="h-9 w-full rounded-lg border bg-muted/40 pl-9 pr-3 text-sm focus:bg-background focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </form>

        {/* Desktop Nav Links */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium">
          <Link href="/listings" className="text-muted-foreground hover:text-foreground transition-colors">
            Browse
          </Link>
          <Link href="/categories" className="text-muted-foreground hover:text-foreground transition-colors">
            Categories
          </Link>
          <Link href="/about" className="text-muted-foreground hover:text-foreground transition-colors">
            About
          </Link>
          <Link href="/contact" className="text-muted-foreground hover:text-foreground transition-colors">
            Contact
          </Link>
        </nav>

        {/* Right Controls */}
        <div className="hidden md:flex items-center gap-2">
          {isLoading ? (
            <div className="h-9 w-24 animate-pulse rounded-lg bg-muted" />
          ) : user ? (
            <>
              {/* Notifications Bell */}
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  className="relative flex h-9 w-9 items-center justify-center rounded-lg border hover:bg-muted transition-colors"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-white">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-xl border bg-popover p-2 shadow-lg">
                    <div className="flex items-center justify-between px-2 py-1.5 border-b">
                      <span className="text-sm font-semibold">Notifications</span>
                      <span className="text-xs text-muted-foreground">
                        {unreadCount} unread
                      </span>
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y">
                      {notifications.length === 0 ? (
                        <p className="py-6 text-center text-xs text-muted-foreground">
                          No notifications yet.
                        </p>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n._id}
                            type="button"
                            onClick={() => {
                              if (!n.isRead) void handleMarkNotificationRead(n._id);
                            }}
                            className={`w-full px-2 py-2.5 text-left text-xs hover:bg-muted/60 transition-colors ${
                              n.isRead ? "text-muted-foreground" : "font-medium text-foreground"
                            }`}
                          >
                            <p>{n.message}</p>
                            <span className="mt-1 block text-[10px] text-muted-foreground">
                              {new Date(n.createdAt).toLocaleString()}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Profile Dropdown */}
              <div className="relative" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => setProfileOpen((v) => !v)}
                  className="flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm hover:bg-muted transition-colors"
                >
                  {user.profileImage ? (
                    <img
                      src={user.profileImage}
                      alt={user.name}
                      className="h-6 w-6 rounded-full object-cover"
                    />
                  ) : (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-muted text-xs font-semibold">
                      {user.name.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="max-w-28 truncate font-medium">{user.name}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                </button>

                {profileOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-xl border bg-popover p-1.5 shadow-lg">
                    <div className="px-2.5 py-2 border-b mb-1">
                      <p className="text-sm font-semibold truncate">{user.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                      <span className="mt-1 inline-block rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium uppercase">
                        {user.role}
                        {user.role === "seller" && user.sellerStatus
                          ? ` • ${user.sellerStatus}`
                          : ""}
                      </span>
                    </div>

                    <Link
                      href={dashboardHref}
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm hover:bg-muted"
                    >
                      <LayoutDashboard className="h-4 w-4" />
                      <span>
                        {user.role === "admin"
                          ? "Admin Dashboard"
                          : user.role === "seller"
                            ? "Seller Dashboard"
                            : "User Dashboard"}
                      </span>
                    </Link>

                    {user.role === "seller" && (
                      <Link
                        href="/dashboard/seller?tab=listings"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm hover:bg-muted"
                      >
                        <Store className="h-4 w-4" />
                        <span>My Listings</span>
                      </Link>
                    )}

                    <Link
                      href={ordersHref}
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm hover:bg-muted"
                    >
                      <Package className="h-4 w-4" />
                      <span>My Orders</span>
                    </Link>

                    <Link
                      href={profileHref}
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm hover:bg-muted"
                    >
                      <Settings className="h-4 w-4" />
                      <span>Profile Settings</span>
                    </Link>

                    <div className="my-1 border-t" />

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-destructive hover:bg-destructive/10"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link href="/login">
                <Button variant="ghost" size="sm">
                  Login
                </Button>
              </Link>
              <Link href="/register">
                <Button size="sm">Register</Button>
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="flex md:hidden h-9 w-9 items-center justify-center rounded-lg border"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t bg-background px-4 py-4 md:hidden space-y-4">
          <form onSubmit={handleSearch} className="relative flex items-center">
            <Search className="pointer-events-none absolute left-3 h-4 w-4 text-muted-foreground" />
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search pre-owned goods..."
              className="h-10 w-full rounded-lg border bg-muted/40 pl-9 pr-3 text-sm"
            />
          </form>

          <nav className="flex flex-col space-y-1 text-sm font-medium">
            <Link href="/listings" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-muted">
              Browse Listings
            </Link>
            <Link href="/categories" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-muted">
              Categories
            </Link>
            <Link href="/about" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-muted">
              About Bodlo
            </Link>
            <Link href="/contact" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-muted">
              Contact
            </Link>
          </nav>

          <div className="border-t pt-3">
            {user ? (
              <div className="flex flex-col space-y-1 text-sm">
                <div className="flex items-center gap-2 px-3 py-1.5 text-muted-foreground">
                  <UserIcon className="h-4 w-4" />
                  <span className="font-medium text-foreground">{user.name}</span>
                  <span className="text-xs uppercase">({user.role})</span>
                </div>
                <Link href={dashboardHref} onClick={() => setMobileOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 hover:bg-muted">
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </Link>
                {user.role === "seller" && (
                  <Link href="/dashboard/seller?tab=listings" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 hover:bg-muted">
                    <Store className="h-4 w-4" />
                    My Listings
                  </Link>
                )}
                <Link href={ordersHref} onClick={() => setMobileOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 hover:bg-muted">
                  <ShoppingBag className="h-4 w-4" />
                  My Orders
                </Link>
                <Link href={profileHref} onClick={() => setMobileOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 hover:bg-muted">
                  <Settings className="h-4 w-4" />
                  Profile Settings
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-left text-destructive hover:bg-destructive/10"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Link href="/login" onClick={() => setMobileOpen(false)} className="flex-1">
                  <Button variant="outline" className="w-full">
                    Login
                  </Button>
                </Link>
                <Link href="/register" onClick={() => setMobileOpen(false)} className="flex-1">
                  <Button className="w-full">Register</Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
