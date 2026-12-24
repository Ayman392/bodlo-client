"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { ArrowRight, Package } from "lucide-react";
import { categoriesApi, listingsApi } from "@/lib/api";
import { formatBDT } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Category, Listing } from "@/types/marketplace";

export interface CategoryTile {
  id: string;
  title: string;
  category: string;
  price?: number;
  location?: string;
  aspectRatio: number;
  href: string;
  src?: string;
  alt?: string;
  content?: React.ReactNode;
}

const GAP_PX = 12;
const TILE_LIMIT = 9;
const ASPECT_RATIOS = [
  4 / 3,
  5 / 7,
  3 / 4,
  1,
  3 / 2,
  4 / 5,
  4 / 5,
  4 / 3,
  5 / 6,
] as const;

const SKELETON_TILES = ASPECT_RATIOS.slice(0, 6).map((aspectRatio, idx) => ({
  id: `skeleton-${idx}`,
  aspectRatio,
}));

function useLaneCount(
  ref: React.RefObject<HTMLDivElement | null>,
  max: number,
  minWidth: number
) {
  const [lanes, setLanes] = useState(max);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const width = el.clientWidth;
      const fit = Math.floor((width + GAP_PX) / (minWidth + GAP_PX));
      setLanes(Math.max(1, Math.min(max, fit)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, max, minWidth]);
  return lanes;
}

function distribute<T extends { aspectRatio: number }>(
  items: T[],
  lanes: number
): T[][] {
  const out: T[][] = Array.from({ length: lanes }, () => []);
  const heights = new Array<number>(lanes).fill(0);
  for (const item of items) {
    let target = 0;
    for (let i = 1; i < lanes; i++) {
      if (heights[i] < heights[target]) target = i;
    }
    out[target].push(item);
    heights[target] += 1 / (item.aspectRatio || 1);
  }
  return out;
}

function resolveCategoryName(listing: Listing): string {
  if (typeof listing.categoryId === "object" && listing.categoryId?.name) {
    return listing.categoryId.name;
  }
  if (listing.categorySlug) {
    return (
      listing.categorySlug.charAt(0).toUpperCase() +
      listing.categorySlug.slice(1)
    );
  }
  return "Marketplace";
}

function mapListingToTile(listing: Listing, index: number): CategoryTile {
  return {
    id: listing._id,
    title: listing.title,
    category: resolveCategoryName(listing),
    price: listing.price,
    location: listing.location,
    aspectRatio: ASPECT_RATIOS[index % ASPECT_RATIOS.length],
    href: `/listings/${listing._id}`,
    src: listing.images?.[0],
    alt: listing.title,
  };
}

function TileMedia({
  src,
  alt,
  fallback,
}: {
  src?: string;
  alt: string;
  fallback?: React.ReactNode;
}) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        loading="lazy"
        draggable={false}
        onError={() => setFailed(true)}
        className="block h-full w-full object-cover"
      />
    );
  }

  if (fallback) {
    return <>{fallback}</>;
  }

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-zinc-100 text-zinc-400 dark:bg-zinc-900 dark:text-zinc-600">
      <Package className="size-8 stroke-[1.5]" />
      <span className="max-w-[80%] truncate px-2 text-center text-xs">
        {alt}
      </span>
    </div>
  );
}

interface PopularCategoriesProps {
  items?: CategoryTile[];
  columns?: number;
  minColumnWidth?: number;
  allLabel?: string;
  className?: string;
}

