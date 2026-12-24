"use client";

import Link from "next/link";
import {
  ArrowRight,
  Heart,
  Package,
  RefreshCw,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/AuthProvider";
import { Button } from "@/components/ui/button";
import { apiFetch, listingsApi } from "@/lib/api";
import { formatBDT } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ListingItem } from "@/types/marketplace";

export type ProductItem = {
  id?: string;
  image?: string;
  imgAlt: string;
  name: string;
  description?: string;
  price: number;
  salePrice?: number;
  badges: string[];
  location?: string;
  href?: string;
  isLive?: boolean;
};

function mapListingToProduct(item: ListingItem): ProductItem {
  const categoryName =
    typeof item.categoryId === "object" && item.categoryId
      ? item.categoryId.name
      : "";
  const badges = [
    categoryName,
    item.condition
      .split("-")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join("-"),
  ].filter(Boolean);

  return {
    id: item._id,
    image: item.images?.[0] || undefined,
    imgAlt: item.title,
    name: item.title,
    description:
      item.description?.trim() || "Verified pre-owned item available on Bodlo.",
    price: item.price,
    badges: badges.length > 0 ? badges : ["Pre-Owned"],
    location: item.location,
    href: `/listings/${item._id}`,
    isLive: true,
  };
}

function ProductImage({ src, alt }: { src?: string; alt: string }) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onError={() => setFailed(true)}
        className="mx-auto size-48 object-contain transition-transform duration-300 group-hover:scale-105"
      />
    );
  }

  return (
    <div className="mx-auto flex size-48 items-center justify-center rounded-xl bg-zinc-100/80 text-zinc-400 dark:bg-zinc-900/70 dark:text-zinc-500">
      <Package className="size-10 opacity-70" />
    </div>
  );
}

type BodloFeaturedListingsProps = {
  products?: ProductItem[];
};

