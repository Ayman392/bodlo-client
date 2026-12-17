"use client";

import { ArrowLeft, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  ListingCard,
  ListingCardSkeleton,
} from "@/components/listings/ListingCard";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";
import type { CategoryItem, ListingItem } from "@/types/marketplace";

function CategoryDetailContent() {
  const params = useParams<{ id: string }>();
  const categoryId = params?.id;

  const [category, setCategory] = useState<CategoryItem | null>(null);
  const [listings, setListings] = useState<ListingItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!categoryId) return;
    let cancelled = false;
    setLoading(true);

    Promise.all([
      apiFetch<CategoryItem>(`/api/categories/${categoryId}`).catch(() => null),
      apiFetch<ListingItem[]>("/api/listings", {
        query: { category: categoryId, page, limit: 12 },
      }),
    ])
      .then(([catRes, listRes]) => {
        if (cancelled) return;
        setCategory(catRes?.data ?? null);
        setListings(listRes.data ?? []);
        setTotal(listRes.total ?? listRes.meta?.total ?? 0);
        setTotalPages(
          Math.max(1, listRes.totalPages ?? listRes.meta?.totalPages ?? 1)
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [categoryId, page]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/categories"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        All Categories
      </Link>

      <div className="mb-8 flex items-center gap-4">
        {category?.image && (
          <img
            src={category.image}
            alt={category.name}
            className="h-14 w-14 rounded-xl object-cover border"
          />
        )}
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {category?.name || "Category Listings"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {category?.description ||
              `${total} verified pre-owned listing(s) in this category.`}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <ListingCardSkeleton key={i} />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <div className="rounded-xl border border-dashed p-12 text-center text-sm text-muted-foreground">
          No active listings found in this category yet.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map((item) => (
              <ListingCard key={item._id} listing={item} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-3">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="mr-1 h-4 w-4" />
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function CategoryDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <CategoryDetailContent />
    </Suspense>
  );
}
