"use client";

import { useEffect, useRef, useState, type ReactNode, type SyntheticEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Bell,
  ChevronDown,
  Menu,
  MessageSquare,
  Search,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { BorderBeam } from "@/components/ui/border-beam-search";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { useAuth } from "@/context/AuthContext";
import { notificationsApi } from "@/lib/api";
import { formatDate } from "@/lib/format";

type NavItem = {
  label: string;
  href?: string;
  panelId?: "product" | "solution" | "pricing";
};

type ProductCard = {
  title: string;
  href: string;
  description?: string;
  mediaType?: "component" | "image";
  imageSrc?: string;
  component?: ReactNode;
};

type MenuPanel = {
  id: NonNullable<NavItem["panelId"]>;
  items: ProductCard[];
};

export type NotificationItem = {
  id: string;
  title: string;
  description: string;
  timeAgo: string;
  isRead: boolean;
  href?: string;
};

export type NavbarUser = {
  name: string;
  email: string;
  image?: string | null;
  role: "admin" | "user" | "seller";
};

type BodloNavbarProps = {
  user?: NavbarUser | null;
  onLogout?: () => void;
  notifications?: NotificationItem[];
};

const navItems: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "Browse", href: "/listings", panelId: "product" },
  { label: "Categories", href: "/categories", panelId: "solution" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

const menuPanels: MenuPanel[] = [
  {
    id: "product",
    items: [
      {
        title: "Featured",
        href: "/listings",
        mediaType: "component",
        component: <ChatPreview />,
      },
      {
        title: "Assistant",
        href: "/listings",
        mediaType: "component",
        component: <BuildPreview />,
      },
      {
        title: "Electronics",
        href: "/listings?category=electronics",
        description: "Phones, laptops, cameras, and accessories.",
      },
      {
        title: "Furniture",
        href: "/listings?category=furniture",
        description: "Desks, chairs, and home essentials.",
      },
    ],
  },
  {
    id: "solution",
    items: [
      {
        title: "Verified Sellers",
        href: "/categories",
        description: "Admin-approved accounts for safer buying and selling.",
      },
      {
        title: "Secure Payments",
        href: "/categories",
        description: "Server-verified SSLCommerz checkout and receipts.",
      },
      {
        title: "Community Reviews",
        href: "/categories",
        description: "Trusted ratings from real delivered orders.",
      },
    ],
  },
  {
    id: "pricing",
    items: [
      {
        title: "Buyers",
        href: "/listings",
        description: "Browse, wishlist, and purchase verified pre-owned goods.",
      },
      {
        title: "Sellers",
        href: "/register",
        description: "Apply to become a seller and list products fast.",
      },
      {
        title: "Admin",
        href: "/dashboard/admin",
        description: "Full moderation, analytics, and platform controls.",
      },
    ],
  },
];

function getPanel(panelId: string | null) {
  return menuPanels.find((panel) => panel.id === panelId);
}

function getDashboardHref(role: NavbarUser["role"]) {
  if (role === "admin") return "/dashboard/admin";
  if (role === "seller") return "/dashboard/seller";
  return "/dashboard/user";
}

function BodloLogo({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2 font-bold tracking-tight ${className}`}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 38 38"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M3.64241 13.8959L19.075 36.4167H25.9348L10.5004 13.8959H3.64241ZM10.4951 26.404L3.63362 36.4167H10.4986L13.9267 31.4113L10.4951 26.404ZM27.5039 1.58337L15.6434 18.8905L19.075 23.8995L34.3689 1.58337H27.5039ZM28.7462 12.2926V36.4167H34.3689V4.08789L28.7462 12.2926Z"
          fill="currentColor"
        />
      </svg>
      <span className="text-lg">Bodlo</span>
    </div>
  );
}

function NotchSearchBar({
  value,
  onChange,
  onSubmit,
  widthClass = "w-[220px]",
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (e: SyntheticEvent<HTMLFormElement>) => void;
  widthClass?: string;
}) {
  return (
    <form onSubmit={onSubmit} className={`shrink-0 ${widthClass}`}>
      <BorderBeam size="line" colorVariant="colorful" duration={3.1} borderRadius={20}>
        <div
          className="relative flex h-[34px] w-full items-center gap-2 overflow-hidden rounded-[20px] px-3 text-[#7a7a7a]"
          style={{
            background: "#1d1d1d",
            boxShadow:
              "inset 0 0 0 1px rgba(44,47,54,0.52), inset 0 0 50px 0 rgba(255,255,255,0.02)",
          }}
        >
          <Search className="size-3.5 shrink-0 opacity-60" aria-hidden="true" />
          <input
            type="text"
            name="search"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Search listings..."
            aria-label="Search listings"
            className="w-full min-w-0 bg-transparent text-xs text-white outline-none placeholder:text-[#6b6b6b]"
          />
          {value && (
            <button
              type="button"
              onClick={() => onChange("")}
              aria-label="Clear search"
              className="shrink-0 text-zinc-500 transition-colors hover:text-white"
            >
              <X className="size-3" />
            </button>
          )}
        </div>
      </BorderBeam>
    </form>
  );
}

function ChatPreview() {
  return (
    <div className="relative z-10 flex w-full flex-col gap-2 rounded-lg border border-zinc-900/80 bg-zinc-950 p-2 shadow-sm">
      <div className="flex justify-start gap-1.5">
        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-[8px] font-bold text-zinc-400">
          U
        </span>
        <div className="max-w-[85%] rounded bg-white p-1.5 text-[8px] font-medium leading-normal text-black">
          Looking for a used iPhone under 30,000 BDT in Dhaka
        </div>
      </div>
      <div className="flex justify-start gap-1.5">
        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#1b7a53] text-[8px] font-bold text-white">
          B
        </span>
        <div className="max-w-[85%] rounded bg-[#1b7a53] p-1.5 text-[8px] font-medium leading-normal text-white">
          Found 3 verified listings matching your budget in Dhaka.
        </div>
      </div>
    </div>
  );
}

function BuildPreview() {
  return (
    <div className="relative z-10 w-full space-y-1.5 overflow-hidden rounded-lg border border-zinc-900/80 bg-zinc-950 p-2 font-mono text-[7.5px] leading-normal text-zinc-400 shadow-sm">
      <div className="flex items-center justify-between text-zinc-500">
        <span>Bodlo Assistant</span>
        <span className="rounded bg-zinc-900 px-1 py-px text-[6.5px] text-zinc-400">
          live DB
        </span>
      </div>
      <div className="flex items-center gap-1 text-zinc-500">
        <span className="h-1 w-1 rounded-full bg-emerald-500" />
        Verified listings only
      </div>
      <div className="space-y-0.5 overflow-hidden rounded border border-zinc-900 bg-[#09090b] p-1.5 text-[6.5px]">
        <p className="text-emerald-300">+ Seller status: approved</p>
        <p className="text-zinc-300">Price: ৳28,500 • Like-new</p>
        <p className="text-zinc-500">Location: Mirpur, Dhaka</p>
      </div>
    </div>
  );
}

function PanelCard({
  item,
  compact = false,
  onSelect,
}: {
  item: ProductCard;
  compact?: boolean;
  onSelect?: () => void;
}) {
  if (item.component || item.imageSrc) {
    return (
      <Link
        href={item.href}
        onClick={onSelect}
        className="group relative flex h-[180px] flex-col justify-between overflow-hidden rounded-xl border border-zinc-900 bg-zinc-950/40 p-3 transition-all duration-300 hover:border-zinc-800 hover:bg-zinc-900/15"
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(27,122,83,0.12),transparent_55%)] opacity-0 transition-opacity group-hover:opacity-100" />
        {item.mediaType === "image" && item.imageSrc ? (
          <img
            src={item.imageSrc}
            alt={item.title}
            className="relative z-10 h-full w-full rounded-lg object-cover"
          />
        ) : (
          item.component
        )}
        <span className="relative z-10 mt-auto block text-center text-xs font-medium text-zinc-400 transition-colors group-hover:text-white">
          {item.title}
        </span>
      </Link>
    );
  }

  return (
    <Link
      href={item.href}
      onClick={onSelect}
      className={
        compact
          ? "group relative flex h-[86px] flex-col justify-center overflow-hidden rounded-xl border border-zinc-900 bg-zinc-950/40 p-3 transition-all hover:border-zinc-800 hover:bg-zinc-900/15"
          : "group relative flex min-h-[132px] flex-col justify-between overflow-hidden rounded-xl border border-zinc-900 bg-zinc-950/40 p-4 transition-all hover:border-zinc-800 hover:bg-zinc-900/15"
      }
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(27,122,83,0.08),transparent_55%)] opacity-0 transition-opacity group-hover:opacity-100" />
      <div className="relative z-10">
        <h4 className={compact ? "text-sm font-medium text-white" : "text-base font-medium text-white"}>
          {item.title}
        </h4>
        <p className="mt-1 text-[10px] leading-normal text-zinc-500 transition-colors group-hover:text-zinc-400">
          {item.description}
        </p>
      </div>
      {!compact && (
        <span className="relative z-10 mt-5 text-[10px] font-medium text-zinc-500">
          Explore <ArrowRight className="ml-1 inline size-3" />
        </span>
      )}
    </Link>
  );
}

function DropdownPanel({
  panel,
  onSelect,
}: {
  panel: MenuPanel;
  onSelect?: () => void;
}) {
  if (panel.id === "product") {
    const [chat, build, imagine, voice] = panel.items;
    return (
      <div className="grid grid-cols-[1.2fr_1.2fr_1fr] gap-4 bg-black p-4">
        <PanelCard item={chat} onSelect={onSelect} />
        <PanelCard item={build} onSelect={onSelect} />
        <div className="flex flex-col gap-2">
          <PanelCard item={imagine} compact onSelect={onSelect} />
          <PanelCard item={voice} compact onSelect={onSelect} />
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-4 bg-black p-4">
      {panel.items.map((item) => (
        <PanelCard key={item.title} item={item} onSelect={onSelect} />
      ))}
    </div>
  );
}

export default function BodloNavbar({
  user: propUser,
  onLogout: propOnLogout,
  notifications: initialNotifications,
}: BodloNavbarProps = {}) {
  const router = useRouter();
  const {
    user: authUser,
    isLoading,
    unreadNotifications,
    logout: authLogout,
    refreshNotificationsCount,
  } = useAuth();

  const authLoading = propUser === undefined && isLoading;
  const authUserId = authUser?._id || authUser?.id || null;

  const resolvedUser: NavbarUser | null =
    propUser !== undefined
      ? propUser
      : authUser
        ? {
          name: authUser.name,
          email: authUser.email,
          image: authUser.profileImage || authUser.image || null,
          role: authUser.role,
        }
        : null;

  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileActiveMenu, setMobileActiveMenu] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    initialNotifications ?? []
  );
  const [serverUnreadCount, setServerUnreadCount] = useState<number | null>(
    null
  );
  const notifRef = useRef<HTMLDivElement>(null);

  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);

  const activePanel = getPanel(activeMenu);
  const unreadCount = authUser
    ? (serverUnreadCount ?? unreadNotifications)
    : notifications.filter((n) => !n.isRead).length;
  const userInitial = resolvedUser?.name?.trim()?.charAt(0)?.toUpperCase() || "U";

  const loadLiveNotifications = async () => {
    if (!authUser || initialNotifications) return;
    try {
      const res = await notificationsApi.list({ limit: 8 });
      const mapped: NotificationItem[] = (res.data ?? []).map((n) => ({
        id: n._id,
        title: n.title || n.type.replace(/_/g, " "),
        description: n.message,
        timeAgo: formatDate(n.createdAt),
        isRead: n.isRead,
        href: n.href || getDashboardHref(authUser.role),
      }));
      setNotifications(mapped);
      setServerUnreadCount(res.unreadCount ?? res.meta?.unreadCount ?? 0);
    } catch {
      // Leave current list if fetch fails
    }
  };

  useEffect(() => {
    if (authUserId && !initialNotifications) {
      void loadLiveNotifications();
    } else if (!authUserId && !initialNotifications) {
      setNotifications([]);
      setServerUnreadCount(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authUserId]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(target)) {
        setAccountOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    };
  }, []);

  const handleMenuEnter = (panelId: string) => {
    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    setNotifOpen(false);
    setAccountOpen(false);
    setActiveMenu(panelId);
  };

  const handleMenuLeave = () => {
    closeTimeoutRef.current = setTimeout(() => {
      setActiveMenu(null);
    }, 150);
  };

  const toggleMenu = (menuName: string) => {
    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    setNotifOpen(false);
    setAccountOpen(false);
    setActiveMenu(activeMenu === menuName ? null : menuName);
  };

  const markAsRead = async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
    if (authUser && !initialNotifications) {
      try {
        await notificationsApi.markRead(id);
        setServerUnreadCount((prev) =>
          prev !== null ? Math.max(0, prev - 1) : null
        );
        void refreshNotificationsCount();
      } catch {
        // Ignore silent read errors
      }
    }
  };

  const handleMarkAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setServerUnreadCount(0);
    if (authUser && !initialNotifications) {
      try {
        await notificationsApi.markAllRead();
        void refreshNotificationsCount();
        toast.success("All notifications marked as read");
      } catch {
        // Ignore silent read errors
      }
    }
  };

  const handleLogout = async () => {
    if (propOnLogout) {
      propOnLogout();
      return;
    }
    await authLogout();
    setNotifications([]);
    setServerUnreadCount(0);
    toast.success("Logged out successfully");
    router.push("/");
  };

  const handleSearchSubmit = (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setMobileOpen(false);
    setActiveMenu(null);
    router.push(q ? `/listings?search=${encodeURIComponent(q)}` : "/listings");
  };

  return (
    <header className="relative z-40 w-full select-none bg-transparent px-4 pt-0 font-sans text-[#11241c] transition-colors duration-300 dark:text-[#edf3ef] md:px-6">
      {/* Desktop Top Row (Logo + Right Buttons scroll away normally) */}
      <div className="relative z-30 mx-auto hidden h-[52px] w-full max-w-7xl items-center justify-between lg:flex">
        <Link href="/" className="flex items-center text-[#11241c] dark:text-[#edf3ef]">
          <BodloLogo />
        </Link>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <ThemeToggle />

          {authLoading ? (
            <div
              className="flex h-8 items-center gap-2"
              aria-hidden="true"
            >
              <span className="size-8 animate-pulse rounded-lg bg-[#1b7a53]/10 dark:bg-zinc-800/70" />
              <span className="size-8 animate-pulse rounded-lg bg-[#1b7a53]/10 dark:bg-zinc-800/70" />
              <span className="size-8 animate-pulse rounded-full bg-[#1b7a53]/15 dark:bg-zinc-800/70" />
            </div>
          ) : resolvedUser ? (
            <>
              <Link
                href="/dashboard/messages"
                aria-label="Messages"
                className="grid size-8 place-items-center rounded-lg border border-[#1b7a53]/20 bg-[#fbfdfb]/60 text-[#11241c] transition-colors hover:bg-[#ebf3ee]/80 dark:border-[#1b7a53]/30 dark:bg-[#111e18]/60 dark:text-[#edf3ef] dark:hover:bg-[#16261f]"
              >
                <MessageSquare className="size-4" />
              </Link>

              <div ref={notifRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setActiveMenu(null);
                    setAccountOpen(false);
                    setNotifOpen((prev) => {
                      const next = !prev;
                      if (next) void loadLiveNotifications();
                      return next;
                    });
                  }}
                  aria-label="Notifications"
                  className="relative grid size-8 place-items-center rounded-lg border border-[#1b7a53]/20 bg-[#fbfdfb]/60 text-[#11241c] transition-colors hover:bg-[#ebf3ee]/80 dark:border-[#1b7a53]/30 dark:bg-[#111e18]/60 dark:text-[#edf3ef] dark:hover:bg-[#16261f]"
                >
                  <Bell className="size-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>

                <AnimatePresence>
                  {notifOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.98 }}
                      transition={{ duration: 0.16 }}
                      className="absolute right-0 top-10 z-50 w-80 overflow-hidden rounded-xl border border-[#1b7a53]/20 bg-[#fbfdfb] shadow-2xl dark:border-[#1b7a53]/30 dark:bg-[#111e18]"
                    >
                      <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
                        <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                          Notifications
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                            {unreadCount} new
                          </span>
                          {unreadCount > 0 && (
                            <button
                              type="button"
                              onClick={() => void handleMarkAllRead()}
                              className="text-[11px] font-medium text-[#1b7a53] hover:underline dark:text-emerald-400"
                            >
                              Mark all read
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="max-h-80 divide-y divide-zinc-100 overflow-y-auto dark:divide-zinc-900">
                        {notifications.length === 0 ? (
                          <p className="px-4 py-6 text-center text-xs text-zinc-500">
                            No notifications yet.
                          </p>
                        ) : (
                          notifications.map((item) => (
                            <Link
                              key={item.id}
                              href={item.href || getDashboardHref(resolvedUser.role)}
                              onClick={() => {
                                setNotifOpen(false);
                                void markAsRead(item.id);
                              }}
                              className={`block px-4 py-3 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-900/70 ${!item.isRead ? "bg-[#e8f3ee]/70 dark:bg-[#1b7a53]/15" : ""
                                }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-xs font-semibold text-zinc-900 dark:text-white">
                                  {item.title}
                                </p>
                                <span className="shrink-0 text-[11px] text-zinc-500">
                                  {item.timeAgo}
                                </span>
                              </div>
                              <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                                {item.description}
                              </p>
                            </Link>
                          ))
                        )}
                      </div>

                      <Link
                        href={getDashboardHref(resolvedUser.role)}
                        onClick={() => setNotifOpen(false)}
                        className="block border-t border-zinc-200 px-4 py-2.5 text-center text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-900"
                      >
                        View dashboard
                      </Link>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div ref={accountRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setActiveMenu(null);
                    setNotifOpen(false);
                    setAccountOpen((prev) => !prev);
                  }}
                  aria-label="Open account menu"
                  className="flex size-8 items-center justify-center overflow-hidden rounded-full bg-zinc-200 text-xs font-semibold text-zinc-900 transition hover:ring-2 hover:ring-zinc-300 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:ring-zinc-700"
                >
                  {resolvedUser.image ? (
                    <img
                      src={resolvedUser.image}
                      alt={resolvedUser.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    userInitial
                  )}
                </button>

                <AnimatePresence>
                  {accountOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.98 }}
                      transition={{ duration: 0.16 }}
                      className="absolute right-0 top-10 z-50 w-56 overflow-hidden rounded-xl border border-[#1b7a53]/20 bg-[#fbfdfb] shadow-2xl dark:border-[#1b7a53]/30 dark:bg-[#111e18]"
                    >
                      <div className="border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
                        <p className="truncate text-xs font-semibold text-zinc-900 dark:text-white">
                          {resolvedUser.name}
                        </p>
                        <p className="truncate text-[11px] capitalize text-zinc-500 dark:text-zinc-400">
                          {resolvedUser.role}
                        </p>
                      </div>

                      <div className="py-1.5">
                        <Link
                          href={getDashboardHref(resolvedUser.role)}
                          onClick={() => setAccountOpen(false)}
                          className="block px-4 py-2 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-100 dark:text-zinc-100 dark:hover:bg-zinc-900"
                        >
                          Dashboard
                        </Link>
                        <Link
                          href="/dashboard/messages"
                          onClick={() => setAccountOpen(false)}
                          className="block px-4 py-2 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-100 dark:text-zinc-100 dark:hover:bg-zinc-900"
                        >
                          Messages
                        </Link>
                        {resolvedUser.role === "seller" && (
                          <Link
                            href="/dashboard/seller/listings"
                            onClick={() => setAccountOpen(false)}
                            className="block px-4 py-2 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-100 dark:text-zinc-100 dark:hover:bg-zinc-900"
                          >
                            My Listings
                          </Link>
                        )}
                        {resolvedUser.role === "seller" && (
                          <Link
                            href="/dashboard/seller/orders"
                            onClick={() => setAccountOpen(false)}
                            className="block px-4 py-2 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-100 dark:text-zinc-100 dark:hover:bg-zinc-900"
                          >
                            Sales Orders
                          </Link>
                        )}
                        <Link
                          href={`${getDashboardHref(resolvedUser.role)}/${resolvedUser.role === "seller" ? "purchases" : "orders"}`}
                          onClick={() => setAccountOpen(false)}
                          className="block px-4 py-2 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-100 dark:text-zinc-100 dark:hover:bg-zinc-900"
                        >
                          {resolvedUser.role === "admin"
                            ? "All Orders"
                            : resolvedUser.role === "seller"
                              ? "My Purchases"
                              : "My Orders"}
                        </Link>
                        <Link
                          href={`${getDashboardHref(resolvedUser.role)}/profile`}
                          onClick={() => setAccountOpen(false)}
                          className="block px-4 py-2 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-100 dark:text-zinc-100 dark:hover:bg-zinc-900"
                        >
                          Profile Settings
                        </Link>
                      </div>

                      <div className="border-t border-zinc-200 py-1.5 dark:border-zinc-800">
                        <button
                          type="button"
                          onClick={() => {
                            setAccountOpen(false);
                            void handleLogout();
                          }}
                          className="block w-full px-4 py-2 text-left text-sm font-medium text-rose-600 transition-colors hover:bg-zinc-100 dark:text-rose-400 dark:hover:bg-zinc-900"
                        >
                          Log out
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-3 py-1.5 text-[12px] font-medium text-[#11241c] transition-colors hover:bg-[#1b7a53]/10 dark:text-[#edf3ef] dark:hover:bg-[#1b7a53]/20"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-[#1b7a53] px-3.5 py-1.5 text-[12px] font-semibold text-white shadow-sm transition-colors hover:bg-[#145e40]"
              >
                Sign Up
              </Link>
            </>
          )}
        </div>
      </div>

      {/* ONLY THE NOTCH sticks at the top while scrolling (widened for BorderBeam search) */}
      <div
        onMouseEnter={() => {
          if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
        }}
        onMouseLeave={handleMenuLeave}
        className="fixed left-1/2 top-0 z-50 hidden w-[800px] max-w-[calc(100vw-240px)] -translate-x-1/2 lg:block"
        style={{ filter: "drop-shadow(0 12px 20px rgba(0, 0, 0, 0.18))" }}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="pointer-events-none absolute -left-[18px] top-0 z-10 text-black"
        >
          <path d="M 20 20 L 20 0 L 0 0 C 11.046 0 20 11.046 20 20 Z" fill="currentColor" />
        </svg>
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="pointer-events-none absolute -right-[18px] top-0 z-10 text-black"
        >
          <path d="M 0 0 L 20 0 C 8.954 0 0 8.954 0 20 Z" fill="currentColor" />
        </svg>

        <motion.div
          animate={{ height: activePanel ? 268 : 52 }}
          transition={{ type: "spring", stiffness: 300, damping: 28 }}
          className="relative flex w-full flex-col justify-start overflow-hidden bg-black"
          style={{ borderBottomLeftRadius: "16px", borderBottomRightRadius: "16px" }}
        >
          <div className="z-20 flex h-[52px] items-center justify-between gap-4 px-5">
            <nav className="flex items-center gap-3 text-xs font-medium text-zinc-400">
              {navItems.map((item) =>
                item.panelId ? (
                  <div
                    key={item.label}
                    onMouseEnter={() => handleMenuEnter(item.panelId!)}
                    className={`flex items-center rounded-md transition-all ${activeMenu === item.panelId ? "bg-[#18181b] text-white" : "text-zinc-400"
                      }`}
                  >
                    <Link
                      href={item.href || "/listings"}
                      onClick={() => setActiveMenu(null)}
                      className="whitespace-nowrap py-1 pl-2.5 pr-1 transition-colors hover:text-white"
                    >
                      {item.label}
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleMenu(item.panelId!)}
                      aria-label={`Toggle ${item.label} menu`}
                      aria-expanded={activeMenu === item.panelId}
                      className="cursor-pointer py-1 pr-2 outline-none transition-colors hover:text-white"
                    >
                      <ChevronDown
                        className={`h-3.5 w-3.5 opacity-70 transition-transform duration-300 ${activeMenu === item.panelId ? "rotate-180" : ""
                          }`}
                      />
                    </button>
                  </div>
                ) : (
                  <Link
                    key={item.label}
                    href={item.href || "/"}
                    onMouseEnter={() => setActiveMenu(null)}
                    className="whitespace-nowrap px-2 py-1 text-zinc-400 transition-colors duration-250 hover:text-white"
                  >
                    {item.label}
                  </Link>
                )
              )}
            </nav>

            {/* BorderBeam Search Bar inside the Notch */}
            <NotchSearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              onSubmit={handleSearchSubmit}
              widthClass="w-[230px]"
            />
          </div>

          <AnimatePresence mode="wait">
            {activePanel && (
              <motion.div
                key={activePanel.id}
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
                className="overflow-hidden border-t border-zinc-900 bg-black"
              >
                <DropdownPanel
                  panel={activePanel}
                  onSelect={() => setActiveMenu(null)}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Mobile Navbar */}
      <div className="relative z-30 flex h-14 w-full items-center justify-between lg:hidden">
        <Link href="/" className="text-[#11241c] dark:text-[#edf3ef]">
          <BodloLogo />
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            className="grid size-9 place-items-center rounded-lg border border-[#1b7a53]/20 bg-[#fbfdfb]/60 text-[#11241c] transition-colors hover:bg-[#ebf3ee]/80 dark:border-[#1b7a53]/30 dark:bg-[#111e18]/60 dark:text-[#edf3ef] dark:hover:bg-[#16261f]"
          >
            {mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="relative z-20 mb-2 w-full overflow-hidden rounded-xl bg-black text-white shadow-xl lg:hidden"
          >
            <div className="grid gap-2 p-4">
              <NotchSearchBar
                value={searchQuery}
                onChange={setSearchQuery}
                onSubmit={handleSearchSubmit}
                widthClass="w-full"
              />

              {navItems.map((item) => {
                const panel = item.panelId ? getPanel(item.panelId) : null;
                const isOpen = mobileActiveMenu === item.panelId;

                if (!item.panelId) {
                  return (
                    <Link
                      key={item.label}
                      href={item.href || "/"}
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-zinc-300 hover:bg-white/10 hover:text-white"
                    >
                      {item.label}
                    </Link>
                  );
                }

                return (
                  <div key={item.label}>
                    <button
                      type="button"
                      onClick={() => setMobileActiveMenu(isOpen ? null : item.panelId!)}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm text-zinc-300 hover:bg-white/10 hover:text-white"
                    >
                      {item.label}
                      <ChevronDown className={`size-4 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && panel && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden"
                        >
                          <div className="mx-3 mb-2 grid gap-2 border-l border-white/10 pl-3 pt-1">
                            {item.href && (
                              <Link
                                href={item.href}
                                onClick={() => setMobileOpen(false)}
                                className="flex items-center gap-1 rounded-md px-3 py-2 text-sm font-medium text-emerald-400 hover:bg-white/5"
                              >
                                View all {item.label.toLowerCase()}
                                <ArrowRight className="size-3.5" />
                              </Link>
                            )}
                            {panel.items.map((panelItem) => (
                              <Link
                                key={panelItem.title}
                                href={panelItem.href}
                                onClick={() => setMobileOpen(false)}
                                className="rounded-md px-3 py-2 hover:bg-white/5"
                              >
                                <span className="block text-sm font-medium text-white">{panelItem.title}</span>
                                {panelItem.description && (
                                  <span className="mt-0.5 block text-xs leading-5 text-zinc-500">
                                    {panelItem.description}
                                  </span>
                                )}
                              </Link>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}

              <div className="mt-3 border-t border-white/10 pt-3">
                {authLoading ? (
                  <div className="h-9 w-full animate-pulse rounded-lg bg-white/10" aria-hidden="true" />
                ) : resolvedUser ? (
                  <div className="grid gap-1">
                    <Link
                      href={getDashboardHref(resolvedUser.role)}
                      onClick={() => setMobileOpen(false)}
                      className="rounded-lg px-3 py-2 text-sm text-zinc-200 hover:bg-white/10"
                    >
                      Dashboard
                    </Link>
                    <Link
                      href="/dashboard/messages"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-lg px-3 py-2 text-sm text-zinc-200 hover:bg-white/10"
                    >
                      Messages
                    </Link>
                    {resolvedUser.role === "seller" && (
                      <Link
                        href="/dashboard/seller/listings"
                        onClick={() => setMobileOpen(false)}
                        className="rounded-lg px-3 py-2 text-sm text-zinc-200 hover:bg-white/10"
                      >
                        My Listings
                      </Link>
                    )}
                    {resolvedUser.role === "seller" && (
                      <Link
                        href="/dashboard/seller/orders"
                        onClick={() => setMobileOpen(false)}
                        className="rounded-lg px-3 py-2 text-sm text-zinc-200 hover:bg-white/10"
                      >
                        Sales Orders
                      </Link>
                    )}
                    <Link
                      href={`${getDashboardHref(resolvedUser.role)}/${resolvedUser.role === "seller" ? "purchases" : "orders"}`}
                      onClick={() => setMobileOpen(false)}
                      className="rounded-lg px-3 py-2 text-sm text-zinc-200 hover:bg-white/10"
                    >
                      {resolvedUser.role === "admin"
                        ? "All Orders"
                        : resolvedUser.role === "seller"
                          ? "My Purchases"
                          : "My Orders"}
                    </Link>
                    <Link
                      href={`${getDashboardHref(resolvedUser.role)}/profile`}
                      onClick={() => setMobileOpen(false)}
                      className="rounded-lg px-3 py-2 text-sm text-zinc-200 hover:bg-white/10"
                    >
                      Profile Settings
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        void handleLogout();
                      }}
                      className="rounded-lg px-3 py-2 text-left text-sm text-rose-400 hover:bg-white/10"
                    >
                      Log out
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <Link
                      href="/login"
                      onClick={() => setMobileOpen(false)}
                      className="flex-1 rounded-lg border border-white/20 px-3 py-2 text-center text-sm font-medium text-white"
                    >
                      Sign In
                    </Link>
                    <Link
                      href="/register"
                      onClick={() => setMobileOpen(false)}
                      className="flex-1 rounded-lg bg-[#1b7a53] px-3 py-2 text-center text-sm font-semibold text-white hover:bg-[#145e40]"
                    >
                      Sign Up
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
