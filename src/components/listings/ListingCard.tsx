"use client";

import { Eye, Heart, MapPin, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type MouseEvent } from "react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { usersApi } from "@/lib/api";
import { formatBDT } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ListingItem } from "@/types/marketplace";

export function ListingCard({ listing }: { listing: ListingItem }) {
  const router = useRouter();
  const { user, refreshUser } = useAuth();

  const [wishlisted, setWishlisted] = useState(false);
  const [toggling, setToggling] = useState(false);

  useEffect(() => {
    if (!user?.wishlist) {
      setWishlisted(false);
      return;
    }
    const found = user.wishlist.some((entry) => {
      const id = typeof entry === "string" ? entry : entry._id;
      return id === listing._id;
    });
    setWishlisted(found);
  }, [user, listing._id]);

  const categoryName =
    typeof listing.categoryId === "object" && listing.categoryId
      ? listing.categoryId.name
      : listing.categorySlug
        ? listing.categorySlug.replace(/-/g, " ")
        : "";
  const coverImage = listing.images?.[0];

  const handleToggleWishlist = async (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      toast.info("Please sign in to save items to your wishlist.");
      router.push("/login?callbackUrl=/listings");
      return;
    }

    const nextState = !wishlisted;
    setWishlisted(nextState);
    setToggling(true);

    try {
      const res = await usersApi.toggleWishlist(listing._id);
      setWishlisted(res.data.wishlisted);
      toast.success(
        res.data.wishlisted
          ? "Saved to wishlist! You'll get price-drop alerts."
          : "Removed from wishlist."
      );
      void refreshUser();
    } catch (error) {
      setWishlisted(!nextState);
      toast.error(
        error instanceof Error ? error.message : "Failed to update wishlist"
      );
    } finally {
      setToggling(false);
    }
  };

  return (
    <Link
      href={`/listings/${listing._id}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#1b7a53]/15 bg-[#fbfdfb] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#1b7a53]/35 hover:shadow-lg dark:border-[#1b7a53]/25 dark:bg-[#111e18] dark:hover:border-[#1b7a53]/45"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-zinc-100 dark:bg-zinc-900">
        {coverImage ? (
          <img
            src={coverImage}
            alt={listing.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
            No image
          </div>
        )}

        {/* Top-left badges */}
        <div className="absolute left-2.5 top-2.5 flex flex-wrap items-center gap-1.5">
          {listing.isFeatured && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#1b7a53] px-2.5 py-0.5 text-[11px] font-medium text-white shadow-sm">
              <Sparkles className="h-3 w-3" />
              Featured
            </span>
          )}
          <span className="rounded-full bg-[#fbfdfb]/95 px-2.5 py-0.5 text-[11px] font-medium capitalize text-zinc-800 shadow-sm backdrop-blur dark:bg-[#111e18]/90 dark:text-zinc-100">
            {listing.condition}
          </span>
        </div>

        {/* Top-right wishlist button */}
        <button
          type="button"
          disabled={toggling}
          onClick={(e) => void handleToggleWishlist(e)}
          aria-label={wishlisted ? "Remove from wishlist" : "Save to wishlist"}
          className={cn(
            "absolute right-2.5 top-2.5 grid h-8 w-8 place-items-center rounded-full border border-white/40 bg-[#fbfdfb]/90 text-zinc-600 shadow-sm backdrop-blur transition-all hover:scale-105 hover:bg-white hover:text-rose-500 disabled:opacity-60 dark:border-zinc-700/60 dark:bg-[#111e18]/90 dark:text-zinc-300 dark:hover:text-rose-400",
            wishlisted && "text-rose-500 dark:text-rose-400"
          )}
        >
          <Heart className={cn("h-4 w-4", wishlisted && "fill-rose-500")} />
        </button>

        {/* Bottom-left negotiable pill */}
        {listing.isNegotiable && (
          <span className="absolute bottom-2.5 left-2.5 rounded-full border border-emerald-500/30 bg-emerald-500/90 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white shadow-sm backdrop-blur">
            Negotiable
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        {categoryName && (
          <span className="text-[11px] font-semibold uppercase tracking-wide text-[#1b7a53] dark:text-emerald-400">
            {categoryName}
          </span>
        )}
        <h3 className="mt-1 line-clamp-1 text-base font-semibold text-zinc-900 transition-colors group-hover:text-[#1b7a53] dark:text-white dark:group-hover:text-emerald-400">
          {listing.title}
        </h3>
        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
          {listing.description}
        </p>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#1b7a53]/10 pt-3.5 mt-4 dark:border-[#1b7a53]/20">
          <span className="text-lg font-bold tracking-tight text-zinc-900 dark:text-white">
            {formatBDT(listing.price)}
          </span>
          <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#1b7a53] dark:text-emerald-400" />
              <span className="max-w-24 truncate">{listing.location}</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <Eye className="h-3.5 w-3.5 shrink-0" />
              {listing.views}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

export function ListingCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#1b7a53]/15 bg-[#fbfdfb] dark:border-[#1b7a53]/25 dark:bg-[#111e18]">
      <div className="aspect-[4/3] w-full animate-pulse bg-zinc-200/70 dark:bg-zinc-800/70" />
      <div className="space-y-2.5 p-4">
        <div className="h-3 w-20 animate-pulse rounded bg-zinc-200/70 dark:bg-zinc-800/70" />
        <div className="h-5 w-3/4 animate-pulse rounded bg-zinc-200/70 dark:bg-zinc-800/70" />
        <div className="h-3 w-full animate-pulse rounded bg-zinc-200/70 dark:bg-zinc-800/70" />
        <div className="flex items-center justify-between border-t border-[#1b7a53]/10 pt-3.5 dark:border-[#1b7a53]/20">
          <div className="h-6 w-24 animate-pulse rounded bg-zinc-200/70 dark:bg-zinc-800/70" />
          <div className="h-4 w-24 animate-pulse rounded bg-zinc-200/70 dark:bg-zinc-800/70" />
        </div>
      </div>
    </div>
  );
}

export default ListingCard;
