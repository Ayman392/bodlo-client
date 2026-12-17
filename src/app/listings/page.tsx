"use client";

import { ChevronLeft, ChevronRight, Filter, Loader2, Search, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState, type FormEvent } from "react";
import {
  ListingCard,
  ListingCardSkeleton,
} from "@/components/listings/ListingCard";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";
import type { CategoryItem, ListingItem } from "@/types/marketplace";

const CONDITIONS = ["new", "like-new", "used", "refurbished"] as const;

function BrowseListingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "");
  const [condition, setCondition] = useState(
    searchParams.get("condition") || ""
  );
  const [location, setLocation] = useState(searchParams.get("location") || "");
  const [minPrice, setMinPrice] = useState(searchParams.get("minPrice") || "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") || "");
  const [featured, setFeatured] = useState(
    searchParams.get("featured") === "true"
  );
  const [sort, setSort] = useState(searchParams.get("sort") || "newest");
  const [page, setPage] = useState(Number(searchParams.get("page")) || 1);

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [listings, setListings] = useState<ListingItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<CategoryItem[]>("/api/categories")
      .then((res) => setCategories(res.data ?? []))
      .catch(() => setCategories([]));
  }, []);

  const fetchListings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<ListingItem[]>("/api/listings", {
        query: {
          search: search || undefined,
          category: category || undefined,
          condition: condition || undefined,
          location: location || undefined,
          minPrice: minPrice || undefined,
          maxPrice: maxPrice || undefined,
          featured: featured ? "true" : undefined,
          sort,
          page,
          limit: 12,
        },
      });
      setListings(res.data ?? []);
      setTotal(res.total ?? res.meta?.total ?? 0);
      setTotalPages(Math.max(1, res.totalPages ?? res.meta?.totalPages ?? 1));
    } catch {
      setListings([]);
      setTotal(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  }, [
    search,
    category,
    condition,
    location,
    minPrice,
    maxPrice,
    featured,
    sort,
    page,
  ]);

  useEffect(() => {
    void fetchListings();
  }, [fetchListings]);

  const handleApplyFilters = (e: FormEvent) => {
    e.preventDefault();
    setPage(1);
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (category) params.set("category", category);
    if (condition) params.set("condition", condition);
    if (location.trim()) params.set("location", location.trim());
    if (minPrice) params.set("minPrice", minPrice);
    if (maxPrice) params.set("maxPrice", maxPrice);
    if (featured) params.set("featured", "true");
    if (sort !== "newest") params.set("sort", sort);
    router.replace(`/listings${params.toString() ? `?${params.toString()}` : ""}`);
  };

  const handleReset = () => {
    setSearch("");
    setCategory("");
    setCondition("");
    setLocation("");
    setMinPrice("");
    setMaxPrice("");
    setFeatured(false);
    setSort("newest");
    setPage(1);
    router.replace("/listings");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Browse Listings</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {total} verified pre-owned {total === 1 ? "item" : "items"} available
            on Bodlo
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="sort" className="text-xs font-medium text-muted-foreground">
            Sort by:
          </label>
          <select
            id="sort"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-lg border bg-background px-3 text-sm"
          >
            <option value="newest">Newest First</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="popular">Most Popular (Views)</option>
          </select>
        </div>
      </div>

      {/* Filters Form */}
      <form
        onSubmit={handleApplyFilters}
        className="mb-8 rounded-xl border bg-card p-4 sm:p-5 space-y-4"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title or description..."
              className="h-9 w-full rounded-lg border bg-background pl-9 pr-3 text-sm"
            />
          </div>

          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-lg border bg-background px-3 text-sm"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat._id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            value={condition}
            onChange={(e) => {
              setCondition(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-lg border bg-background px-3 text-sm capitalize"
          >
            <option value="">Any Condition</option>
            {CONDITIONS.map((cond) => (
              <option key={cond} value={cond}>
                {cond}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Location (e.g. Dhaka)"
            className="h-9 rounded-lg border bg-background px-3 text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="number"
              min={0}
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="Min $"
              className="h-9 w-28 rounded-lg border bg-background px-3 text-sm"
            />
            <input
              type="number"
              min={0}
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Max $"
              className="h-9 w-28 rounded-lg border bg-background px-3 text-sm"
            />
            <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => {
                  setFeatured(e.target.checked);
                  setPage(1);
                }}
                className="rounded border"
              />
              Featured only
            </label>
          </div>

          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={handleReset}>
              <X className="mr-1 h-3.5 w-3.5" />
              Reset
            </Button>
            <Button type="submit" size="sm">
              <Filter className="mr-1.5 h-3.5 w-3.5" />
              Apply Filters
            </Button>
          </div>
        </div>
      </form>

      {/* Listings Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <ListingCardSkeleton key={i} />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <div className="rounded-xl border border-dashed p-14 text-center">
          <p className="text-base font-medium">No matching listings found</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Try adjusting your search keywords, price range, or filters.
          </p>
          <Button variant="outline" size="sm" className="mt-4" onClick={handleReset}>
            Clear All Filters
          </Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map((item) => (
              <ListingCard key={item._id} listing={item} />
            ))}
          </div>

          {/* Pagination */}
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
                Page <strong>{page}</strong> of <strong>{totalPages}</strong>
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

export default function BrowseListingsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <BrowseListingsContent />
    </Suspense>
  );
}
