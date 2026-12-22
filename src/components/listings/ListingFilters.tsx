"use client";

import { Filter, Search, X } from "lucide-react";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import type { CategoryItem } from "@/types/marketplace";

const CONDITIONS = ["new", "like-new", "used", "refurbished"] as const;

export interface ListingFilterValues {
  search: string;
  category: string;
  condition: string;
  location: string;
  minPrice: string;
  maxPrice: string;
  featured: boolean;
}

interface ListingFiltersProps {
  values: ListingFilterValues;
  categories: CategoryItem[];
  onChange: (patch: Partial<ListingFilterValues>) => void;
  onApply: (e: FormEvent) => void;
  onReset: () => void;
}

export function ListingFilters({
  values,
  categories,
  onChange,
  onApply,
  onReset,
}: ListingFiltersProps) {
  return (
    <form
      onSubmit={onApply}
      className="mb-8 rounded-xl border bg-card p-4 sm:p-5 space-y-4"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={values.search}
            onChange={(e) => onChange({ search: e.target.value })}
            placeholder="Search title or description..."
            className="h-9 w-full rounded-lg border bg-background pl-9 pr-3 text-sm"
          />
        </div>

        <select
          value={values.category}
          onChange={(e) => onChange({ category: e.target.value })}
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
          value={values.condition}
          onChange={(e) => onChange({ condition: e.target.value })}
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
          value={values.location}
          onChange={(e) => onChange({ location: e.target.value })}
          placeholder="Location (e.g. Dhaka)"
          className="h-9 rounded-lg border bg-background px-3 text-sm"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="number"
            min={0}
            value={values.minPrice}
            onChange={(e) => onChange({ minPrice: e.target.value })}
            placeholder="Min ৳"
            className="h-9 w-28 rounded-lg border bg-background px-3 text-sm"
          />
          <input
            type="number"
            min={0}
            value={values.maxPrice}
            onChange={(e) => onChange({ maxPrice: e.target.value })}
            placeholder="Max ৳"
            className="h-9 w-28 rounded-lg border bg-background px-3 text-sm"
          />
          <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={values.featured}
              onChange={(e) => onChange({ featured: e.target.checked })}
              className="rounded border"
            />
            Featured only
          </label>
        </div>

        <div className="flex items-center gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={onReset}>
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
  );
}

export default ListingFilters;
