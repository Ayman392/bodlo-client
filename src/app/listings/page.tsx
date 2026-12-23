"use client";

import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ListingCard,
  ListingCardSkeleton,
} from "@/components/listings/ListingCard";
import { Button } from "@/components/ui/button";
import { categoriesApi, listingsApi } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { Category, Listing } from "@/types/marketplace";

const CONDITION_OPTIONS = [
  { label: "All", value: "" },
  { label: "New", value: "new" },
  { label: "Like New", value: "like-new" },
  { label: "Used", value: "used" },
  { label: "Refurbished", value: "refurbished" },
  { label: "Good", value: "good" },
  { label: "Fair", value: "fair" },
] as const;

const LOCATION_SUGGESTIONS = [
  "Mirpur, Dhaka",
  "Dhanmondi, Dhaka",
  "Uttara, Dhaka",
  "Banani, Dhaka",
  "Gulshan, Dhaka",
  "Mohammadpur, Dhaka",
  "Chattogram",
  "Sylhet",
  "Rajshahi",
] as const;

function buildPaginationItems(
  currentPage: number,
  totalPages: number
): Array<number | "..."> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const items: Array<number | "..."> = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 2) items.push("...");
  for (let p = start; p <= end; p++) items.push(p);
  if (end < totalPages - 1) items.push("...");
  items.push(totalPages);
  return items;
}

function buildFilterQuery(filters: {
  search: string;
  category: string;
  condition: string;
  location: string;
  minPrice: string;
  maxPrice: string;
  featured: boolean;
  sort: string;
  page: number;
}): string {
  const params = new URLSearchParams();
  if (filters.search) params.set("search", filters.search);
  if (filters.category) params.set("category", filters.category);
  if (filters.condition) params.set("condition", filters.condition);
  if (filters.location.trim()) params.set("location", filters.location.trim());
  if (filters.minPrice) params.set("minPrice", filters.minPrice);
  if (filters.maxPrice) params.set("maxPrice", filters.maxPrice);
  if (filters.featured) params.set("featured", "true");
  if (filters.sort && filters.sort !== "newest") params.set("sort", filters.sort);
  if (filters.page > 1) params.set("page", String(filters.page));
  return params.toString();
}

function BrowseListingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const searchParamsStr = searchParams.toString();

  const [searchInput, setSearchInput] = useState(
    () => searchParams.get("search") || ""
  );
  const [search, setSearch] = useState(() => searchParams.get("search") || "");
  const [category, setCategory] = useState(
    () => searchParams.get("category") || ""
  );
  const [condition, setCondition] = useState(
    () => searchParams.get("condition") || ""
  );
  const [location, setLocation] = useState(
    () => searchParams.get("location") || ""
  );
  const [minPrice, setMinPrice] = useState(
    () => searchParams.get("minPrice") || ""
  );
  const [maxPrice, setMaxPrice] = useState(
    () => searchParams.get("maxPrice") || ""
  );
  const [featured, setFeatured] = useState(
    () => searchParams.get("featured") === "true"
  );
  const [sort, setSort] = useState(
    () => searchParams.get("sort") || "newest"
  );
  const [page, setPage] = useState(() => {
    const raw = Number(searchParams.get("page"));
    return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 1;
  });

  const [categories, setCategories] = useState<Category[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const filterQuery = useMemo(
    () =>
      buildFilterQuery({
        search,
        category,
        condition,
        location,
        minPrice,
        maxPrice,
        featured,
        sort,
        page,
      }),
    [search, category, condition, location, minPrice, maxPrice, featured, sort, page]
  );

  const lastUrlRef = useRef<string>(searchParamsStr);
  const prevFilterQueryRef = useRef<string>(filterQuery);
  const requestIdRef = useRef(0);

  // Sync external URL changes (e.g., navbar category/search clicks) into state
  useEffect(() => {
    if (searchParamsStr === lastUrlRef.current) return;
    lastUrlRef.current = searchParamsStr;

    const urlSearch = searchParams.get("search") || "";
    const urlCategory = searchParams.get("category") || "";
    const urlCondition = searchParams.get("condition") || "";
    const urlLocation = searchParams.get("location") || "";
    const urlMinPrice = searchParams.get("minPrice") || "";
    const urlMaxPrice = searchParams.get("maxPrice") || "";
    const urlFeatured = searchParams.get("featured") === "true";
    const urlSort = searchParams.get("sort") || "newest";
    const rawPage = Number(searchParams.get("page"));
    const urlPage =
      Number.isFinite(rawPage) && rawPage > 0 ? Math.floor(rawPage) : 1;

    setSearchInput(urlSearch);
    setSearch(urlSearch);
    setCategory(urlCategory);
    setCondition(urlCondition);
    setLocation(urlLocation);
    setMinPrice(urlMinPrice);
    setMaxPrice(urlMaxPrice);
    setFeatured(urlFeatured);
    setSort(urlSort);
    setPage(urlPage);
  }, [searchParams, searchParamsStr]);

  // Debounce searchInput -> search (350ms)
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === search) return;

    const timer = setTimeout(() => {
      setSearch(trimmed);
      setPage(1);
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput, search]);

  // Sync user-initiated filter changes back into the URL query string without bouncing external navigations
  useEffect(() => {
    if (filterQuery === prevFilterQueryRef.current) return;
    prevFilterQueryRef.current = filterQuery;

    if (filterQuery === lastUrlRef.current) return;
    if (searchParamsStr !== lastUrlRef.current) return;

    lastUrlRef.current = filterQuery;
    router.replace(`/listings${filterQuery ? `?${filterQuery}` : ""}`, {
      scroll: false,
    });
  }, [filterQuery, searchParamsStr, router]);

  // Load categories once
  useEffect(() => {
    categoriesApi
      .getAll()
      .then((res) => setCategories(res.data ?? []))
      .catch(() => setCategories([]));
  }, []);

  // Fetch filtered listings (guarded against out-of-order responses)
  const fetchListings = useCallback(async () => {
    const currentRequestId = ++requestIdRef.current;
    setLoading(true);
    try {
      const res = await listingsApi.list({
        search: search || undefined,
        category: category || undefined,
        condition: condition || undefined,
        location: location.trim() || undefined,
        minPrice: minPrice || undefined,
        maxPrice: maxPrice || undefined,
        featured: featured ? "true" : undefined,
        sort,
        page,
        limit: 12,
      });
      if (currentRequestId !== requestIdRef.current) return;
      setListings(res.data ?? []);
      setTotal(res.meta?.total ?? res.total ?? 0);
      setTotalPages(Math.max(1, res.meta?.totalPages ?? res.totalPages ?? 1));
    } catch {
      if (currentRequestId !== requestIdRef.current) return;
      setListings([]);
      setTotal(0);
      setTotalPages(1);
    } finally {
      if (currentRequestId === requestIdRef.current) {
        setLoading(false);
      }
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

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (search) count++;
    if (category) count++;
    if (condition) count++;
    if (location.trim()) count++;
    if (minPrice) count++;
    if (maxPrice) count++;
    if (featured) count++;
    if (sort !== "newest") count++;
    return count;
  }, [search, category, condition, location, minPrice, maxPrice, featured, sort]);

  const handleClearFilters = () => {
    setSearchInput("");
    setSearch("");
    setCategory("");
    setCondition("");
    setLocation("");
    setMinPrice("");
    setMaxPrice("");
    setFeatured(false);
    setSort("newest");
    setPage(1);
  };

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const paginationItems = useMemo(
    () => buildPaginationItems(page, totalPages),
    [page, totalPages]
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1b7a53] dark:text-emerald-400">
            Bodlo Marketplace
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
            Browse Listings
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {total} verified pre-owned {total === 1 ? "item" : "items"} available
            across Bangladesh
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="sort-select"
            className="text-xs font-medium text-muted-foreground"
          >
            Sort by:
          </label>
          <select
            id="sort-select"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-xl border border-[#1b7a53]/20 bg-[#fbfdfb] px-3 text-sm text-zinc-900 focus:border-[#1b7a53] focus:outline-none focus:ring-2 focus:ring-[#1b7a53]/20 dark:border-[#1b7a53]/30 dark:bg-[#111e18] dark:text-zinc-100"
          >
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="popular">Most Popular</option>
          </select>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mb-8 space-y-4 rounded-2xl border border-[#1b7a53]/15 bg-[#fbfdfb] p-4 shadow-xs sm:p-5 dark:border-[#1b7a53]/25 dark:bg-[#111e18]">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
          {/* Search Input */}
          <div className="relative lg:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search laptops, phones, furniture..."
              aria-label="Search listings"
              className="h-10 w-full rounded-xl border border-[#1b7a53]/20 bg-white pl-9 pr-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#1b7a53] focus:outline-none focus:ring-2 focus:ring-[#1b7a53]/20 dark:border-[#1b7a53]/30 dark:bg-[#0b1410] dark:text-zinc-100"
            />
          </div>

          {/* Category Dropdown */}
          <div className="lg:col-span-3">
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by category"
              className="h-10 w-full rounded-xl border border-[#1b7a53]/20 bg-white px-3 text-sm text-zinc-900 focus:border-[#1b7a53] focus:outline-none focus:ring-2 focus:ring-[#1b7a53]/20 dark:border-[#1b7a53]/30 dark:bg-[#0b1410] dark:text-zinc-100"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat.slug || cat._id}>
                  {cat.name}
                  {typeof cat.listingCount === "number"
                    ? ` (${cat.listingCount})`
                    : ""}
                </option>
              ))}
            </select>
          </div>

          {/* Location Input with quick Bangladesh suggestions */}
          <div className="lg:col-span-3">
            <input
              type="text"
              list="bodlo-location-options"
              value={location}
              onChange={(e) => {
                setLocation(e.target.value);
                setPage(1);
              }}
              placeholder="Location (e.g. Mirpur, Dhaka)"
              aria-label="Filter by location"
              className="h-10 w-full rounded-xl border border-[#1b7a53]/20 bg-white px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#1b7a53] focus:outline-none focus:ring-2 focus:ring-[#1b7a53]/20 dark:border-[#1b7a53]/30 dark:bg-[#0b1410] dark:text-zinc-100"
            />
            <datalist id="bodlo-location-options">
              {LOCATION_SUGGESTIONS.map((loc) => (
                <option key={loc} value={loc} />
              ))}
            </datalist>
          </div>

          {/* Price Range */}
          <div className="flex items-center gap-2 lg:col-span-2">
            <input
              type="number"
              min={0}
              value={minPrice}
              onChange={(e) => {
                setMinPrice(e.target.value);
                setPage(1);
              }}
              placeholder="Min ৳"
              aria-label="Minimum price in BDT"
              className="h-10 w-full rounded-xl border border-[#1b7a53]/20 bg-white px-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#1b7a53] focus:outline-none focus:ring-2 focus:ring-[#1b7a53]/20 dark:border-[#1b7a53]/30 dark:bg-[#0b1410] dark:text-zinc-100"
            />
            <input
              type="number"
              min={0}
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(e.target.value);
                setPage(1);
              }}
              placeholder="Max ৳"
              aria-label="Maximum price in BDT"
              className="h-10 w-full rounded-xl border border-[#1b7a53]/20 bg-white px-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#1b7a53] focus:outline-none focus:ring-2 focus:ring-[#1b7a53]/20 dark:border-[#1b7a53]/30 dark:bg-[#0b1410] dark:text-zinc-100"
            />
          </div>
        </div>

        {/* Bottom row: Condition Pills + Featured + Clear */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1b7a53]/10 pt-3.5 dark:border-[#1b7a53]/20">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 pr-1 text-xs font-medium text-muted-foreground">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Condition:
            </span>
            {CONDITION_OPTIONS.map((opt) => {
              const active = condition === opt.value;
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => {
                    setCondition(opt.value);
                    setPage(1);
                  }}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                    active
                      ? "border-[#1b7a53] bg-[#1b7a53] text-white shadow-xs"
                      : "border-[#1b7a53]/20 bg-white text-zinc-700 hover:border-[#1b7a53]/50 hover:text-[#1b7a53] dark:border-[#1b7a53]/30 dark:bg-[#0b1410] dark:text-zinc-300 dark:hover:text-emerald-400"
                  )}
                >
                  {opt.label}
                </button>
              );
            })}

            <label className="ml-2 inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => {
                  setFeatured(e.target.checked);
                  setPage(1);
                }}
                className="h-4 w-4 rounded border-[#1b7a53]/30 accent-[#1b7a53]"
              />
              Featured only
            </label>
          </div>

          <div className="flex items-center gap-2">
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-[#e8f3ee] px-2.5 py-0.5 text-[11px] font-semibold text-[#1b7a53] dark:bg-[#1b7a53]/20 dark:text-emerald-300">
                {activeFilterCount} active
              </span>
            )}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleClearFilters}
              disabled={activeFilterCount === 0}
              className="text-xs text-zinc-600 hover:text-[#1b7a53] dark:text-zinc-400 dark:hover:text-emerald-400"
            >
              <X className="mr-1 h-3.5 w-3.5" />
              Clear Filters
            </Button>
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <ListingCardSkeleton key={i} />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#1b7a53]/30 bg-[#fbfdfb]/80 p-14 text-center dark:border-[#1b7a53]/40 dark:bg-[#111e18]/60">
          <Search className="mx-auto h-9 w-9 text-[#1b7a53]/60 dark:text-emerald-400/60" />
          <p className="mt-3 text-base font-semibold text-zinc-900 dark:text-white">
            No matching listings found
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Try adjusting your search keywords, location, condition, or BDT
            price range.
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-5 border-[#1b7a53]/30 hover:border-[#1b7a53] hover:text-[#1b7a53]"
            onClick={handleClearFilters}
          >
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

          {/* Numbered Pagination */}
          {totalPages > 1 && (
            <nav
              aria-label="Listings pagination"
              className="mt-10 flex flex-wrap items-center justify-center gap-1.5"
            >
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => handlePageChange(Math.max(1, page - 1))}
                className="border-[#1b7a53]/20 bg-[#fbfdfb] hover:border-[#1b7a53] hover:text-[#1b7a53] dark:border-[#1b7a53]/30 dark:bg-[#111e18]"
              >
                <ChevronLeft className="mr-1 h-4 w-4" />
                Previous
              </Button>

              {paginationItems.map((item, idx) =>
                item === "..." ? (
                  <span
                    key={`ellipsis-${idx}`}
                    className="px-2 text-sm text-muted-foreground"
                  >
                    …
                  </span>
                ) : (
                  <button
                    key={item}
                    type="button"
                    aria-current={item === page ? "page" : undefined}
                    onClick={() => handlePageChange(item)}
                    className={cn(
                      "grid h-8 min-w-8 place-items-center rounded-lg border px-2 text-xs font-semibold transition-colors",
                      item === page
                        ? "border-[#1b7a53] bg-[#1b7a53] text-white shadow-xs"
                        : "border-[#1b7a53]/20 bg-[#fbfdfb] text-zinc-700 hover:border-[#1b7a53] hover:text-[#1b7a53] dark:border-[#1b7a53]/30 dark:bg-[#111e18] dark:text-zinc-300"
                    )}
                  >
                    {item}
                  </button>
                )
              )}

              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => handlePageChange(Math.min(totalPages, page + 1))}
                className="border-[#1b7a53]/20 bg-[#fbfdfb] hover:border-[#1b7a53] hover:text-[#1b7a53] dark:border-[#1b7a53]/30 dark:bg-[#111e18]"
              >
                Next
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </nav>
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
          <Loader2 className="h-6 w-6 animate-spin text-[#1b7a53]" />
        </div>
      }
    >
      <BrowseListingsContent />
    </Suspense>
  );
}
