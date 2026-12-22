"use client";

import {
  ArrowLeft,
  Calendar,
  CreditCard,
  Eye,
  Heart,
  Loader2,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Star,
  Tag,
  X,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useState, type SyntheticEvent } from "react";
import { toast } from "sonner";
import { BuyerSellerChat } from "@/components/chat/BuyerSellerChat";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { listingsApi, ordersApi, paymentsApi, reviewsApi, usersApi } from "@/lib/api";
import { formatBDT, formatDate, getStatusBadgeColor } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Listing, Review } from "@/types/marketplace";

function ListingDetailsContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user, refreshUser } = useAuth();
  const listingId = params?.id;

  const [listing, setListing] = useState<Listing | null>(null);
  const [selectedImage, setSelectedImage] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [wishlisted, setWishlisted] = useState(false);
  const [wishlistBusy, setWishlistBusy] = useState(false);

  // Checkout Modal State
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [buying, setBuying] = useState(false);

  // Reviews State
  const [reviews, setReviews] = useState<Review[]>([]);
  const [avgRating, setAvgRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);

  useEffect(() => {
    if (!listingId) return;
    let cancelled = false;
    setLoading(true);

    listingsApi
      .getById(listingId)
      .then((res) => {
        if (cancelled) return;
        setListing(res.data);
        setSelectedImage(res.data?.images?.[0] ?? "");

        if (res.data?.sellerStats) {
          setAvgRating(res.data.sellerStats.averageRating ?? 0);
          setTotalReviews(res.data.sellerStats.reviewCount ?? 0);
        }

        const sId =
          typeof res.data?.sellerId === "object" && res.data.sellerId
            ? res.data.sellerId._id
            : res.data?.sellerId;

        if (sId) {
          reviewsApi
            .getSellerReviews(String(sId), { limit: 6 })
            .then((revRes) => {
              if (!cancelled) {
                setReviews(revRes.data ?? []);
                if (!res.data?.sellerStats) {
                  setAvgRating(
                    revRes.meta?.averageRating ??
                      revRes.stats?.averageRating ??
                      0
                  );
                  setTotalReviews(
                    revRes.meta?.totalReviews ??
                      revRes.stats?.totalReviews ??
                      0
                  );
                }
              }
            })
            .catch(() => {});
        }
      })
      .catch((err) => {
        if (!cancelled) {
          toast.error(
            err instanceof Error ? err.message : "Failed to load listing"
          );
          setListing(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [listingId]);

  useEffect(() => {
    if (user?.address || user?.location) {
      setDeliveryAddress((prev) => prev || user.address || user.location || "");
    }
    if (user?.phone) {
      setPhone((prev) => prev || user.phone || "");
    }
    if (user?.wishlist && listingId) {
      const ids = user.wishlist.map((item) =>
        typeof item === "string" ? item : item._id
      );
      setWishlisted(ids.includes(listingId));
    }
  }, [user, listingId]);

  // Escape key closes checkout modal
  useEffect(() => {
    if (!checkoutOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !buying) setCheckoutOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [checkoutOpen, buying]);

  const handleToggleWishlist = async () => {
    if (!user) {
      toast.info("Please sign in to save items to your wishlist.");
      router.push(`/login?callbackUrl=/listings/${listingId}`);
      return;
    }

    try {
      setWishlistBusy(true);
      const res = await usersApi.toggleWishlist(listingId);
      setWishlisted(res.data.wishlisted);
      toast.success(
        res.data.wishlisted
          ? "Saved to wishlist! You'll get alerts if the price drops."
          : "Removed from wishlist."
      );
      void refreshUser();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update wishlist"
      );
    } finally {
      setWishlistBusy(false);
    }
  };

  const handleOpenCheckout = () => {
    if (!user) {
      toast.info("Please sign in to buy this item.");
      router.push(`/login?callbackUrl=/listings/${listingId}`);
      return;
    }
    setCheckoutOpen(true);
  };

  const handleMessageSeller = () => {
    const target = `/dashboard/messages?sellerId=${encodeURIComponent(
      sellerIdStr
    )}&listingId=${encodeURIComponent(listingId)}`;
    if (!user) {
      toast.info("Please sign in to message the seller.");
      router.push(`/login?callbackUrl=${encodeURIComponent(target)}`);
      return;
    }
    router.push(target);
  };

  const handleSSLCommerzCheckout = async (
    e: SyntheticEvent<HTMLFormElement>
  ) => {
    e.preventDefault();
    if (!user || !listing) return;

    if (deliveryAddress.trim().length < 5) {
      toast.error("Please enter a complete delivery address.");
      return;
    }

    if (phone.trim().length < 6) {
      toast.error("Please enter a valid contact phone number.");
      return;
    }

    try {
      setBuying(true);
      const orderRes = await ordersApi.create({
        listingId: listing._id,
        deliveryAddress: deliveryAddress.trim(),
        phone: phone.trim(),
        notes: notes.trim() || undefined,
      });

      const orderId = orderRes.data?._id;
      if (!orderId) {
        throw new Error("Order could not be created.");
      }

      const payRes = await paymentsApi.init(orderId);
      if (payRes.data?.gatewayUrl) {
        window.location.href = payRes.data.gatewayUrl;
      } else {
        throw new Error("SSLCommerz gateway URL was not returned.");
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to initiate SSLCommerz checkout"
      );
      setBuying(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#1b7a53]" />
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-white">
          Listing Not Found
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This listing may have been removed or the link is invalid.
        </p>
        <Link href="/listings" className="mt-6 inline-block">
          <Button className="bg-[#1b7a53] text-white hover:bg-[#145e40]">
            Back to Browse Listings
          </Button>
        </Link>
      </div>
    );
  }

  const sellerObj =
    typeof listing.sellerId === "object" && listing.sellerId
      ? listing.sellerId
      : null;
  const sellerIdStr = sellerObj ? sellerObj._id : String(listing.sellerId);
  const sellerDisplayName =
    sellerObj?.businessName || sellerObj?.name || "Verified Seller";
  const sellerAvatar = sellerObj?.profileImage || sellerObj?.image;
  const sellerIsVerified =
    Boolean(sellerObj?.isVerified) || sellerObj?.sellerStatus === "approved";

  const categoryObj =
    typeof listing.categoryId === "object" && listing.categoryId
      ? listing.categoryId
      : null;
  const categoryParam = categoryObj?.slug || categoryObj?._id || listing.categorySlug;

  const specEntries = listing.specifications
    ? Object.entries(listing.specifications).filter(
        ([, val]) => val !== undefined && val !== null && String(val).trim() !== ""
      )
    : [];

  const isOwnListing = user?._id === sellerIdStr || user?.id === sellerIdStr;
  const canBuy =
    !isOwnListing &&
    (listing.status === "approved" || listing.status === "active");

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/listings"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-[#1b7a53] dark:hover:text-emerald-400"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Listings
      </Link>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Images + Description + Specifications + Reviews */}
        <div className="space-y-6 lg:col-span-7">
          <div className="overflow-hidden rounded-2xl border border-[#1b7a53]/15 bg-[#fbfdfb] aspect-[4/3] dark:border-[#1b7a53]/25 dark:bg-[#111e18]">
            {selectedImage ? (
              <img
                src={selectedImage}
                alt={listing.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                No image available
              </div>
            )}
          </div>

          {listing.images && listing.images.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {listing.images.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setSelectedImage(img)}
                  className={cn(
                    "h-16 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition-all",
                    selectedImage === img
                      ? "border-[#1b7a53] shadow-sm"
                      : "border-transparent opacity-70 hover:opacity-100"
                  )}
                >
                  <img
                    src={img}
                    alt={`${listing.title} ${i + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          {/* Description */}
          <div className="rounded-2xl border border-[#1b7a53]/15 bg-[#fbfdfb] p-6 dark:border-[#1b7a53]/25 dark:bg-[#111e18]">
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">
              Item Description
            </h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
              {listing.description}
            </p>
          </div>

          {/* Specifications Table */}
          {specEntries.length > 0 && (
            <div className="rounded-2xl border border-[#1b7a53]/15 bg-[#fbfdfb] p-6 dark:border-[#1b7a53]/25 dark:bg-[#111e18]">
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">
                Specifications
              </h2>
              <div className="mt-4 overflow-hidden rounded-xl border border-[#1b7a53]/15 dark:border-[#1b7a53]/25">
                <table className="w-full text-sm">
                  <tbody className="divide-y divide-[#1b7a53]/10 dark:divide-[#1b7a53]/20">
                    {specEntries.map(([key, value]) => (
                      <tr
                        key={key}
                        className="odd:bg-[#f4f8f5]/70 dark:odd:bg-[#0b1410]/40"
                      >
                        <th className="w-2/5 px-4 py-2.5 text-left font-medium capitalize text-zinc-600 dark:text-zinc-400">
                          {key.replace(/([A-Z])/g, " $1").replace(/_/g, " ")}
                        </th>
                        <td className="px-4 py-2.5 font-medium text-zinc-900 dark:text-zinc-100">
                          {String(value)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Seller Reviews */}
          <div className="rounded-2xl border border-[#1b7a53]/15 bg-[#fbfdfb] p-6 dark:border-[#1b7a53]/25 dark:bg-[#111e18]">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">
                Seller Reviews
              </h2>
              <div className="flex items-center gap-1.5 text-sm">
                <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
                <span className="font-semibold text-zinc-900 dark:text-white">
                  {avgRating > 0 ? avgRating.toFixed(1) : "New"}
                </span>
                <span className="text-muted-foreground">
                  ({totalReviews} {totalReviews === 1 ? "review" : "reviews"})
                </span>
              </div>
            </div>

            {reviews.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">
                No verified buyer reviews for this seller yet.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-[#1b7a53]/10 dark:divide-[#1b7a53]/20">
                {reviews.map((rev) => {
                  const reviewerName =
                    typeof rev.reviewerId === "object" && rev.reviewerId
                      ? rev.reviewerId.name
                      : "Bodlo Buyer";
                  return (
                    <div key={rev._id} className="py-3.5 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                          {reviewerName}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
                          <Star className="h-3.5 w-3.5 fill-current" />
                          {rev.rating}/5
                        </span>
                      </div>
                      {rev.comment && (
                        <p className="mt-1 text-sm text-muted-foreground">
                          {rev.comment}
                        </p>
                      )}
                      <span className="mt-1 block text-[11px] text-muted-foreground">
                        {formatDate(rev.createdAt)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: Pricing, Checkout Trigger, Wishlist, Seller Card, Live Chat */}
        <div className="space-y-6 lg:col-span-5">
          <div className="space-y-5 rounded-2xl border border-[#1b7a53]/15 bg-[#fbfdfb] p-6 shadow-xs dark:border-[#1b7a53]/25 dark:bg-[#111e18]">
            {/* Badges */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {categoryObj && (
                <Link
                  href={`/listings?category=${encodeURIComponent(
                    categoryParam || categoryObj._id
                  )}`}
                  className="inline-flex items-center gap-1 rounded-full bg-[#e8f3ee] px-2.5 py-1 font-medium text-[#1b7a53] transition-colors hover:bg-[#1b7a53] hover:text-white dark:bg-[#1b7a53]/20 dark:text-emerald-300"
                >
                  <Tag className="h-3 w-3" />
                  {categoryObj.name}
                </Link>
              )}
              <span className="rounded-full border border-[#1b7a53]/20 px-2.5 py-1 font-medium capitalize text-zinc-700 dark:text-zinc-200">
                {listing.condition}
              </span>
              <span
                className={cn(
                  "rounded-full border px-2.5 py-1 font-medium uppercase",
                  getStatusBadgeColor(listing.status)
                )}
              >
                {listing.status}
              </span>
              {listing.isNegotiable && (
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-semibold text-emerald-700 dark:text-emerald-300">
                  Negotiable
                </span>
              )}
            </div>

            {/* Title & Price */}
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
                {listing.title}
              </h1>
              <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-3xl font-bold tracking-tight text-[#1b7a53] dark:text-emerald-400">
                  {formatBDT(listing.price)}
                </span>
                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#1b7a53] dark:text-emerald-400" />
                    {listing.location}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5" />
                    {listing.views} views
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatDate(listing.createdAt)}
                  </span>
                </div>
              </div>
            </div>

            {/* Primary Actions */}
            <div className="space-y-2.5 border-t border-[#1b7a53]/10 pt-4 dark:border-[#1b7a53]/20">
              {canBuy ? (
                <>
                  <Button
                    type="button"
                    size="lg"
                    onClick={handleOpenCheckout}
                    className="w-full bg-[#1b7a53] text-white hover:bg-[#145e40]"
                  >
                    <CreditCard className="mr-2 h-4 w-4" />
                    Buy Now with SSLCommerz — {formatBDT(listing.price)}
                  </Button>
                  <p className="text-center text-[11px] text-muted-foreground">
                    Server-verified BDT checkout via SSLCommerz (bKash, Nagad,
                    Rocket & Cards).
                  </p>
                </>
              ) : (
                <div className="rounded-xl border border-[#1b7a53]/15 bg-[#f4f8f5] p-3 text-center text-sm text-muted-foreground dark:border-[#1b7a53]/25 dark:bg-[#0b1410]">
                  {isOwnListing
                    ? "You are the seller of this listing."
                    : listing.status === "sold"
                      ? "This item has already been sold."
                      : "This listing is currently unavailable for checkout."}
                </div>
              )}

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={wishlistBusy}
                  onClick={() => void handleToggleWishlist()}
                  className="border-[#1b7a53]/25 hover:border-[#1b7a53] hover:text-[#1b7a53]"
                >
                  <Heart
                    className={cn(
                      "mr-1.5 h-4 w-4",
                      wishlisted && "fill-rose-500 text-rose-500"
                    )}
                  />
                  {wishlisted ? "Saved" : "Wishlist"}
                </Button>

                {!isOwnListing && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleMessageSeller}
                    className="border-[#1b7a53]/25 hover:border-[#1b7a53] hover:text-[#1b7a53]"
                  >
                    <MessageSquare className="mr-1.5 h-4 w-4" />
                    Message Seller
                  </Button>
                )}
              </div>
            </div>

            {/* Seller Summary Card */}
            <div className="flex items-center justify-between gap-3 border-t border-[#1b7a53]/10 pt-4 dark:border-[#1b7a53]/20">
              <div className="flex items-center gap-3 min-w-0">
                {sellerAvatar ? (
                  <img
                    src={sellerAvatar}
                    alt={sellerDisplayName}
                    className="h-11 w-11 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#e8f3ee] font-bold text-[#1b7a53] dark:bg-[#1b7a53]/25 dark:text-emerald-300">
                    {sellerDisplayName.charAt(0).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 truncate text-sm font-semibold text-zinc-900 dark:text-white">
                    <span className="truncate">{sellerDisplayName}</span>
                    {sellerIsVerified && (
                      <ShieldCheck className="h-4 w-4 shrink-0 text-[#1b7a53] dark:text-emerald-400" />
                    )}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span>{sellerObj?.location || listing.location}</span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1 font-medium text-amber-600 dark:text-amber-400">
                      <Star className="h-3 w-3 fill-current" />
                      {avgRating > 0 ? avgRating.toFixed(1) : "New"} (
                      {totalReviews})
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Inline Real-Time Pusher Chat Widget */}
          <BuyerSellerChat
            listingId={listing._id}
            sellerId={sellerIdStr}
            sellerName={sellerDisplayName}
          />
        </div>
      </div>

      {/* SSLCommerz Checkout Modal */}
      {checkoutOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="checkout-modal-title"
          onClick={() => {
            if (!buying) setCheckoutOpen(false);
          }}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-2xl border border-[#1b7a53]/25 bg-[#fbfdfb] shadow-2xl dark:border-[#1b7a53]/35 dark:bg-[#111e18]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-[#1b7a53]/15 bg-[#e8f3ee]/70 px-5 py-4 dark:border-[#1b7a53]/25 dark:bg-[#1b7a53]/15">
              <div>
                <h2
                  id="checkout-modal-title"
                  className="text-base font-bold text-zinc-900 dark:text-white"
                >
                  SSLCommerz Checkout
                </h2>
                <p className="text-xs text-muted-foreground">
                  bKash, Nagad, Rocket & Cards (Sandbox BDT)
                </p>
              </div>
              <button
                type="button"
                disabled={buying}
                onClick={() => setCheckoutOpen(false)}
                aria-label="Close checkout modal"
                className="rounded-lg p-1.5 text-zinc-600 transition-colors hover:bg-black/5 dark:text-zinc-300 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Item Summary */}
            <div className="flex items-center gap-3 border-b border-[#1b7a53]/10 px-5 py-3.5 dark:border-[#1b7a53]/20">
              {selectedImage ? (
                <img
                  src={selectedImage}
                  alt={listing.title}
                  className="h-14 w-14 shrink-0 rounded-xl object-cover"
                />
              ) : (
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#e8f3ee] font-bold text-[#1b7a53]">
                  B
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-zinc-900 dark:text-white">
                  {listing.title}
                </p>
                <p className="text-lg font-bold text-[#1b7a53] dark:text-emerald-400">
                  {formatBDT(listing.price)}
                </p>
              </div>
            </div>

            {/* Form */}
            <form
              onSubmit={(e) => void handleSSLCommerzCheckout(e)}
              className="space-y-4 p-5"
            >
              <div>
                <label
                  htmlFor="checkout-address"
                  className="mb-1 block text-xs font-semibold text-zinc-800 dark:text-zinc-200"
                >
                  Delivery Address *
                </label>
                <textarea
                  id="checkout-address"
                  required
                  rows={2}
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="House, Road, Area, City"
                  className="w-full rounded-xl border border-[#1b7a53]/20 bg-white p-2.5 text-sm text-zinc-900 focus:border-[#1b7a53] focus:outline-none focus:ring-2 focus:ring-[#1b7a53]/20 dark:border-[#1b7a53]/30 dark:bg-[#0b1410] dark:text-zinc-100"
                />
              </div>

              <div>
                <label
                  htmlFor="checkout-phone"
                  className="mb-1 block text-xs font-semibold text-zinc-800 dark:text-zinc-200"
                >
                  Phone Number *
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="h-10 w-full rounded-xl border border-[#1b7a53]/20 bg-white px-3 text-sm text-zinc-900 focus:border-[#1b7a53] focus:outline-none focus:ring-2 focus:ring-[#1b7a53]/20 dark:border-[#1b7a53]/30 dark:bg-[#0b1410] dark:text-zinc-100"
                />
              </div>

              <div>
                <label
                  htmlFor="checkout-notes"
                  className="mb-1 block text-xs font-semibold text-zinc-800 dark:text-zinc-200"
                >
                  Order Notes (Optional)
                </label>
                <input
                  id="checkout-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Preferred meetup time or delivery note"
                  className="h-10 w-full rounded-xl border border-[#1b7a53]/20 bg-white px-3 text-sm text-zinc-900 focus:border-[#1b7a53] focus:outline-none focus:ring-2 focus:ring-[#1b7a53]/20 dark:border-[#1b7a53]/30 dark:bg-[#0b1410] dark:text-zinc-100"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  disabled={buying}
                  onClick={() => setCheckoutOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={buying}
                  className="bg-[#1b7a53] text-white hover:bg-[#145e40]"
                >
                  {buying ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Connecting to SSLCommerz...
                    </>
                  ) : (
                    <>
                      <CreditCard className="mr-2 h-4 w-4" />
                      Proceed to Pay {formatBDT(listing.price)}
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ListingDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#1b7a53]" />
        </div>
      }
    >
      <ListingDetailsContent />
    </Suspense>
  );
}
