"use client";

import {
  CheckCircle2,
  CreditCard,
  Download,
  Heart,
  LayoutDashboard,
  Loader2,
  Package,
  Star,
  Store,
  Upload,
  User as UserIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { RoleGuard as ProtectedRoute } from "@/components/shared/RoleGuard";
import { useAuth } from "@/components/providers/AuthProvider";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";
import { uploadImageToImgBB } from "@/lib/imgbb";
import { downloadBodloOrderReceipt } from "@/lib/invoice";
import { formatTaka } from "@/lib/utils";
import type {
  ListingItem,
  OrderItem,
  ReviewItem,
  SellerApplicationItem,
} from "@/types/marketplace";

type UserTab =
  | "overview"
  | "orders"
  | "wishlist"
  | "reviews"
  | "become-seller"
  | "profile";

interface UserAnalyticsData {
  totalOrders: number;
  totalSpent: number;
  pendingOrders: number;
  confirmedOrders: number;
  shippedOrders: number;
  deliveredOrders: number;
  wishlistCount: number;
  recentOrders: Array<{
    _id: string;
    amount: number;
    status: string;
    paymentStatus: string;
    createdAt: string;
    listing?: { _id: string; title?: string };
  }>;
  recentReviews: Array<{
    _id: string;
    rating: number;
    comment?: string;
    createdAt: string;
    listing?: { _id: string; title?: string };
  }>;
}

const TABS: Array<{ id: UserTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "orders", label: "My Orders", icon: Package },
  { id: "wishlist", label: "Wishlist", icon: Heart },
  { id: "reviews", label: "My Reviews", icon: Star },
  { id: "become-seller", label: "Become a Seller", icon: Store },
  { id: "profile", label: "Profile", icon: UserIcon },
];

function UserDashboardInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, refreshUser } = useAuth();

  const initialTab = (searchParams.get("tab") as UserTab) || "overview";
  const [activeTab, setActiveTab] = useState<UserTab>(
    TABS.some((t) => t.id === initialTab) ? initialTab : "overview"
  );

  // Data states
  const [analytics, setAnalytics] = useState<UserAnalyticsData | null>(null);
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<OrderItem | null>(null);
  const [wishlist, setWishlist] = useState<ListingItem[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [applications, setApplications] = useState<SellerApplicationItem[]>([]);
  const [loadingTab, setLoadingTab] = useState(false);

  // Review form state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  // Become seller form state
  const [businessName, setBusinessName] = useState("");
  const [businessDescription, setBusinessDescription] = useState("");
  const [nidOrDocument, setNidOrDocument] = useState("");
  const [submittingApp, setSubmittingApp] = useState(false);

  // Profile form state
  const [profileName, setProfileName] = useState("");
  const [profilePhone, setProfilePhone] = useState("");
  const [profileAddress, setProfileAddress] = useState("");
  const [profileImage, setProfileImage] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  useEffect(() => {
    const paramTab = searchParams.get("tab") as UserTab | null;
    if (paramTab && TABS.some((t) => t.id === paramTab)) {
      setActiveTab(paramTab);
    }
  }, [searchParams]);

  useEffect(() => {
    if (user) {
      setProfileName(user.name || "");
      setProfilePhone(user.phone || "");
      setProfileAddress(user.address || "");
      setProfileImage(user.profileImage || "");
    }
  }, [user]);

  const switchTab = (tab: UserTab) => {
    setActiveTab(tab);
    router.replace(`/dashboard/user?tab=${tab}`);
  };

  const loadTabData = useCallback(async (tab: UserTab) => {
    setLoadingTab(true);
    try {
      if (tab === "overview") {
        const res = await apiFetch<UserAnalyticsData>("/api/analytics/user", {
          auth: true,
        });
        setAnalytics(res.data);
      } else if (tab === "orders") {
        const res = await apiFetch<OrderItem[]>("/api/orders/buyer", {
          auth: true,
          query: { limit: 50 },
        });
        setOrders(res.data ?? []);
      } else if (tab === "wishlist") {
        const res = await apiFetch<ListingItem[]>("/api/users/wishlist", {
          auth: true,
        });
        setWishlist(res.data ?? []);
      } else if (tab === "reviews") {
        const res = await apiFetch<ReviewItem[]>("/api/reviews/my", {
          auth: true,
          query: { limit: 50 },
        });
        setReviews(res.data ?? []);
      } else if (tab === "become-seller") {
        const res = await apiFetch<SellerApplicationItem[]>(
          "/api/seller-applications/me",
          { auth: true }
        );
        setApplications(res.data ?? []);
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to load dashboard data"
      );
    } finally {
      setLoadingTab(false);
    }
  }, []);

  useEffect(() => {
    void loadTabData(activeTab);
  }, [activeTab, loadTabData]);

  const handleOpenOrderDetail = async (orderId: string) => {
    try {
      const res = await apiFetch<OrderItem>(`/api/orders/${orderId}`, {
        auth: true,
      });
      setSelectedOrder(res.data);
      setReviewRating(5);
      setReviewComment("");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to load order details"
      );
    }
  };

  const handlePayUnpaidOrder = async (orderId: string) => {
    try {
      const res = await apiFetch<{ url: string }>(
        "/api/payments/create-checkout-session",
        {
          method: "POST",
          auth: true,
          body: { orderId },
        }
      );
      if (res.data?.url) {
        window.location.href = res.data.url;
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to open Stripe Checkout"
      );
    }
  };

  const handleMarkDelivered = async (orderId: string) => {
    try {
      await apiFetch(`/api/orders/${orderId}/deliver`, {
        method: "PATCH",
        auth: true,
      });
      toast.success("Order marked as delivered! You can now leave a review.");
      await loadTabData("orders");
      await handleOpenOrderDetail(orderId);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to mark order delivered"
      );
    }
  };

  const handleSubmitReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    try {
      setSubmittingReview(true);
      await apiFetch("/api/reviews", {
        method: "POST",
        auth: true,
        body: {
          orderId: selectedOrder._id,
          rating: reviewRating,
          comment: reviewComment.trim(),
        },
      });
      toast.success("Review submitted! Thank you for rating this seller.");
      setReviewComment("");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to submit review"
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleRemoveWishlist = async (listingId: string) => {
    try {
      await apiFetch(`/api/users/wishlist/${listingId}`, {
        method: "POST",
        auth: true,
      });
      setWishlist((prev) => prev.filter((item) => item._id !== listingId));
      toast.success("Removed from wishlist");
      void refreshUser();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update wishlist"
      );
    }
  };

  const handleSubmitSellerApplication = async (e: FormEvent) => {
    e.preventDefault();
    try {
      setSubmittingApp(true);
      await apiFetch("/api/seller-applications", {
        method: "POST",
        auth: true,
        body: {
          businessName: businessName.trim(),
          businessDescription: businessDescription.trim(),
          nidOrDocument: nidOrDocument.trim(),
        },
      });
      toast.success("Seller application submitted for Bodlo admin review!");
      setBusinessName("");
      setBusinessDescription("");
      setNidOrDocument("");
      await refreshUser();
      await loadTabData("become-seller");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to submit seller application"
      );
    } finally {
      setSubmittingApp(false);
    }
  };

  const handleUploadProfileImage = async (file: File | undefined) => {
    if (!file) return;
    try {
      setUploadingImage(true);
      const uploaded = await uploadImageToImgBB(file);
      setProfileImage(uploaded.displayUrl);
      toast.success("Profile photo uploaded via ImgBB!");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Image upload failed"
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const handleUploadNidDoc = async (file: File | undefined) => {
    if (!file) return;
    try {
      setUploadingImage(true);
      const uploaded = await uploadImageToImgBB(file);
      setNidOrDocument(uploaded.displayUrl);
      toast.success("Verification document uploaded via ImgBB!");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Document upload failed"
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    try {
      setSavingProfile(true);
      await apiFetch("/api/users/me", {
        method: "PATCH",
        auth: true,
        body: {
          name: profileName.trim(),
          phone: profilePhone.trim(),
          address: profileAddress.trim(),
          profileImage: profileImage.trim(),
        },
      });
      await refreshUser();
      toast.success("Profile updated successfully!");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update profile"
      );
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">User Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Welcome back, {user?.name}. Manage your Bodlo orders, wishlist, and
            account.
          </p>
        </div>
        {user?.role === "seller" && (
          <Link href="/dashboard/seller">
            <Button variant="outline" size="sm">
              <Store className="mr-1.5 h-4 w-4" />
              Switch to Seller Dashboard
            </Button>
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Sidebar */}
        <aside className="lg:col-span-3">
          <nav className="flex flex-row gap-1 overflow-x-auto rounded-xl border bg-card p-2 lg:flex-col">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => switchTab(tab.id)}
                  className={`flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Content */}
        <div className="lg:col-span-9 space-y-6">
          {loadingTab && activeTab !== "profile" ? (
            <div className="flex h-56 items-center justify-center rounded-xl border bg-card">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <>
              {/* OVERVIEW */}
              {activeTab === "overview" && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-xl border bg-card p-5">
                      <p className="text-xs font-medium text-muted-foreground">
                        Total Orders
                      </p>
                      <p className="mt-1 text-2xl font-bold">
                        {analytics?.totalOrders ?? 0}
                      </p>
                    </div>
                    <div className="rounded-xl border bg-card p-5">
                      <p className="text-xs font-medium text-muted-foreground">
                        Total Spent
                      </p>
                      <p className="mt-1 text-2xl font-bold">
                        {formatTaka(analytics?.totalSpent ?? 0)}
                      </p>
                    </div>
                    <div className="rounded-xl border bg-card p-5">
                      <p className="text-xs font-medium text-muted-foreground">
                        Saved Wishlist
                      </p>
                      <p className="mt-1 text-2xl font-bold">
                        {analytics?.wishlistCount ?? 0}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <div className="rounded-xl border bg-card p-5">
                      <div className="mb-3 flex items-center justify-between">
                        <h2 className="font-semibold">Recent Orders</h2>
                        <button
                          type="button"
                          onClick={() => switchTab("orders")}
                          className="text-xs font-medium underline"
                        >
                          View all
                        </button>
                      </div>
                      {!analytics?.recentOrders?.length ? (
                        <p className="text-sm text-muted-foreground">
                          No orders placed yet.
                        </p>
                      ) : (
                        <div className="divide-y text-sm">
                          {analytics.recentOrders.map((o) => (
                            <div
                              key={o._id}
                              className="flex items-center justify-between py-2.5"
                            >
                              <div>
                                <p className="font-medium">
                                  {o.listing?.title || "Marketplace Order"}
                                </p>
                                <p className="text-xs text-muted-foreground capitalize">
                                  {o.status} • {o.paymentStatus}
                                </p>
                              </div>
                              <span className="font-semibold">
                                {formatTaka(o.amount)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="rounded-xl border bg-card p-5">
                      <div className="mb-3 flex items-center justify-between">
                        <h2 className="font-semibold">Recent Reviews</h2>
                        <button
                          type="button"
                          onClick={() => switchTab("reviews")}
                          className="text-xs font-medium underline"
                        >
                          View all
                        </button>
                      </div>
                      {!analytics?.recentReviews?.length ? (
                        <p className="text-sm text-muted-foreground">
                          No reviews submitted yet.
                        </p>
                      ) : (
                        <div className="divide-y text-sm">
                          {analytics.recentReviews.map((r) => (
                            <div key={r._id} className="py-2.5">
                              <div className="flex items-center justify-between">
                                <span className="font-medium">
                                  {r.listing?.title || "Reviewed Item"}
                                </span>
                                <span className="text-xs font-semibold text-amber-600">
                                  {r.rating}/5 ★
                                </span>
                              </div>
                              {r.comment && (
                                <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                                  {r.comment}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ORDERS + ORDER DETAILS */}
              {activeTab === "orders" && (
                <div className="space-y-6">
                  <div className="rounded-xl border bg-card p-5">
                    <h2 className="mb-4 text-lg font-semibold">My Orders</h2>
                    {orders.length === 0 ? (
                      <div className="py-10 text-center text-sm text-muted-foreground">
                        You haven&apos;t ordered anything yet.{" "}
                        <Link href="/listings" className="underline text-foreground">
                          Browse Bodlo listings
                        </Link>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead className="border-b text-xs uppercase text-muted-foreground">
                            <tr>
                              <th className="pb-2.5 pr-4">Item</th>
                              <th className="pb-2.5 pr-4">Amount</th>
                              <th className="pb-2.5 pr-4">Status</th>
                              <th className="pb-2.5 pr-4">Payment</th>
                              <th className="pb-2.5 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y">
                            {orders.map((order) => {
                              const title =
                                typeof order.listingId === "object" &&
                                order.listingId
                                  ? order.listingId.title
                                  : "Listing";
                              return (
                                <tr key={order._id}>
                                  <td className="py-3 pr-4 font-medium">
                                    {title}
                                  </td>
                                  <td className="py-3 pr-4">
                                    {formatTaka(order.amount)}
                                  </td>
                                  <td className="py-3 pr-4 capitalize">
                                    <span className="rounded-full border px-2 py-0.5 text-xs">
                                      {order.status}
                                    </span>
                                  </td>
                                  <td className="py-3 pr-4 capitalize">
                                    <span className="rounded-full bg-muted px-2 py-0.5 text-xs">
                                      {order.paymentStatus}
                                    </span>
                                  </td>
                                  <td className="py-3 text-right">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() =>
                                        void handleOpenOrderDetail(order._id)
                                      }
                                    >
                                      Details
                                    </Button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* Selected Order Details Panel */}
                  {selectedOrder && (
                    <div className="rounded-xl border bg-card p-6 space-y-5">
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-4">
                        <div>
                          <span className="text-xs uppercase text-muted-foreground">
                            Order Details
                          </span>
                          <h3 className="text-lg font-bold">
                            {typeof selectedOrder.listingId === "object" &&
                            selectedOrder.listingId
                              ? selectedOrder.listingId.title
                              : "Order Item"}
                          </h3>
                          <p className="text-xs text-muted-foreground">
                            Order ID: {selectedOrder._id}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              downloadBodloOrderReceipt(selectedOrder)
                            }
                          >
                            <Download className="mr-1.5 h-4 w-4" />
                            Download Bodlo PDF Receipt
                          </Button>
                          {selectedOrder.paymentStatus === "unpaid" &&
                            selectedOrder.status === "pending" && (
                              <Button
                                size="sm"
                                onClick={() =>
                                  void handlePayUnpaidOrder(selectedOrder._id)
                                }
                              >
                                <CreditCard className="mr-1.5 h-4 w-4" />
                                Pay Now
                              </Button>
                            )}
                          {selectedOrder.status === "shipped" && (
                            <Button
                              size="sm"
                              onClick={() =>
                                void handleMarkDelivered(selectedOrder._id)
                              }
                            >
                              <CheckCircle2 className="mr-1.5 h-4 w-4" />
                              Mark as Delivered
                            </Button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                        <div>
                          <p className="text-xs text-muted-foreground">Amount</p>
                          <p className="font-semibold">
                            {formatTaka(selectedOrder.amount)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Status</p>
                          <p className="capitalize font-medium">
                            {selectedOrder.status} ({selectedOrder.paymentStatus})
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">
                            Shipping Address
                          </p>
                          <p>{selectedOrder.shippingAddress}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">
                            Transaction ID
                          </p>
                          <p className="font-mono text-xs">
                            {selectedOrder.payment?.transactionId || "—"}
                          </p>
                        </div>
                      </div>

                      {/* Leave Review Form (Delivered Orders Only) */}
                      {selectedOrder.status === "delivered" && (
                        <form
                          onSubmit={handleSubmitReview}
                          className="rounded-xl border bg-muted/30 p-4 space-y-3"
                        >
                          <h4 className="text-sm font-semibold">
                            Leave a Verified Buyer Review
                          </h4>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">
                              Rating:
                            </span>
                            {[1, 2, 3, 4, 5].map((num) => (
                              <button
                                key={num}
                                type="button"
                                onClick={() => setReviewRating(num)}
                                className={`rounded-md px-2 py-1 text-xs font-semibold border ${
                                  reviewRating >= num
                                    ? "bg-amber-500 text-white border-amber-500"
                                    : "bg-background"
                                }`}
                              >
                                {num} ★
                              </button>
                            ))}
                          </div>
                          <textarea
                            rows={2}
                            value={reviewComment}
                            onChange={(e) => setReviewComment(e.target.value)}
                            placeholder="Share your experience with the item and seller..."
                            className="w-full rounded-lg border bg-background p-2.5 text-sm"
                          />
                          <Button
                            type="submit"
                            size="sm"
                            disabled={submittingReview}
                          >
                            {submittingReview ? "Submitting..." : "Submit Review"}
                          </Button>
                        </form>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* WISHLIST */}
              {activeTab === "wishlist" && (
                <div className="rounded-xl border bg-card p-5">
                  <h2 className="mb-4 text-lg font-semibold">
                    Saved Wishlist (Price-Drop Alerts Enabled)
                  </h2>
                  {wishlist.length === 0 ? (
                    <p className="py-10 text-center text-sm text-muted-foreground">
                      Your wishlist is empty. Save listings to get notified when
                      prices drop.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {wishlist.map((item) => (
                        <div
                          key={item._id}
                          className="flex items-center gap-3 rounded-xl border p-3"
                        >
                          {item.images?.[0] ? (
                            <img
                              src={item.images[0]}
                              alt={item.title}
                              className="h-16 w-16 rounded-lg object-cover"
                            />
                          ) : (
                            <div className="h-16 w-16 rounded-lg bg-muted" />
                          )}
                          <div className="min-w-0 flex-1">
                            <Link
                              href={`/listings/${item._id}`}
                              className="truncate block text-sm font-semibold hover:underline"
                            >
                              {item.title}
                            </Link>
                            <p className="text-sm font-bold">
                              {formatTaka(item.price)}
                            </p>
                            <p className="text-xs text-muted-foreground capitalize">
                              {item.condition} • {item.status}
                            </p>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => void handleRemoveWishlist(item._id)}
                          >
                            Remove
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* MY REVIEWS */}
              {activeTab === "reviews" && (
                <div className="rounded-xl border bg-card p-5">
                  <h2 className="mb-4 text-lg font-semibold">My Reviews</h2>
                  {reviews.length === 0 ? (
                    <p className="py-10 text-center text-sm text-muted-foreground">
                      You haven&apos;t submitted any reviews yet. Mark a shipped
                      order as delivered to review the seller.
                    </p>
                  ) : (
                    <div className="divide-y">
                      {reviews.map((rev) => {
                        const title =
                          typeof rev.listingId === "object" && rev.listingId
                            ? rev.listingId.title
                            : "Reviewed Listing";
                        return (
                          <div key={rev._id} className="py-3.5">
                            <div className="flex items-center justify-between">
                              <span className="font-medium text-sm">{title}</span>
                              <span className="text-xs font-semibold text-amber-600">
                                {rev.rating}/5 ★
                              </span>
                            </div>
                            {rev.comment && (
                              <p className="mt-1 text-sm text-muted-foreground">
                                {rev.comment}
                              </p>
                            )}
                            <span className="mt-1 block text-xs text-muted-foreground">
                              {new Date(rev.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* BECOME A SELLER */}
              {activeTab === "become-seller" && (
                <div className="space-y-6">
                  {user?.role === "seller" &&
                  user?.sellerStatus === "approved" ? (
                    <div className="rounded-xl border bg-emerald-50/60 dark:bg-emerald-950/20 p-6">
                      <h2 className="text-lg font-semibold text-emerald-700 dark:text-emerald-400">
                        You are an Approved Bodlo Seller!
                      </h2>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Start publishing pre-owned listings and managing sales in
                        your Seller Dashboard.
                      </p>
                      <Link
                        href="/dashboard/seller"
                        className="mt-4 inline-block"
                      >
                        <Button>Open Seller Dashboard</Button>
                      </Link>
                    </div>
                  ) : (
                    <form
                      onSubmit={handleSubmitSellerApplication}
                      className="rounded-xl border bg-card p-6 space-y-4"
                    >
                      <div>
                        <h2 className="text-lg font-semibold">
                          Apply to Become a Seller on Bodlo
                        </h2>
                        <p className="text-sm text-muted-foreground">
                          Submit your store details and verification document. A
                          Bodlo admin will review and notify you by email.
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-sm font-medium">
                          Business / Store Name
                        </label>
                        <input
                          type="text"
                          required
                          value={businessName}
                          onChange={(e) => setBusinessName(e.target.value)}
                          placeholder="e.g. Dhaka Pre-Owned Tech"
                          className="h-10 w-full rounded-lg border bg-background px-3 text-sm"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-sm font-medium">
                          Business Description
                        </label>
                        <textarea
                          rows={3}
                          required
                          value={businessDescription}
                          onChange={(e) =>
                            setBusinessDescription(e.target.value)
                          }
                          placeholder="Describe the types of pre-owned goods you plan to sell..."
                          className="w-full rounded-lg border bg-background p-3 text-sm"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-sm font-medium">
                          NID Number or Verification Document URL
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            required
                            value={nidOrDocument}
                            onChange={(e) => setNidOrDocument(e.target.value)}
                            placeholder="NID number or ImgBB document URL"
                            className="h-10 flex-1 rounded-lg border bg-background px-3 text-sm"
                          />
                          <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-xs font-medium hover:bg-muted">
                            <Upload className="h-3.5 w-3.5" />
                            Upload
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) =>
                                void handleUploadNidDoc(e.target.files?.[0])
                              }
                            />
                          </label>
                        </div>
                      </div>

                      <Button
                        type="submit"
                        disabled={submittingApp || uploadingImage}
                      >
                        {submittingApp
                          ? "Submitting Application..."
                          : "Submit Seller Application"}
                      </Button>
                    </form>
                  )}

                  {applications.length > 0 && (
                    <div className="rounded-xl border bg-card p-5">
                      <h3 className="mb-3 font-semibold">
                        Your Application History
                      </h3>
                      <div className="divide-y text-sm">
                        {applications.map((app) => (
                          <div
                            key={app._id}
                            className="flex items-center justify-between py-3"
                          >
                            <div>
                              <p className="font-medium">{app.businessName}</p>
                              <p className="text-xs text-muted-foreground">
                                Submitted{" "}
                                {new Date(app.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                            <span className="rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize">
                              {app.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* PROFILE */}
              {activeTab === "profile" && (
                <form
                  onSubmit={handleSaveProfile}
                  className="rounded-xl border bg-card p-6 space-y-4"
                >
                  <h2 className="text-lg font-semibold">Profile Settings</h2>

                  <div className="flex items-center gap-4">
                    {profileImage ? (
                      <img
                        src={profileImage}
                        alt={profileName}
                        className="h-16 w-16 rounded-full object-cover border"
                      />
                    ) : (
                      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-muted text-lg font-bold">
                        {profileName.charAt(0).toUpperCase() || "U"}
                      </span>
                    )}
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium hover:bg-muted">
                      <Upload className="h-3.5 w-3.5" />
                      {uploadingImage ? "Uploading..." : "Upload Avatar (ImgBB)"}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          void handleUploadProfileImage(e.target.files?.[0])
                        }
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium">Full Name</label>
                      <input
                        type="text"
                        required
                        value={profileName}
                        onChange={(e) => setProfileName(e.target.value)}
                        className="h-10 w-full rounded-lg border bg-background px-3 text-sm"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium">Phone</label>
                      <input
                        type="text"
                        value={profilePhone}
                        onChange={(e) => setProfilePhone(e.target.value)}
                        placeholder="+880..."
                        className="h-10 w-full rounded-lg border bg-background px-3 text-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">
                      Default Shipping Address
                    </label>
                    <textarea
                      rows={2}
                      value={profileAddress}
                      onChange={(e) => setProfileAddress(e.target.value)}
                      className="w-full rounded-lg border bg-background p-3 text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">
                      Profile Image URL
                    </label>
                    <input
                      type="url"
                      value={profileImage}
                      onChange={(e) => setProfileImage(e.target.value)}
                      placeholder="https://i.ibb.co/..."
                      className="h-10 w-full rounded-lg border bg-background px-3 text-sm"
                    />
                  </div>

                  <Button type="submit" disabled={savingProfile || uploadingImage}>
                    {savingProfile ? "Saving..." : "Save Profile"}
                  </Button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function UserDashboardPage() {
  return (
    <ProtectedRoute>
      <Suspense
        fallback={
          <div className="flex min-h-[60vh] items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        }
      >
        <UserDashboardInner />
      </Suspense>
    </ProtectedRoute>
  );
}
