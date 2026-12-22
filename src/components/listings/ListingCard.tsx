"use client";

import { Eye, MapPin, Sparkles } from "lucide-react";
import Link from "next/link";
import { formatTaka } from "@/lib/utils";
import type { ListingItem } from "@/types/marketplace";

export function ListingCard({ listing }: { listing: ListingItem }) {
  const categoryName =
    typeof listing.categoryId === "object" && listing.categoryId
      ? listing.categoryId.name
      : "";
  const coverImage = listing.images?.[0];

  return (
    <Link
      href={`/listings/${listing._id}`}
      className="group flex flex-col overflow-hidden rounded-xl border bg-card transition-all hover:shadow-md"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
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
        {listing.isFeatured && (
          <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-foreground px-2.5 py-0.5 text-[11px] font-medium text-background">
            <Sparkles className="h-3 w-3" />
            Featured
          </span>
        )}
        <span className="absolute right-2.5 top-2.5 rounded-full bg-background/90 px-2.5 py-0.5 text-[11px] font-medium capitalize backdrop-blur">
          {listing.condition}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        {categoryName && (
          <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            {categoryName}
          </span>
        )}
        <h3 className="mt-1 line-clamp-1 font-semibold group-hover:underline">
          {listing.title}
        </h3>
        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
          {listing.description}
        </p>

        <div className="mt-auto flex items-center justify-between pt-4">
          <span className="text-lg font-bold">{formatTaka(listing.price)}</span>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              <span className="max-w-24 truncate">{listing.location}</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <Eye className="h-3.5 w-3.5" />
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
    <div className="overflow-hidden rounded-xl border bg-card">
      <div className="aspect-[4/3] w-full animate-pulse bg-muted" />
      <div className="space-y-2.5 p-4">
        <div className="h-3 w-20 animate-pulse rounded bg-muted" />
        <div className="h-5 w-3/4 animate-pulse rounded bg-muted" />
        <div className="h-3 w-full animate-pulse rounded bg-muted" />
        <div className="flex items-center justify-between pt-3">
          <div className="h-6 w-20 animate-pulse rounded bg-muted" />
          <div className="h-4 w-24 animate-pulse rounded bg-muted" />
        </div>
      </div>
    </div>
  );
}
