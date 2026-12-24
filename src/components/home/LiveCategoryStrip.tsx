"use client";

import { ArrowRight, Tag } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { categoriesApi } from "@/lib/api";
import type { Category } from "@/types/marketplace";

export function LiveCategoryStrip() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    categoriesApi
      .getAll()
      .then((res) => {
        if (!cancelled) {
          setCategories(res.data ?? []);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCategories([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (!loading && categories.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Browse live marketplace categories"
      className="w-full bg-transparent pt-8 pb-2 sm:pt-10"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
          <span className="inline-flex shrink-0 items-center gap-1.5 pr-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#1b7a53] dark:text-emerald-400">
            <Tag className="h-3.5 w-3.5" />
            Categories
          </span>

          {loading
            ? Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-8 w-28 shrink-0 animate-pulse rounded-full border border-[#1b7a53]/15 bg-[#fbfdfb] dark:border-[#1b7a53]/25 dark:bg-[#111e18]"
                />
              ))
            : categories.map((cat) => {
                const value = cat.slug || cat._id;
                return (
                  <Link
                    key={cat._id}
                    href={`/listings?category=${encodeURIComponent(value)}`}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#1b7a53]/20 bg-[#fbfdfb] px-3.5 py-1.5 text-xs font-medium text-zinc-800 shadow-xs transition-all hover:border-[#1b7a53] hover:bg-[#e8f3ee] hover:text-[#1b7a53] dark:border-[#1b7a53]/30 dark:bg-[#111e18] dark:text-zinc-200 dark:hover:border-emerald-400 dark:hover:bg-[#1b7a53]/20 dark:hover:text-emerald-300"
                  >
                    {cat.image && (
                      <img
                        src={cat.image}
                        alt=""
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                        className="size-5 shrink-0 rounded-full object-cover"
                      />
                    )}
                    <span>{cat.name}</span>
                    {typeof cat.listingCount === "number" && (
                      <span className="rounded-full bg-[#1b7a53]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#1b7a53] dark:bg-emerald-400/15 dark:text-emerald-300">
                        {cat.listingCount}
                      </span>
                    )}
                  </Link>
                );
              })}

          {!loading && (
            <Link
              href="/listings"
              className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:text-[#1b7a53] dark:text-zinc-400 dark:hover:text-emerald-400"
            >
              Browse all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

export default LiveCategoryStrip;