export function PopularCategories({
  items,
  columns = 3,
  minColumnWidth = 200,
  allLabel = "All",
  className,
}: PopularCategoriesProps) {
  const uid = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const lanes = useLaneCount(rootRef, columns, minColumnWidth);
  const hasCustomItems = Array.isArray(items);

  const [categories, setCategories] = useState<Category[]>([]);
  const [remoteTiles, setRemoteTiles] = useState<CategoryTile[]>([]);
  const [loading, setLoading] = useState(!hasCustomItems);
  const [error, setError] = useState(false);
  const [active, setActive] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  const cacheRef = useRef<Map<string, CategoryTile[]>>(new Map());
  const requestIdRef = useRef(0);

  // Load real marketplace categories for filter pills
  useEffect(() => {
    if (hasCustomItems) return;
    let cancelled = false;

    categoriesApi
      .getAll()
      .then((res) => {
        if (!cancelled) setCategories(res.data ?? []);
      })
      .catch(() => {
        if (!cancelled) setCategories([]);
      });

    return () => {
      cancelled = true;
    };
  }, [hasCustomItems]);

  // Load real approved listings whenever the active category changes
  useEffect(() => {
    if (hasCustomItems) return;

    const reqId = ++requestIdRef.current;
    const cached = cacheRef.current.get(active);
    if (cached) {
      setRemoteTiles(cached);
      setError(false);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(false);

    listingsApi
      .list({
        category: active || undefined,
        sort: "popular",
        page: 1,
        limit: TILE_LIMIT,
      })
      .then((res) => {
        if (reqId !== requestIdRef.current) return;
        const mapped = (res.data ?? []).map(mapListingToTile);
        cacheRef.current.set(active, mapped);
        setRemoteTiles(mapped);
      })
      .catch(() => {
        if (reqId !== requestIdRef.current) return;
        setRemoteTiles([]);
        setError(true);
      })
      .finally(() => {
        if (reqId === requestIdRef.current) {
          setLoading(false);
        }
      });
  }, [active, hasCustomItems, retryKey]);

  const tabs = useMemo(() => {
    if (hasCustomItems && items) {
      const seen: string[] = [];
      for (const item of items) {
        if (item.category && !seen.includes(item.category)) {
          seen.push(item.category);
        }
      }
      return [
        { label: allLabel, value: "", image: "" },
        ...seen.map((name) => ({ label: name, value: name, image: "" })),
      ];
    }

    const activeCategories = categories.filter((cat) => cat.isActive !== false);
    const hasCounts = activeCategories.some(
      (cat) => typeof cat.listingCount === "number" && cat.listingCount > 0
    );
    const filteredCategories = hasCounts
      ? activeCategories.filter(
          (cat) =>
            cat.listingCount === undefined || cat.listingCount > 0
        )
      : activeCategories;

    return [
      { label: allLabel, value: "", image: "" },
      ...filteredCategories.map((cat) => ({
        label: cat.name,
        value: cat.slug || cat._id,
        image: cat.image || "",
      })),
    ];
  }, [hasCustomItems, items, categories, allLabel]);

  const visible = useMemo(() => {
    if (hasCustomItems && items) {
      return active === ""
        ? items
        : items.filter((item) => item.category === active);
    }
    return remoteTiles;
  }, [hasCustomItems, items, active, remoteTiles]);

  const activeTabLabel =
    tabs.find((tab) => tab.value === active)?.label ?? allLabel;
  const browseHref =
    !hasCustomItems && active
      ? `/listings?category=${encodeURIComponent(active)}`
      : "/listings";

  return (
    <section
      className={cn(
        "w-full bg-transparent py-14 font-sans transition-colors duration-300 dark:bg-transparent sm:py-20 lg:py-24",
        className
      )}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mb-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1b7a53] dark:text-emerald-400">
              Popular Categories
            </p>
            <h2 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white sm:text-3xl lg:text-4xl">
              Explore by what you need
            </h2>
          </div>

          <Link
            href={browseHref}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-700 transition-colors hover:text-[#1b7a53] dark:text-zinc-300 dark:hover:text-emerald-400"
          >
            {active ? `Browse all ${activeTabLabel}` : "Browse all listings"}
            <ArrowRight className="size-4" />
          </Link>
        </div>

        <LayoutGroup id={uid}>
          {/* Filter Chips with Gliding Pill */}
          <fieldset className="-mx-1 mb-5 flex min-w-0 gap-1 overflow-x-auto px-1 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <legend className="sr-only">Filter by category</legend>
            {tabs.map((tab) => {
              const selected = tab.value === active;
              return (
                <button
                  key={tab.value || "__all__"}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setActive(tab.value)}
                  className={cn(
                    "relative h-8 shrink-0 cursor-pointer rounded-full px-3.5 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#1b7a53]",
                    selected
                      ? "text-white dark:text-zinc-950"
                      : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
                  )}
                >
                  {selected && (
                    <motion.span
                      aria-hidden
                      layoutId={`${uid}-chip`}
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-zinc-900 dark:bg-zinc-100"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    {tab.image && (
                      <img
                        src={tab.image}
                        alt=""
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                        className="size-4 shrink-0 rounded-full object-cover"
                      />
                    )}
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </fieldset>

          {/* True Masonry Grid — Product Photos with Hover Details */}
          <div ref={rootRef}>
            {loading ? (
              <div className="flex items-start gap-3">
                {distribute(SKELETON_TILES, lanes).map((lane, laneIndex) => (
                  <div
                    key={laneIndex}
                    className="flex min-w-0 flex-1 flex-col gap-3"
                  >
                    {lane.map((tile) => (
                      <div
                        key={tile.id}
                        className="w-full animate-pulse rounded-xl bg-zinc-200 dark:bg-zinc-900"
                        style={{ aspectRatio: tile.aspectRatio }}
                      />
                    ))}
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="rounded-2xl border border-dashed border-[#1b7a53]/30 bg-zinc-50/70 px-6 py-14 text-center dark:border-[#1b7a53]/40 dark:bg-zinc-900/40">
                <p className="text-sm font-medium text-zinc-900 dark:text-white">
                  Could not load products right now.
                </p>
                <button
                  type="button"
                  onClick={() => setRetryKey((k) => k + 1)}
                  className="mt-4 inline-flex h-9 cursor-pointer items-center rounded-full border border-[#1b7a53]/30 px-4 text-xs font-medium text-[#1b7a53] transition-colors hover:bg-[#1b7a53] hover:text-white dark:text-emerald-400 dark:hover:bg-emerald-500 dark:hover:text-zinc-950"
                >
                  Try again
                </button>
              </div>
            ) : visible.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#1b7a53]/30 bg-zinc-50/70 px-6 py-14 text-center dark:border-[#1b7a53]/40 dark:bg-zinc-900/40">
                <Package className="mx-auto size-8 text-[#1b7a53]/60 dark:text-emerald-400/60" />
                <p className="mt-3 text-sm font-medium text-zinc-900 dark:text-white">
                  {active
                    ? `No approved products in ${activeTabLabel} yet`
                    : "No approved products available yet"}
                </p>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  Approved listings added by sellers will appear here automatically.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {active && (
                    <button
                      type="button"
                      onClick={() => setActive("")}
                      className="inline-flex h-9 cursor-pointer items-center rounded-full border border-zinc-300 px-4 text-xs font-medium text-zinc-700 transition-colors hover:border-[#1b7a53] hover:text-[#1b7a53] dark:border-zinc-700 dark:text-zinc-300"
                    >
                      Show all categories
                    </button>
                  )}
                  <Link
                    href="/listings"
                    className="inline-flex h-9 items-center rounded-full bg-[#1b7a53] px-4 text-xs font-medium text-white transition-colors hover:bg-[#145e40]"
                  >
                    Browse listings
                  </Link>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-3">
                {distribute(visible, lanes).map((lane, laneIndex) => (
                  <ul
                    key={laneIndex}
                    className="m-0 flex min-w-0 flex-1 flex-col gap-3 p-0"
                  >
                    <AnimatePresence initial={false} mode="popLayout">
                      {lane.map((item) => (
                        <motion.li
                          key={item.id}
                          layoutId={`${uid}-tile-${item.id}`}
                          initial={{ opacity: 0, scale: 0.94 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.94 }}
                          transition={{
                            layout: { type: "spring", stiffness: 360, damping: 32 },
                            duration: 0.2,
                          }}
                          className="list-none"
                        >
                          <Link
                            href={item.href}
                            className="group/tile relative block w-full overflow-hidden rounded-xl bg-zinc-200 text-left outline-none focus-visible:ring-2 focus-visible:ring-[#1b7a53] dark:bg-zinc-900"
                            style={{ aspectRatio: item.aspectRatio }}
                          >
                            {/* Media layer with subtle zoom on hover */}
                            <span className="block h-full w-full transition-transform duration-500 ease-out group-hover/tile:scale-[1.06]">
                              <TileMedia
                                key={item.src ?? item.id}
                                src={item.src}
                                alt={item.alt ?? item.title}
                                fallback={item.content}
                              />
                            </span>

                            {/* Hover-only Caption Overlay */}
                            <span className="pointer-events-none absolute inset-x-0 bottom-0 flex translate-y-1 flex-col gap-0.5 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-3.5 pb-3 pt-12 text-white opacity-0 transition-all duration-300 ease-out group-hover/tile:translate-y-0 group-hover/tile:opacity-100 group-focus-visible/tile:translate-y-0 group-focus-visible/tile:opacity-100">
                              <span className="truncate text-sm font-medium">
                                {item.title}
                              </span>
                              <span className="flex items-center gap-1.5 truncate text-xs text-white/80">
                                {typeof item.price === "number" && (
                                  <>
                                    <span className="font-semibold tabular-nums text-emerald-300">
                                      {formatBDT(item.price)}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                  </>
                                )}
                                <span className="truncate">{item.category}</span>
                              </span>
                            </span>
                          </Link>
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </ul>
                ))}
              </div>
            )}
          </div>
        </LayoutGroup>
      </div>
    </section>
  );
}

export default PopularCategories;
