"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import type { CategoryItem } from "@/types/marketplace";

export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<CategoryItem[]>("/api/categories")
      .then((res) => setCategories(res.data ?? []))
      .catch(() => setCategories([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">
          Browse Categories
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Explore all active pre-owned goods categories on Bodlo.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-36 animate-pulse rounded-xl border bg-muted" />
          ))}
        </div>
      ) : categories.length === 0 ? (
        <div className="rounded-xl border border-dashed p-12 text-center text-sm text-muted-foreground">
          No active categories available yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <Link
              key={cat._id}
              href={`/categories/${cat._id}`}
              className="group flex flex-col justify-between rounded-xl border bg-card p-6 transition-all hover:shadow-md"
            >
              <div className="flex items-center gap-4">
                {cat.image ? (
                  <img
                    src={cat.image}
                    alt={cat.name}
                    className="h-12 w-12 rounded-xl object-cover"
                  />
                ) : (
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-lg font-bold">
                    {cat.name.charAt(0).toUpperCase()}
                  </span>
                )}
                <div>
                  <h2 className="text-lg font-semibold group-hover:underline">
                    {cat.name}
                  </h2>
                  {cat.description && (
                    <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                      {cat.description}
                    </p>
                  )}
                </div>
              </div>
              <div className="mt-5 inline-flex items-center gap-1 text-xs font-medium text-muted-foreground group-hover:text-foreground">
                Explore listings
                <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
