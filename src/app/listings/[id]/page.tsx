"use client";

import {
  ArrowLeft,
  CreditCard,
  Eye,
  Heart,
  Loader2,
  MapPin,
  ShieldCheck,
  Star,
  Tag,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { BuyerSellerChat } from "@/components/chat/BuyerSellerChat";
import { useAuth } from "@/components/providers/AuthProvider";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";
import { formatTaka } from "@/lib/utils";
import type { ListingItem, OrderItem, ReviewItem } from "@/types/marketplace";

function ListingDetailsContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user, refreshUser } = useAuth();
  const listingId = params?.id;

  const [listing, setListing] = useState<ListingItem | null>(null);
  const [selectedImage, setSelectedImage] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [wishlisted, setWishlisted] = useState(false);
  const [wishlistBusy, setWishlistBusy] = useState(false);
  const [shippingAddress, setShippingAddress] = useState("");
  const [buying, setBuying] = useState(false);

  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [avgRating, setAvgRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);

  useEffect(() => {
    if (!listingId) return;
    let cancelled = false;
    setLoading(true);

    apiFetch<ListingItem>(`/api/listings/${listingId}`)
      .then((res) => {
        if (cancelled) return;
        setListing(res.data);
        setSelectedImage(res.data?.images?.[0] ?? "");

        const sId =
          typeof res.data?.sellerId === "object" && res.data.sellerId
            ? res.data.sellerId._id
            : res.data?.sellerId;

        if (sId) {
          apiFetch<ReviewItem[]>(`/api/reviews/seller/${sId}`, {
            query: { limit: 6 },
          })
            .then((revRes) => {
              if (!cancelled) {
                setReviews(revRes.data ?? []);
                setAvgRating(revRes.meta?.averageRating ?? 0);
                setTotalReviews(revRes.meta?.totalReviews ?? 0);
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
    if (user?.address && !shippingAddress) {
      setShippingAddress(user.address);
    }
    if (user?.wishlist && listingId) {
      const ids = user.wishlist.map((item) =>
        typeof item === "string" ? item : item._id
      );
      setWishlisted(ids.includes(listingId));
    }
  }, [user, listingId, shippingAddress]);

  const handleToggleWishlist = async () => {
    if (!user) {
      toast.info("Please sign in to save items to your wishlist.");
      router.push(`/login?next=/listings/${listingId}`);
      return;
    }

    try {
      setWishlistBusy(true);
      const res = await apiFetch<{ wishlisted: boolean }>(
        `/api/users/wishlist/${listingId}`,
        { method: "POST", auth: true }
      );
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

  const handleBuyNow = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.info("Please sign in to buy this item.");
      router.push(`/login?next=/listings/${listingId}`);
      return;
    }

    if (shippingAddress.trim().length < 5) {
      toast.error("Please enter a complete shipping address.");
      return;
    }

    try {
      setBuying(true);
      const orderRes = await apiFetch<OrderItem>("/api/orders", {
        method: "POST",
        auth: true,
        body: {
          listingId,
          shippingAddress: shippingAddress.trim(),
        },
      });

      const checkoutRes = await apiFetch<{ url: string; sessionId: string }>(
        "/api/payments/create-checkout-session",
        {
          method: "POST",
          auth: true,
          body: { orderId: orderRes.data._id },
        }
      );

      if (checkoutRes.data?.url) {
        window.location.href = checkoutRes.data.url;
      } else {
        toast.error("Stripe checkout URL was not returned.");
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to initiate checkout"
      );
    } finally {
      setBuying(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">Listing Not Found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This listing may have been removed or the link is invalid.
        </p>
        <Link href="/listings" className="mt-6 inline-block">
          <Button>Back to Browse Listings</Button>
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
  const categoryObj =
    typeof listing.categoryId === "object" && listing.categoryId
      ? listing.categoryId
      : null;

  const isOwnListing = user?._id === sellerIdStr;
  const canBuy =
    !isOwnListing &&
    (listing.status === "approved" || listing.status === "active");

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/listings"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Listings
      </Link>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Images + Description + Reviews */}
        <div className="space-y-6 lg:col-span-7">
          <div className="overflow-hidden rounded-2xl border bg-muted aspect-[4/3]">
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
            <div className="flex gap-2 overflow-x-auto pb-1">
              {listing.images.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setSelectedImage(img)}
                  className={`h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 ${
                    selectedImage === img
                      ? "border-foreground"
                      : "border-transparent opacity-70 hover:opacity-100"
                  }`}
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

          <div className="rounded-xl border bg-card p-6">
            <h2 className="text-lg font-semibold">Item Description</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
              {listing.description}
            </p>
          </div>

          {/* Seller Reviews */}
          <div className="rounded-xl border bg-card p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Seller Reviews</h2>
              <div className="flex items-center gap-1.5 text-sm">
                <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
                <span className="font-semibold">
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
              <div className="mt-4 divide-y">
                {reviews.map((rev) => {
                  const reviewerName =
                    typeof rev.reviewerId === "object" && rev.reviewerId
                      ? rev.reviewerId.name
                      : "Bodlo Buyer";
                  return (
                    <div key={rev._id} className="py-3.5 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">
                          {reviewerName}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600">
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
                        {new Date(rev.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: Pricing, Buy Now, Wishlist, Seller Card, Live Chat */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border bg-card p-6 space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {categoryObj && (
                <Link
                  href={`/categories/${categoryObj._id}`}
                  className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 font-medium hover:underline"
                >
                  <Tag className="h-3 w-3" />
                  {categoryObj.name}
                </Link>
              )}
              <span className="rounded-full border px-2.5 py-1 font-medium capitalize">
                {listing.condition}
              </span>
              <span className="rounded-full border px-2.5 py-1 font-medium uppercase">
                {listing.status}
              </span>
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                {listing.title}
              </h1>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-3xl font-bold">
                  {formatTaka(listing.price)}
                </span>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {listing.location}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5" />
                    {listing.views} views
                  </span>
                </div>
              </div>
            </div>

            {/* Wishlist Toggle */}
            <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={wishlistBusy}
              onClick={handleToggleWishlist}
            >
              <Heart
                className={`mr-2 h-4 w-4 ${wishlisted ? "fill-destructive text-destructive" : ""}`}
              />
              {wishlisted ? "Saved in Wishlist" : "Add to Wishlist (Price Alerts)"}
            </Button>

            {/* Buy Now -> Stripe Checkout */}
            {canBuy ? (
              <form onSubmit={handleBuyNow} className="space-y-3 border-t pt-4">
                <label
                  htmlFor="shippingAddress"
                  className="block text-sm font-medium"
                >
                  Shipping Address
                </label>
                <textarea
                  id="shippingAddress"
                  rows={2}
                  required
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="House, Street, Area, City, Postal Code"
                  className="w-full rounded-lg border bg-background p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <Button type="submit" className="w-full" size="lg" disabled={buying}>
                  {buying ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Redirecting to Stripe...
                    </>
                  ) : (
                    <>
                      <CreditCard className="mr-2 h-4 w-4" />
                      Buy Now — {formatTaka(listing.price)}
                    </>
                  )}
                </Button>
                <p className="text-center text-[11px] text-muted-foreground">
                  Protected by server-verified Stripe Checkout on Bodlo.
                </p>
              </form>
            ) : (
              <div className="rounded-lg border bg-muted/40 p-3 text-center text-sm text-muted-foreground">
                {isOwnListing
                  ? "You are the seller of this listing."
                  : listing.status === "sold"
                    ? "This item has already been sold."
                    : "This listing is currently unavailable for checkout."}
              </div>
            )}

            {/* Seller Summary */}
            <div className="flex items-center gap-3 border-t pt-4">
              {sellerObj?.profileImage ? (
                <img
                  src={sellerObj.profileImage}
                  alt={sellerDisplayName}
                  className="h-11 w-11 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-muted font-bold">
                  {sellerDisplayName.charAt(0).toUpperCase()}
                </span>
              )}
              <div>
                <p className="flex items-center gap-1.5 text-sm font-semibold">
                  {sellerDisplayName}
                  {sellerObj?.sellerStatus === "approved" && (
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  )}
                </p>
                <p className="text-xs text-muted-foreground">
                  {sellerObj?.name || "Bodlo Community Seller"}
                </p>
              </div>
            </div>
          </div>

          {/* Real-Time Pusher Chat Widget */}
          <BuyerSellerChat
            listingId={listing._id}
            sellerId={sellerIdStr}
            sellerName={sellerDisplayName}
          />
        </div>
      </div>
    </div>
  );
}

export default function ListingDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <ListingDetailsContent />
    </Suspense>
  );
}
