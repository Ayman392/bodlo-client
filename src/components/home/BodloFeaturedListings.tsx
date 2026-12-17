"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ListingCard,
  ListingCardSkeleton,
} from "@/components/listings/ListingCard";
import { apiFetch } from "@/lib/api";
import type { ListingItem } from "@/types/marketplace";

export function BodloFeaturedListings() {
  const [featuredListings, setFeaturedListings] = useState<ListingItem[]>([]);
  const [loadingListings, setLoadingListings] = useState(true);

  useEffect(() => {
    let cancelled = false;

    apiFetch<ListingItem[]>("/api/listings", {
      query: { featured: true, limit: 6 },
    })
      .then(async (res) => {
        if (cancelled) return;
        if (res.data && res.data.length > 0) {
          setFeaturedListings(res.data);
        } else {
          const fallback = await apiFetch<ListingItem[]>("/api/listings", {
            query: { sort: "newest", limit: 6 },
          });
          if (!cancelled) setFeaturedListings(fallback.data ?? []);
        }
      })
      .catch(() => {
        if (!cancelled) setFeaturedListings([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingListings(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            Featured Listings
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Hand-picked and popular pre-owned finds available right now.
          </p>
        </div>
        <Link
          href="/listings"
          className="inline-flex items-center gap-1 text-sm font-medium hover:underline"
        >
          View all
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {loadingListings ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <ListingCardSkeleton key={idx} />
          ))}
        </div>
      ) : featuredListings.length === 0 ? (
        <div className="rounded-xl border border-dashed p-12 text-center text-sm text-muted-foreground">
          No approved listings are live yet. Check back soon or apply to publish
          the first item on Bodlo!
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featuredListings.map((item) => (
            <ListingCard key={item._id} listing={item} />
          ))}
        </div>
      )}
    </section>
  );
}

export default BodloFeaturedListings;
