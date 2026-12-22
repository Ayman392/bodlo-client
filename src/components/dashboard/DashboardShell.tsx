"use client";

import {
  ChevronRight,
  FolderKanban,
  Heart,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Package,
  PanelLeft,
  PlusSquare,
  Receipt,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Tag,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import { ProtectedRoute } from "@/components/shared/RoleGuard";
import {
  AnimatedSidebar,
  AnimatedSidebarClose,
  AnimatedSidebarContent,
  AnimatedSidebarFooter,
  AnimatedSidebarGroup,
  AnimatedSidebarGroupContent,
  AnimatedSidebarGroupLabel,
  AnimatedSidebarHeader,
  AnimatedSidebarInset,
  AnimatedSidebarMenu,
  AnimatedSidebarMenuButton,
  AnimatedSidebarMenuItem,
  AnimatedSidebarMenuSub,
  AnimatedSidebarMenuSubButton,
  AnimatedSidebarMenuSubItem,
  AnimatedSidebarProvider,
  AnimatedSidebarRail,
  AnimatedSidebarTrigger,
} from "@/components/ui/animated-sidebar";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { useAuth } from "@/context/AuthContext";
import { messagesApi } from "@/lib/api";

function getPageTitle(pathname: string): string {
  if (pathname === "/dashboard/messages") return "Messages";
  if (pathname === "/dashboard/user/orders") return "My Orders";
  if (pathname === "/dashboard/user/wishlist") return "Wishlist";
  if (pathname === "/dashboard/user/apply-seller") return "Become a Seller";
  if (pathname === "/dashboard/seller") return "Seller Analytics";
  if (pathname === "/dashboard/seller/listings") return "My Listings";
  if (pathname === "/dashboard/seller/listings/new") return "Create Listing";
  if (pathname === "/dashboard/seller/orders") return "Seller Orders";
  if (pathname === "/dashboard/admin") return "Admin Analytics";
  if (pathname === "/dashboard/admin/sellers") return "Seller Applications";
  if (pathname === "/dashboard/admin/listings") return "Listing Moderation";
  if (pathname === "/dashboard/admin/categories") return "Categories";
  if (pathname === "/dashboard/admin/orders") return "All Orders";
  if (pathname === "/dashboard/admin/users") return "Manage Users";
  if (pathname === "/dashboard/admin/transactions") return "Transactions";
  if (pathname === "/dashboard/admin/reviews") return "Reviews";
  return "Dashboard";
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

export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() || "/dashboard";
  const router = useRouter();
  const { user, logout, unreadNotifications } = useAuth();

  const [unreadMessages, setUnreadMessages] = useState(0);
  const [openSection, setOpenSection] = useState<string | null>(() => {
    if (pathname.startsWith("/dashboard/seller/listings")) {
      return "seller-listings";
    }
    if (
      pathname.startsWith("/dashboard/admin/sellers") ||
      pathname.startsWith("/dashboard/admin/listings")
    ) {
      return "admin-moderation";
    }
    return null;
  });

  useEffect(() => {
    if (pathname.startsWith("/dashboard/seller/listings")) {
      setOpenSection("seller-listings");
    } else if (
      pathname.startsWith("/dashboard/admin/sellers") ||
      pathname.startsWith("/dashboard/admin/listings")
    ) {
      setOpenSection("admin-moderation");
    }
  }, [pathname]);

  useEffect(() => {
    if (!user) {
      setUnreadMessages(0);
      return;
    }

    let cancelled = false;
    messagesApi
      .getConversations()
      .then((res) => {
        if (cancelled) return;
        const total = (res.data ?? []).reduce(
          (sum, conv) => sum + (conv.unreadCount ?? 0),
          0
        );
        setUnreadMessages(total);
      })
      .catch(() => {
        if (!cancelled) setUnreadMessages(0);
      });

    return () => {
      cancelled = true;
    };
  }, [user, pathname, unreadNotifications]);

  const isApprovedSeller =
    user?.role === "seller" && user?.sellerStatus === "approved";
  const isAdmin = user?.role === "admin";
  const isMessagesPage = pathname === "/dashboard/messages";
  const pageTitle = useMemo(() => getPageTitle(pathname), [pathname]);

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  const handleOpenAi = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("bodlo:open-ai"));
    }
  };

  return (
    <ProtectedRoute>
      <AnimatedSidebarProvider className="min-h-svh w-full bg-background">
        <AnimatedSidebar
          ariaLabel="Bodlo workspace"
          collapsible="icon"
          panelClassName="border-border"
        >
          {/* Header */}
          <AnimatedSidebarHeader className="p-3 pb-2">
            <div className="flex min-h-11 items-center gap-3 overflow-hidden px-2">
              <Link
                href="/"
                className="flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="Bodlo Home"
              >
                <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-[#1b7a53] text-xs font-bold text-white">
                  B
                </span>
                <span className="truncate text-sm font-semibold text-foreground group-data-[state=collapsed]/sidebar:hidden">
                  Bodlo
                </span>
              </Link>
              <AnimatedSidebarClose className="ml-auto text-muted-foreground hover:bg-muted md:hidden">
                <X aria-hidden="true" className="size-4" />
              </AnimatedSidebarClose>
            </div>
          </AnimatedSidebarHeader>

            {/* Content */}
            <AnimatedSidebarContent className="px-2 pt-1">
              {/* Top Utility Group */}
              <AnimatedSidebarGroup className="pb-2">
                <AnimatedSidebarGroupContent>
                  <AnimatedSidebarMenu>
                    <AnimatedSidebarMenuItem>
                      <AnimatedSidebarMenuButton
                        icon={<Search className="size-4" />}
                        onSelect={() => router.push("/listings")}
                      >
                        Search
                      </AnimatedSidebarMenuButton>
                    </AnimatedSidebarMenuItem>
                    <AnimatedSidebarMenuItem>
                      <AnimatedSidebarMenuButton
                        icon={<Sparkles className="size-4" />}
                        onSelect={handleOpenAi}
                      >
                        Bodlo AI
                      </AnimatedSidebarMenuButton>
                    </AnimatedSidebarMenuItem>
                    <AnimatedSidebarMenuItem>
                      <AnimatedSidebarMenuButton
                        isActive={pathname === "/dashboard/messages"}
                        icon={<MessageSquare className="size-4" />}
                        badge={
                          unreadMessages > 0
                            ? String(unreadMessages)
                            : undefined
                        }
                        onSelect={() => router.push("/dashboard/messages")}
                      >
                        Messages
                      </AnimatedSidebarMenuButton>
                    </AnimatedSidebarMenuItem>
                  </AnimatedSidebarMenu>
                </AnimatedSidebarGroupContent>
              </AnimatedSidebarGroup>

              {/* Main Role-Based Group */}
              <AnimatedSidebarGroup className="pt-1">
                <AnimatedSidebarGroupLabel>
                  Workspaces
                </AnimatedSidebarGroupLabel>
                <AnimatedSidebarGroupContent>
                  <AnimatedSidebarMenu>
                    {/* Buyer / User (hidden for Admin) */}
                    {!isAdmin && (
                      <>
                        <AnimatedSidebarMenuItem>
                          <AnimatedSidebarMenuButton
                            isActive={pathname === "/dashboard/user/orders"}
                            icon={<ShoppingBag className="size-4" />}
                            onSelect={() =>
                              router.push("/dashboard/user/orders")
                            }
                          >
                            My Orders
                          </AnimatedSidebarMenuButton>
                        </AnimatedSidebarMenuItem>
                        <AnimatedSidebarMenuItem>
                          <AnimatedSidebarMenuButton
                            isActive={pathname === "/dashboard/user/wishlist"}
                            icon={<Heart className="size-4" />}
                            onSelect={() =>
                              router.push("/dashboard/user/wishlist")
                            }
                          >
                            Wishlist
                          </AnimatedSidebarMenuButton>
                        </AnimatedSidebarMenuItem>
                        {!isApprovedSeller && (
                          <AnimatedSidebarMenuItem>
                            <AnimatedSidebarMenuButton
                              isActive={
                                pathname === "/dashboard/user/apply-seller"
                              }
                              icon={<Store className="size-4" />}
                              onSelect={() =>
                                router.push("/dashboard/user/apply-seller")
                              }
                            >
                              Become a Seller
                            </AnimatedSidebarMenuButton>
                          </AnimatedSidebarMenuItem>
                        )}
                      </>
                    )}

                    {/* Approved Seller */}
                    {isApprovedSeller && (
                      <>
                        <AnimatedSidebarMenuItem>
                          <AnimatedSidebarMenuButton
                            isActive={pathname === "/dashboard/seller"}
                            icon={<LayoutDashboard className="size-4" />}
                            onSelect={() => router.push("/dashboard/seller")}
                          >
                            Seller Analytics
                          </AnimatedSidebarMenuButton>
                        </AnimatedSidebarMenuItem>

                        <AnimatedSidebarMenuItem>
                          <AnimatedSidebarMenuButton
                            isActive={pathname.startsWith(
                              "/dashboard/seller/listings"
                            )}
                            ariaExpanded={openSection === "seller-listings"}
                            icon={<Package className="size-4" />}
                            onSelect={() =>
                              setOpenSection((cur) =>
                                cur === "seller-listings"
                                  ? null
                                  : "seller-listings"
                              )
                            }
                          >
                            Listings
                          </AnimatedSidebarMenuButton>
                          <AnimatedSidebarMenuSub
                            open={openSection === "seller-listings"}
                          >
                            <AnimatedSidebarMenuSubItem>
                              <AnimatedSidebarMenuSubButton
                                isActive={
                                  pathname === "/dashboard/seller/listings"
                                }
                                icon={<Package className="size-3.5" />}
                                onSelect={() =>
                                  router.push("/dashboard/seller/listings")
                                }
                              >
                                My Listings
                              </AnimatedSidebarMenuSubButton>
                            </AnimatedSidebarMenuSubItem>
                            <AnimatedSidebarMenuSubItem>
                              <AnimatedSidebarMenuSubButton
                                isActive={
                                  pathname === "/dashboard/seller/listings/new"
                                }
                                icon={<PlusSquare className="size-3.5" />}
                                onSelect={() =>
                                  router.push("/dashboard/seller/listings/new")
                                }
                              >
                                Create Listing
                              </AnimatedSidebarMenuSubButton>
                            </AnimatedSidebarMenuSubItem>
                          </AnimatedSidebarMenuSub>
                        </AnimatedSidebarMenuItem>

                        <AnimatedSidebarMenuItem>
                          <AnimatedSidebarMenuButton
                            isActive={pathname === "/dashboard/seller/orders"}
                            icon={<FolderKanban className="size-4" />}
                            onSelect={() =>
                              router.push("/dashboard/seller/orders")
                            }
                          >
                            Seller Orders
                          </AnimatedSidebarMenuButton>
                        </AnimatedSidebarMenuItem>
                      </>
                    )}

                    {/* Admin */}
                    {isAdmin && (
                      <>
                        <AnimatedSidebarMenuItem>
                          <AnimatedSidebarMenuButton
                            isActive={pathname === "/dashboard/admin"}
                            icon={<ShieldCheck className="size-4" />}
                            onSelect={() => router.push("/dashboard/admin")}
                          >
                            Admin Analytics
                          </AnimatedSidebarMenuButton>
                        </AnimatedSidebarMenuItem>

                        <AnimatedSidebarMenuItem>
                          <AnimatedSidebarMenuButton
                            isActive={
                              pathname.startsWith("/dashboard/admin/sellers") ||
                              pathname.startsWith("/dashboard/admin/listings")
                            }
                            ariaExpanded={openSection === "admin-moderation"}
                            icon={<UserCheck className="size-4" />}
                            onSelect={() =>
                              setOpenSection((cur) =>
                                cur === "admin-moderation"
                                  ? null
                                  : "admin-moderation"
                              )
                            }
                          >
                            Moderation
                          </AnimatedSidebarMenuButton>
                          <AnimatedSidebarMenuSub
                            open={openSection === "admin-moderation"}
                          >
                            <AnimatedSidebarMenuSubItem>
                              <AnimatedSidebarMenuSubButton
                                isActive={
                                  pathname === "/dashboard/admin/sellers"
                                }
                                onSelect={() =>
                                  router.push("/dashboard/admin/sellers")
                                }
                              >
                                Seller Applications
                              </AnimatedSidebarMenuSubButton>
                            </AnimatedSidebarMenuSubItem>
                            <AnimatedSidebarMenuSubItem>
                              <AnimatedSidebarMenuSubButton
                                isActive={
                                  pathname === "/dashboard/admin/listings"
                                }
                                onSelect={() =>
                                  router.push("/dashboard/admin/listings")
                                }
                              >
                                Listing Moderation
                              </AnimatedSidebarMenuSubButton>
                            </AnimatedSidebarMenuSubItem>
                          </AnimatedSidebarMenuSub>
                        </AnimatedSidebarMenuItem>

                        <AnimatedSidebarMenuItem>
                          <AnimatedSidebarMenuButton
                            isActive={
                              pathname === "/dashboard/admin/categories"
                            }
                            icon={<Tag className="size-4" />}
                            onSelect={() =>
                              router.push("/dashboard/admin/categories")
                            }
                          >
                            Categories
                          </AnimatedSidebarMenuButton>
                        </AnimatedSidebarMenuItem>

                        <AnimatedSidebarMenuItem>
                          <AnimatedSidebarMenuButton
                            isActive={pathname === "/dashboard/admin/orders"}
                            icon={<FolderKanban className="size-4" />}
                            onSelect={() =>
                              router.push("/dashboard/admin/orders")
                            }
                          >
                            All Orders
                          </AnimatedSidebarMenuButton>
                        </AnimatedSidebarMenuItem>

                        <AnimatedSidebarMenuItem>
                          <AnimatedSidebarMenuButton
                            isActive={pathname === "/dashboard/admin/users"}
                            icon={<Users className="size-4" />}
                            onSelect={() =>
                              router.push("/dashboard/admin/users")
                            }
                          >
                            Users
                          </AnimatedSidebarMenuButton>
                        </AnimatedSidebarMenuItem>

                        <AnimatedSidebarMenuItem>
                          <AnimatedSidebarMenuButton
                            isActive={
                              pathname === "/dashboard/admin/transactions"
                            }
                            icon={<Receipt className="size-4" />}
                            onSelect={() =>
                              router.push("/dashboard/admin/transactions")
                            }
                          >
                            Transactions
                          </AnimatedSidebarMenuButton>
                        </AnimatedSidebarMenuItem>

                        <AnimatedSidebarMenuItem>
                          <AnimatedSidebarMenuButton
                            isActive={pathname === "/dashboard/admin/reviews"}
                            icon={<Star className="size-4" />}
                            onSelect={() =>
                              router.push("/dashboard/admin/reviews")
                            }
                          >
                            Reviews
                          </AnimatedSidebarMenuButton>
                        </AnimatedSidebarMenuItem>
                      </>
                    )}
                  </AnimatedSidebarMenu>
                </AnimatedSidebarGroupContent>
              </AnimatedSidebarGroup>
            </AnimatedSidebarContent>

            {/* Footer */}
            <AnimatedSidebarFooter className="gap-2 border-border border-t p-3">
              <div className="flex min-h-11 w-full items-center gap-3 overflow-hidden rounded-xl p-1 text-left">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#e8f3ee] text-xs font-semibold text-[#1b7a53] dark:bg-[#1b7a53]/25 dark:text-emerald-300">
                  {getInitials(user?.name)}
                </span>
                <span className="min-w-0 flex-1 group-data-[state=collapsed]/sidebar:hidden">
                  <span className="block truncate text-sm font-medium text-foreground">
                    {user?.name}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {user?.email}
                  </span>
                </span>
                <ChevronRight
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground group-data-[state=collapsed]/sidebar:hidden"
                />
              </div>

              <div className="flex items-center justify-between gap-2 px-1 group-data-[state=collapsed]/sidebar:hidden">
                <span className="rounded-full border border-border bg-muted/50 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                  {user?.role}
                  {user?.role === "seller" && user.sellerStatus
                    ? ` • ${user.sellerStatus}`
                    : ""}
                </span>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <LogOut className="size-3.5" />
                  Logout
                </button>
              </div>
            </AnimatedSidebarFooter>

            <AnimatedSidebarRail />
          </AnimatedSidebar>

          <AnimatedSidebarInset
            className={
              isMessagesPage
                ? "h-svh min-h-0 overflow-hidden bg-background"
                : "min-h-0 bg-background"
            }
          >
            <header className="flex h-16 shrink-0 items-center border-border border-b px-4">
              <div className="flex items-center gap-3">
                <AnimatedSidebarTrigger className="text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
                  <PanelLeft aria-hidden="true" className="size-4" />
                </AnimatedSidebarTrigger>
                <div className="h-5 w-px bg-border" />
                <p className="text-sm font-medium text-foreground">
                  {pageTitle}
                </p>
              </div>
              <ThemeToggle className="ml-auto" />
            </header>

            <div
              className={
                isMessagesPage
                  ? "min-h-0 flex-1 overflow-hidden p-0"
                  : "min-h-0 flex-1 overflow-y-auto p-4 sm:p-6"
              }
            >
              {children}
            </div>
          </AnimatedSidebarInset>
        </AnimatedSidebarProvider>
    </ProtectedRoute>
  );
}