export function BodloFeaturedListings({
  products,
}: BodloFeaturedListingsProps) {
  const { user, refreshUser } = useAuth();
  const [items, setItems] = useState<ProductItem[]>(products ?? []);
  const [loading, setLoading] = useState(!products);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [liked, setLiked] = useState<Record<string, boolean>>({});
  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => {
    if (products) {
      setItems(products);
      setError(null);
      setLoading(false);
      return;
    }

    let cancelled = false;

    listingsApi
      .getFeatured()
      .then((res) => {
        if (cancelled) return;
        setError(null);
        setItems(
          res.data && res.data.length > 0
            ? res.data.slice(0, 6).map(mapListingToProduct)
            : []
        );
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setItems([]);
        setError(
          err instanceof Error
            ? err.message
            : "Could not load featured listings right now."
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [products, retryKey]);

  useEffect(() => {
    if (!user?.wishlist) {
      setLiked({});
      return;
    }
    const map: Record<string, boolean> = {};
    for (const entry of user.wishlist) {
      const id = typeof entry === "string" ? entry : entry._id;
      if (id) map[id] = true;
    }
    setLiked(map);
  }, [user]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setRetryKey((k) => k + 1);
  };

  const handleToggleWishlist = async (product: ProductItem, key: string) => {
    if (product.isLive && product.id) {
      if (!user) {
        toast.info("Sign in to save items to your wishlist.");
        return;
      }

      try {
        setTogglingId(key);
        const res = await apiFetch<{ wishlisted: boolean }>(
          `/api/users/wishlist/${product.id}`,
          { method: "POST", auth: true }
        );
        setLiked((prev) => ({ ...prev, [key]: res.data.wishlisted }));
        toast.success(
          res.data.wishlisted
            ? "Saved to wishlist! You'll get price-drop alerts."
            : "Removed from wishlist."
        );
        void refreshUser();
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : "Failed to update wishlist"
        );
      } finally {
        setTogglingId(null);
      }
      return;
    }

    setLiked((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  return (
    <section className="w-full bg-transparent py-14 font-sans transition-colors duration-300 dark:bg-transparent sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl space-y-12 px-4 sm:space-y-14 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1b7a53] dark:text-emerald-400">
              Featured Listings
            </p>
            <h2 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white sm:text-3xl lg:text-4xl">
              Fresh finds from Bodlo
            </h2>
          </div>

          <Link
            href="/listings"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-700 transition-colors hover:text-[#1b7a53] dark:text-zinc-300 dark:hover:text-emerald-400"
          >
            View all listings
            <ArrowRight className="size-4" />
          </Link>
        </div>

        {/* Loading / Error / Empty / Grid */}
        {loading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="flex h-full flex-col rounded-2xl border border-[#1b7a53]/15 bg-[#fbfdfb] p-5 dark:border-[#1b7a53]/25 dark:bg-[#111e18]"
              >
                <div className="mx-auto my-4 size-48 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-900" />
                <div className="space-y-3 pt-2">
                  <div className="mx-auto h-5 w-3/4 animate-pulse rounded bg-zinc-100 dark:bg-zinc-900" />
                  <div className="mx-auto flex justify-center gap-2">
                    <div className="h-5 w-16 animate-pulse rounded-md bg-zinc-100 dark:bg-zinc-900" />
                    <div className="h-5 w-16 animate-pulse rounded-md bg-zinc-100 dark:bg-zinc-900" />
                  </div>
                  <div className="space-y-1.5 pt-1">
                    <div className="mx-auto h-3 w-full animate-pulse rounded bg-zinc-100 dark:bg-zinc-900" />
                    <div className="mx-auto h-3 w-5/6 animate-pulse rounded bg-zinc-100 dark:bg-zinc-900" />
                  </div>
                  <div className="h-px w-full bg-zinc-200 dark:bg-zinc-800" />
                  <div className="flex items-center justify-between pt-1">
                    <div className="h-7 w-24 animate-pulse rounded bg-zinc-100 dark:bg-zinc-900" />
                    <div className="flex gap-1.5">
                      <div className="size-9 animate-pulse rounded-lg bg-zinc-100 dark:bg-zinc-900" />
                      <div className="h-9 w-24 animate-pulse rounded-lg bg-zinc-100 dark:bg-zinc-900" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-dashed border-[#1b7a53]/25 bg-[#fbfdfb] px-6 py-14 text-center dark:border-[#1b7a53]/30 dark:bg-[#111e18]">
            <Package className="mx-auto size-8 text-zinc-400 dark:text-zinc-500" />
            <h3 className="mt-3 text-base font-semibold text-zinc-900 dark:text-white">
              Unable to load featured listings
            </h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-zinc-600 dark:text-zinc-400">
              {error}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <Button
                type="button"
                size="sm"
                onClick={handleRetry}
                className="bg-[#1b7a53] text-white hover:bg-[#145e40]"
              >
                <RefreshCw className="mr-1.5 size-3.5" />
                Try Again
              </Button>
              <Link href="/listings">
                <Button type="button" variant="outline" size="sm">
                  Browse All Listings
                </Button>
              </Link>
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#1b7a53]/25 bg-[#fbfdfb] px-6 py-14 text-center dark:border-[#1b7a53]/30 dark:bg-[#111e18]">
            <Package className="mx-auto size-8 text-zinc-400 dark:text-zinc-500" />
            <h3 className="mt-3 text-base font-semibold text-zinc-900 dark:text-white">
              No featured listings yet
            </h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-zinc-600 dark:text-zinc-400">
              Check back soon or browse the latest approved items from verified
              sellers across Bodlo.
            </p>
            <Link href="/listings" className="mt-5 inline-block">
              <Button
                type="button"
                size="sm"
                className="bg-[#1b7a53] text-white hover:bg-[#145e40]"
              >
                Explore Listings
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {items.map((product, index) => {
              const cardKey = product.id ?? String(index);
              const isLiked = Boolean(liked[cardKey]);
              const targetHref =
                product.href ??
                (product.isLive && product.id
                  ? `/listings/${product.id}`
                  : "/listings");

              return (
                <div
                  key={cardKey}
                  className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-[#1b7a53]/15 bg-[#fbfdfb] p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#1b7a53]/35 hover:shadow-lg dark:border-[#1b7a53]/25 dark:bg-[#111e18] dark:hover:border-[#1b7a53]/45"
                >
                  {/* Sale Badge */}
                  {product.salePrice && (
                    <span className="absolute left-5 top-5 z-10 inline-flex h-6 items-center rounded-md bg-rose-500/10 px-2.5 text-[11px] font-semibold uppercase tracking-wide text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
                      Sale
                    </span>
                  )}

                  {/* Product Image */}
                  <Link
                    href={targetHref}
                    className="flex items-center justify-center py-4"
                  >
                    <ProductImage
                      key={product.image ?? "empty"}
                      src={product.image}
                      alt={product.imgAlt}
                    />
                  </Link>

                  {/* Product Details */}
                  <div className="flex flex-1 flex-col justify-between space-y-5 pt-2">
                    <div className="flex flex-col gap-2.5 text-center">
                      <Link href={targetHref}>
                        <h3 className="text-lg font-semibold text-zinc-900 transition-colors group-hover:text-[#1b7a53] dark:text-white dark:group-hover:text-emerald-400">
                          {product.name}
                        </h3>
                      </Link>

                      <div className="flex flex-wrap items-center justify-center gap-2">
                        {product.badges.map((badge, idx) => (
                          <span
                            key={idx}
                            className="inline-flex h-5 items-center rounded-md bg-emerald-600/10 px-2 text-xs font-medium text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-400"
                          >
                            {badge}
                          </span>
                        ))}
                        {product.isLive && product.location && (
                          <span className="inline-flex h-5 items-center rounded-md bg-zinc-200/70 px-2 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                            {product.location}
                          </span>
                        )}
                      </div>

                      <p className="line-clamp-2 min-h-[2.5rem] text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                        {product.description?.trim() ||
                          "Verified pre-owned item available on Bodlo."}
                      </p>
                    </div>

                    {/* Divider */}
                    <div className="h-px w-full bg-zinc-200 dark:bg-zinc-800" />

                    {/* Price + Actions */}
                    <div className="flex items-center justify-between gap-2">
                      {!product.salePrice ? (
                        <span className="text-2xl font-semibold tracking-tight tabular-nums text-zinc-900 dark:text-white">
                          {formatBDT(product.price)}
                        </span>
                      ) : (
                        <div className="flex items-baseline gap-2.5">
                          <span className="text-2xl font-semibold tracking-tight tabular-nums text-zinc-900 dark:text-white">
                            {formatBDT(product.salePrice)}
                          </span>
                          <span className="text-sm font-medium text-zinc-400 line-through">
                            {formatBDT(product.price)}
                          </span>
                        </div>
                      )}

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          disabled={togglingId === cardKey}
                          onClick={() =>
                            void handleToggleWishlist(product, cardKey)
                          }
                          aria-label={
                            isLiked
                              ? "Remove from wishlist"
                              : "Save to wishlist"
                          }
                          className="grid size-9 place-items-center rounded-lg border border-transparent text-zinc-500 transition-colors hover:border-zinc-200 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-800 dark:hover:bg-zinc-900 dark:hover:text-white"
                        >
                          <Heart
                            className={cn("size-4", {
                              "fill-rose-500 stroke-rose-500": isLiked,
                            })}
                          />
                        </button>

                        <Link
                          href={targetHref}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1b7a53] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#145e40]"
                        >
                          View Details
                          <ArrowRight className="size-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export default BodloFeaturedListings;
