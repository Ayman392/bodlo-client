"use client";

import {
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  LayoutDashboard,
  Loader2,
  Package,
  Plus,
  ShoppingBag,
  Sparkles,
  Store,
  Trash2,
  Truck,
  Upload,
  User as UserIcon,
  X,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { RoleGuard as ProtectedRoute } from "@/components/shared/RoleGuard";
import { useAuth } from "@/components/providers/AuthProvider";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";
import { uploadImageToImgBB } from "@/lib/imgbb";
import { downloadBodloOrderReceipt } from "@/lib/invoice";
import { formatTaka } from "@/lib/utils";
import type {
  CategoryItem,
  ListingCondition,
  ListingItem,
  OrderItem,
} from "@/types/marketplace";

type SellerTab =
  | "overview"
  | "listings"
  | "create"
  | "sales"
  | "purchases"
  | "profile";

interface SellerAnalyticsData {
  totalListings: number;
  totalViews: number;
  listingsByStatus: Array<{ status: string; count: number; totalViews: number }>;
  ordersReceived: number;
  paidOrders: number;
  salesRevenue: number;
  pendingShipments: number;
  shippedOrders: number;
  deliveredOrders: number;
  averageRating: number;
  totalReviews: number;
  monthlyRevenueTrend: Array<{
    period: string;
    revenue: number;
    orders: number;
  }>;
}

const TABS: Array<{ id: SellerTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "listings", label: "My Listings", icon: Store },
  { id: "create", label: "Create / Edit Listing", icon: Plus },
  { id: "sales", label: "Sales Orders", icon: Truck },
  { id: "purchases", label: "My Purchases", icon: ShoppingBag },
  { id: "profile", label: "Store Profile", icon: UserIcon },
];

function SellerDashboardInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, refreshUser } = useAuth();

  const initialTab = (searchParams.get("tab") as SellerTab) || "overview";
  const [activeTab, setActiveTab] = useState<SellerTab>(
    TABS.some((t) => t.id === initialTab) ? initialTab : "overview"
  );

  const [loadingTab, setLoadingTab] = useState(false);
  const [analytics, setAnalytics] = useState<SellerAnalyticsData | null>(null);
  const [listings, setListings] = useState<ListingItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [salesOrders, setSalesOrders] = useState<OrderItem[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<OrderItem[]>([]);

  // Create/Edit listing form state
  const [editingListingId, setEditingListingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [condition, setCondition] = useState<ListingCondition>("like-new");
  const [location, setLocation] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [manualImageUrl, setManualImageUrl] = useState("");
  const [featuredRequest, setFeaturedRequest] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [savingListing, setSavingListing] = useState(false);

  // Store profile state
  const [profileName, setProfileName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [businessDescription, setBusinessDescription] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [profileImage, setProfileImage] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const isApprovedSeller =
    user?.role === "seller" && user?.sellerStatus === "approved";

  useEffect(() => {
    const paramTab = searchParams.get("tab") as SellerTab | null;
    if (paramTab && TABS.some((t) => t.id === paramTab)) {
      setActiveTab(paramTab);
    }
  }, [searchParams]);

  useEffect(() => {
    if (user) {
      setProfileName(user.name || "");
      setBusinessName(user.businessName || "");
      setBusinessDescription(user.businessDescription || "");
      setPhone(user.phone || "");
      setAddress(user.address || "");
      setProfileImage(user.profileImage || "");
    }
  }, [user]);

  useEffect(() => {
    if (!isApprovedSeller) return;
    apiFetch<CategoryItem[]>("/api/categories")
      .then((res) => setCategories(res.data ?? []))
      .catch(() => setCategories([]));
  }, [isApprovedSeller]);

  const switchTab = (tab: SellerTab) => {
    setActiveTab(tab);
    router.replace(`/dashboard/seller?tab=${tab}`);
  };

  const loadTabData = useCallback(
    async (tab: SellerTab) => {
      if (!isApprovedSeller) return;
      if (tab === "create" || tab === "profile") return;

      setLoadingTab(true);
      try {
        if (tab === "overview") {
          const res = await apiFetch<SellerAnalyticsData>(
            "/api/analytics/seller",
            { auth: true }
          );
          setAnalytics(res.data);
        } else if (tab === "listings") {
          const res = await apiFetch<ListingItem[]>("/api/listings/my", {
            auth: true,
            query: { limit: 50 },
          });
          setListings(res.data ?? []);
        } else if (tab === "sales") {
          const res = await apiFetch<OrderItem[]>("/api/orders/seller/sales", {
            auth: true,
            query: { limit: 50 },
          });
          setSalesOrders(res.data ?? []);
        } else if (tab === "purchases") {
          const res = await apiFetch<OrderItem[]>(
            "/api/orders/seller/purchases",
            { auth: true, query: { limit: 50 } }
          );
          setPurchaseOrders(res.data ?? []);
        }
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : "Failed to load seller dashboard data"
        );
      } finally {
        setLoadingTab(false);
      }
    },
    [isApprovedSeller]
  );

  useEffect(() => {
    void loadTabData(activeTab);
  }, [activeTab, loadTabData]);

  // Strict gate behind sellerStatus === 'approved'
  if (!isApprovedSeller) {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center px-4 text-center">
        <div className="w-full rounded-2xl border bg-card p-8 shadow-sm">
          {user?.sellerStatus === "pending" ? (
            <>
              <Clock className="mx-auto h-12 w-12 text-amber-500" />
              <h1 className="mt-4 text-2xl font-bold">
                Seller Application Pending Approval
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Your Bodlo seller application for{" "}
                <strong>{user.businessName || "your store"}</strong> is currently
                under review by an administrator. You&apos;ll receive a Bodlo
                email and notification as soon as it&apos;s approved.
              </p>
              <div className="mt-6 flex justify-center gap-3">
                <Link href="/dashboard/user?tab=become-seller">
                  <Button variant="outline">View Application Status</Button>
                </Link>
                <Link href="/listings">
                  <Button>Browse Marketplace</Button>
                </Link>
              </div>
            </>
          ) : user?.sellerStatus === "rejected" ? (
            <>
              <XCircle className="mx-auto h-12 w-12 text-destructive" />
              <h1 className="mt-4 text-2xl font-bold">
                Seller Application Rejected
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Your previous seller application was not approved. You can update
                your store details and submit a new application from your User
                Dashboard.
              </p>
              <div className="mt-6 flex justify-center gap-3">
                <Link href="/dashboard/user?tab=become-seller">
                  <Button>Re-Apply to Sell</Button>
                </Link>
                <Link href="/dashboard/user">
                  <Button variant="outline">User Dashboard</Button>
                </Link>
              </div>
            </>
          ) : (
            <>
              <Store className="mx-auto h-12 w-12 text-muted-foreground" />
              <h1 className="mt-4 text-2xl font-bold">
                Approved Seller Account Required
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Only approved sellers can access the Bodlo Seller Dashboard and
                publish listings. Apply to become a seller in under two minutes!
              </p>
              <div className="mt-6 flex justify-center gap-3">
                <Link href="/dashboard/user?tab=become-seller">
                  <Button>Apply to Become a Seller</Button>
                </Link>
                <Link href="/dashboard/user">
                  <Button variant="outline">Back to User Dashboard</Button>
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  const resetListingForm = () => {
    setEditingListingId(null);
    setTitle("");
    setDescription("");
    setPrice("");
    setCategoryId(categories[0]?._id ?? "");
    setCondition("like-new");
    setLocation("");
    setImages([]);
    setManualImageUrl("");
    setFeaturedRequest(false);
  };

  const handleEditListing = (item: ListingItem) => {
    setEditingListingId(item._id);
    setTitle(item.title);
    setDescription(item.description);
    setPrice(String(item.price));
    setCategoryId(
      typeof item.categoryId === "object" && item.categoryId
        ? item.categoryId._id
        : item.categoryId
    );
    setCondition(item.condition);
    setLocation(item.location);
    setImages(item.images ?? []);
    setFeaturedRequest(Boolean(item.isFeatured));
    switchTab("create");
  };

  const handleUploadListingImages = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    try {
      setUploadingImage(true);
      const uploadedUrls: string[] = [];
      for (const file of Array.from(files)) {
        const res = await uploadImageToImgBB(file);
        uploadedUrls.push(res.displayUrl);
      }
      setImages((prev) => [...prev, ...uploadedUrls].slice(0, 10));
      toast.success(`Uploaded ${uploadedUrls.length} image(s) via ImgBB!`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to upload image"
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const handleAddManualImageUrl = () => {
    const trimmed = manualImageUrl.trim();
    if (!trimmed) return;
    setImages((prev) => [...prev, trimmed].slice(0, 10));
    setManualImageUrl("");
  };

  const handleSaveListing = async (e: FormEvent) => {
    e.preventDefault();
    if (images.length === 0) {
      toast.error("Please upload or add at least one image URL.");
      return;
    }

    const payload = {
      title: title.trim(),
      description: description.trim(),
      price: Number(price),
      categoryId,
      condition,
      location: location.trim(),
      images,
    };

    try {
      setSavingListing(true);
      if (editingListingId) {
        await apiFetch(`/api/listings/${editingListingId}`, {
          method: "PATCH",
          auth: true,
          body: payload,
        });
        toast.success(
          "Listing updated! (If price decreased, wishlisted buyers were alerted.)"
        );
      } else {
        await apiFetch("/api/listings", {
          method: "POST",
          auth: true,
          body: payload,
        });
        toast.success(
          featuredRequest
            ? "Listing submitted for admin approval & featured review!"
            : "Listing created and submitted for admin approval!"
        );
      }
      resetListingForm();
      switchTab("listings");
      await loadTabData("listings");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to save listing"
      );
    } finally {
      setSavingListing(false);
    }
  };

  const handleDeleteListing = async (id: string) => {
    try {
      await apiFetch(`/api/listings/${id}`, {
        method: "DELETE",
        auth: true,
      });
      setListings((prev) => prev.filter((item) => item._id !== id));
      toast.success("Listing deleted successfully");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete listing"
      );
    }
  };

  const handleMarkShipped = async (orderId: string) => {
    try {
      await apiFetch(`/api/orders/${orderId}/ship`, {
        method: "PATCH",
        auth: true,
      });
      toast.success("Order marked as shipped! Buyer has been notified.");
      await loadTabData("sales");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to mark order shipped"
      );
    }
  };

  const handleMarkPurchaseDelivered = async (orderId: string) => {
    try {
      await apiFetch(`/api/orders/${orderId}/deliver`, {
        method: "PATCH",
        auth: true,
      });
      toast.success("Purchase marked as delivered!");
      await loadTabData("purchases");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to confirm delivery"
      );
    }
  };

  const handleSaveStoreProfile = async (e: FormEvent) => {
    e.preventDefault();
    try {
      setSavingProfile(true);
      await apiFetch("/api/users/me", {
        method: "PATCH",
        auth: true,
        body: {
          name: profileName.trim(),
          businessName: businessName.trim(),
          businessDescription: businessDescription.trim(),
          phone: phone.trim(),
          address: address.trim(),
          profileImage: profileImage.trim(),
        },
      });
      await refreshUser();
      toast.success("Seller profile updated!");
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
          <h1 className="text-2xl font-bold tracking-tight">
            Seller Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            {user?.businessName || user?.name} • Approved Bodlo Seller
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => {
            resetListingForm();
            switchTab("create");
          }}
        >
          <Plus className="mr-1.5 h-4 w-4" />
          New Listing
        </Button>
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

        {/* Content */}
        <div className="lg:col-span-9 space-y-6">
          {loadingTab ? (
            <div className="flex h-60 items-center justify-center rounded-xl border bg-card">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <>
              {/* OVERVIEW + RECHARTS */}
              {activeTab === "overview" && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <div className="rounded-xl border bg-card p-4">
                      <p className="text-xs text-muted-foreground">
                        Total Listings
                      </p>
                      <p className="mt-1 text-2xl font-bold">
                        {analytics?.totalListings ?? 0}
                      </p>
                    </div>
                    <div className="rounded-xl border bg-card p-4">
                      <p className="text-xs text-muted-foreground">
                        Sales Revenue
                      </p>
                      <p className="mt-1 text-2xl font-bold">
                        {formatTaka(analytics?.salesRevenue ?? 0)}
                      </p>
                    </div>
                    <div className="rounded-xl border bg-card p-4">
                      <p className="text-xs text-muted-foreground">
                        Orders Received
                      </p>
                      <p className="mt-1 text-2xl font-bold">
                        {analytics?.ordersReceived ?? 0}
                      </p>
                    </div>
                    <div className="rounded-xl border bg-card p-4">
                      <p className="text-xs text-muted-foreground">
                        Pending Shipments
                      </p>
                      <p className="mt-1 text-2xl font-bold">
                        {analytics?.pendingShipments ?? 0}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    {/* Monthly Revenue Chart */}
                    <div className="rounded-xl border bg-card p-5">
                      <h2 className="mb-4 text-sm font-semibold">
                        Monthly Sales Revenue (BDT)
                      </h2>
                      <div className="h-64 w-full">
                        {analytics?.monthlyRevenueTrend?.length ? (
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={analytics.monthlyRevenueTrend}>
                              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                              <XAxis dataKey="period" fontSize={12} />
                              <YAxis fontSize={12} />
                              <Tooltip />
                              <Bar
                                dataKey="revenue"
                                name="Revenue (৳)"
                                fill="#111827"
                                radius={[6, 6, 0, 0]}
                              />
                            </BarChart>
                          </ResponsiveContainer>
                        ) : (
                          <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                            Revenue chart will populate once paid orders arrive.
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Listings by Status Chart */}
                    <div className="rounded-xl border bg-card p-5">
                      <h2 className="mb-4 text-sm font-semibold">
                        Listings by Status
                      </h2>
                      <div className="h-64 w-full">
                        {analytics?.listingsByStatus?.length ? (
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={analytics.listingsByStatus}>
                              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                              <XAxis dataKey="status" fontSize={12} />
                              <YAxis allowDecimals={false} fontSize={12} />
                              <Tooltip />
                              <Bar
                                dataKey="count"
                                name="Listings"
                                fill="#374151"
                                radius={[6, 6, 0, 0]}
                              />
                            </BarChart>
                          </ResponsiveContainer>
                        ) : (
                          <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                            Create your first listing to view status breakdown.
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* MY LISTINGS */}
              {activeTab === "listings" && (
                <div className="rounded-xl border bg-card p-5">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-lg font-semibold">My Listings</h2>
                    <Button
                      size="sm"
                      onClick={() => {
                        resetListingForm();
                        switchTab("create");
                      }}
                    >
                      <Plus className="mr-1.5 h-4 w-4" />
                      Add Listing
                    </Button>
                  </div>

                  {listings.length === 0 ? (
                    <p className="py-10 text-center text-sm text-muted-foreground">
                      You haven&apos;t published any listings yet.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="border-b text-xs uppercase text-muted-foreground">
                          <tr>
                            <th className="pb-2.5 pr-4">Listing</th>
                            <th className="pb-2.5 pr-4">Price</th>
                            <th className="pb-2.5 pr-4">Status</th>
                            <th className="pb-2.5 pr-4">Views</th>
                            <th className="pb-2.5 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {listings.map((item) => (
                            <tr key={item._id}>
                              <td className="py-3 pr-4">
                                <div className="flex items-center gap-3">
                                  {item.images?.[0] ? (
                                    <img
                                      src={item.images[0]}
                                      alt={item.title}
                                      className="h-10 w-10 rounded-lg object-cover"
                                    />
                                  ) : (
                                    <div className="h-10 w-10 rounded-lg bg-muted" />
                                  )}
                                  <div>
                                    <Link
                                      href={`/listings/${item._id}`}
                                      className="font-medium hover:underline"
                                    >
                                      {item.title}
                                    </Link>
                                    {item.isFeatured && (
                                      <span className="ml-2 inline-flex items-center gap-0.5 rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium">
                                        <Sparkles className="h-2.5 w-2.5" />
                                        Featured
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 pr-4 font-semibold">
                                {formatTaka(item.price)}
                              </td>
                              <td className="py-3 pr-4 capitalize">
                                <span className="rounded-full border px-2 py-0.5 text-xs">
                                  {item.status}
                                </span>
                              </td>
                              <td className="py-3 pr-4">{item.views}</td>
                              <td className="py-3 text-right">
                                <div className="inline-flex gap-1.5">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleEditListing(item)}
                                  >
                                    <Edit3 className="h-3.5 w-3.5" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() =>
                                      void handleDeleteListing(item._id)
                                    }
                                    className="text-destructive hover:text-destructive"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* CREATE / EDIT LISTING FORM */}
              {activeTab === "create" && (
                <form
                  onSubmit={handleSaveListing}
                  className="rounded-xl border bg-card p-6 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold">
                      {editingListingId ? "Edit Listing" : "Create New Listing"}
                    </h2>
                    {editingListingId && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={resetListingForm}
                      >
                        Cancel Edit
                      </Button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium">Title</label>
                      <input
                        type="text"
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g. Sony WH-1000XM5 Headphones"
                        className="h-10 w-full rounded-lg border bg-background px-3 text-sm"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-sm font-medium">Price (BDT ৳)</label>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        required
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        placeholder="15500"
                        className="h-10 w-full rounded-lg border bg-background px-3 text-sm"
                      />
                      {editingListingId && (
                        <p className="text-[11px] text-muted-foreground">
                          Tip: Lowering the price automatically sends price-drop
                          alerts to wishlisted buyers.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium">Category</label>
                      <select
                        required
                        value={categoryId}
                        onChange={(e) => setCategoryId(e.target.value)}
                        className="h-10 w-full rounded-lg border bg-background px-3 text-sm"
                      >
                        <option value="">Select category</option>
                        {categories.map((cat) => (
                          <option key={cat._id} value={cat._id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-sm font-medium">Condition</label>
                      <select
                        value={condition}
                        onChange={(e) =>
                          setCondition(e.target.value as ListingCondition)
                        }
                        className="h-10 w-full rounded-lg border bg-background px-3 text-sm capitalize"
                      >
                        <option value="new">New</option>
                        <option value="like-new">Like-New</option>
                        <option value="used">Used</option>
                        <option value="refurbished">Refurbished</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-sm font-medium">Location</label>
                      <input
                        type="text"
                        required
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder="Dhaka, Dhanmondi"
                        className="h-10 w-full rounded-lg border bg-background px-3 text-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">Description</label>
                    <textarea
                      rows={4}
                      required
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Describe item condition, included accessories, and pickup/shipping details..."
                      className="w-full rounded-lg border bg-background p-3 text-sm"
                    />
                  </div>

                  {/* ImgBB Multi-Image Upload */}
                  <div className="space-y-2 rounded-xl border bg-muted/20 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-medium">
                        Listing Images (ImgBB Upload or URL)
                      </span>
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border bg-background px-3 py-1.5 text-xs font-medium hover:bg-muted">
                        <Upload className="h-3.5 w-3.5" />
                        {uploadingImage ? "Uploading..." : "Upload via ImgBB"}
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          onChange={(e) =>
                            void handleUploadListingImages(e.target.files)
                          }
                        />
                      </label>
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="url"
                        value={manualImageUrl}
                        onChange={(e) => setManualImageUrl(e.target.value)}
                        placeholder="Or paste an image URL (https://...)"
                        className="h-9 flex-1 rounded-lg border bg-background px-3 text-xs"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleAddManualImageUrl}
                      >
                        Add URL
                      </Button>
                    </div>

                    {images.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-2">
                        {images.map((url, idx) => (
                          <div
                            key={`${url}-${idx}`}
                            className="relative h-20 w-24 overflow-hidden rounded-lg border"
                          >
                            <img
                              src={url}
                              alt={`Listing preview ${idx + 1}`}
                              className="h-full w-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setImages((prev) =>
                                  prev.filter((_, i) => i !== idx)
                                )
                              }
                              className="absolute right-1 top-1 rounded-full bg-background/90 p-0.5 hover:bg-destructive hover:text-white"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Featured Toggle */}
                  <label className="flex items-center justify-between rounded-xl border p-3.5 cursor-pointer">
                    <div>
                      <span className="text-sm font-medium">
                        Request Featured Placement
                      </span>
                      <p className="text-xs text-muted-foreground">
                        Bodlo admins review featured placement during listing
                        approval.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={featuredRequest}
                      onChange={(e) => setFeaturedRequest(e.target.checked)}
                      className="h-4 w-4"
                    />
                  </label>

                  <Button
                    type="submit"
                    disabled={savingListing || uploadingImage}
                  >
                    {savingListing
                      ? "Saving..."
                      : editingListingId
                        ? "Save Changes"
                        : "Submit Listing for Approval"}
                  </Button>
                </form>
              )}

              {/* SALES ORDERS */}
              {activeTab === "sales" && (
                <div className="rounded-xl border bg-card p-5">
                  <h2 className="mb-4 text-lg font-semibold">
                    Incoming Sales Orders
                  </h2>
                  {salesOrders.length === 0 ? (
                    <p className="py-10 text-center text-sm text-muted-foreground">
                      No sales orders received yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {salesOrders.map((order) => {
                        const itemTitle =
                          typeof order.listingId === "object" && order.listingId
                            ? order.listingId.title
                            : "Listing";
                        const buyerName =
                          typeof order.buyerId === "object" && order.buyerId
                            ? order.buyerId.name
                            : "Buyer";
                        return (
                          <div
                            key={order._id}
                            className="flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center"
                          >
                            <div className="space-y-1">
                              <p className="font-semibold">{itemTitle}</p>
                              <p className="text-xs text-muted-foreground">
                                Buyer: {buyerName} • Ship to:{" "}
                                {order.shippingAddress}
                              </p>
                              <div className="flex gap-2 text-xs">
                                <span className="rounded-full border px-2 py-0.5 capitalize">
                                  {order.status}
                                </span>
                                <span className="rounded-full bg-muted px-2 py-0.5 capitalize">
                                  {order.paymentStatus}
                                </span>
                                <span className="font-semibold">
                                  {formatTaka(order.amount)}
                                </span>
                              </div>
                            </div>

                            {order.paymentStatus === "paid" &&
                              order.status === "confirmed" && (
                                <Button
                                  size="sm"
                                  onClick={() =>
                                    void handleMarkShipped(order._id)
                                  }
                                >
                                  <Truck className="mr-1.5 h-4 w-4" />
                                  Mark as Shipped
                                </Button>
                              )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* SELLER PURCHASES */}
              {activeTab === "purchases" && (
                <div className="rounded-xl border bg-card p-5">
                  <h2 className="mb-4 text-lg font-semibold">My Purchases</h2>
                  {purchaseOrders.length === 0 ? (
                    <p className="py-10 text-center text-sm text-muted-foreground">
                      You haven&apos;t purchased any items as a buyer yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {purchaseOrders.map((order) => {
                        const itemTitle =
                          typeof order.listingId === "object" && order.listingId
                            ? order.listingId.title
                            : "Listing";
                        return (
                          <div
                            key={order._id}
                            className="flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center"
                          >
                            <div>
                              <p className="font-semibold">{itemTitle}</p>
                              <p className="text-xs text-muted-foreground capitalize">
                                {formatTaka(order.amount)} • {order.status} •{" "}
                                {order.paymentStatus}
                              </p>
                            </div>
                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => downloadBodloOrderReceipt(order)}
                              >
                                <Download className="mr-1.5 h-3.5 w-3.5" />
                                Receipt
                              </Button>
                              {order.status === "shipped" && (
                                <Button
                                  size="sm"
                                  onClick={() =>
                                    void handleMarkPurchaseDelivered(order._id)
                                  }
                                >
                                  <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                                  Mark Delivered
                                </Button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* STORE PROFILE */}
              {activeTab === "profile" && (
                <form
                  onSubmit={handleSaveStoreProfile}
                  className="rounded-xl border bg-card p-6 space-y-4"
                >
                  <h2 className="text-lg font-semibold">
                    Seller Store Profile
                  </h2>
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
                      <label className="text-sm font-medium">
                        Business / Store Name
                      </label>
                      <input
                        type="text"
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        className="h-10 w-full rounded-lg border bg-background px-3 text-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-sm font-medium">
                      Business Description
                    </label>
                    <textarea
                      rows={3}
                      value={businessDescription}
                      onChange={(e) => setBusinessDescription(e.target.value)}
                      className="w-full rounded-lg border bg-background p-3 text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium">Phone</label>
                      <input
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="h-10 w-full rounded-lg border bg-background px-3 text-sm"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium">Address</label>
                      <input
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        className="h-10 w-full rounded-lg border bg-background px-3 text-sm"
                      />
                    </div>
                  </div>

                  <Button type="submit" disabled={savingProfile}>
                    {savingProfile ? "Saving..." : "Save Store Profile"}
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

export default function SellerDashboardPage() {
  return (
    <ProtectedRoute>
      <Suspense
        fallback={
          <div className="flex min-h-[60vh] items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        }
      >
        <SellerDashboardInner />
      </Suspense>
    </ProtectedRoute>
  );
}
