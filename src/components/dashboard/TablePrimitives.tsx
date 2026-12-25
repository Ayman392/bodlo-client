"use client";

import { Download, Search, X } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/* ---------------- StatusBadge ---------------- */

type BadgeTone = "emerald" | "amber" | "rose" | "zinc";

const TONE_CLASSES: Record<BadgeTone, { pill: string; dot: string }> = {
  emerald: {
    pill: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300",
    dot: "bg-emerald-500 dark:bg-emerald-400",
  },
  amber: {
    pill: "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-300",
    dot: "bg-amber-500 dark:bg-amber-400",
  },
  rose: {
    pill: "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:border-rose-400/30 dark:bg-rose-500/15 dark:text-rose-300",
    dot: "bg-rose-500 dark:bg-rose-400",
  },
  zinc: {
    pill: "border-zinc-300/80 bg-zinc-100 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-300",
    dot: "bg-zinc-500 dark:bg-zinc-400",
  },
};

function resolveBadgeTone(status: string): BadgeTone {
  switch (status.trim().toLowerCase()) {
    case "approved":
    case "active":
    case "delivered":
    case "paid":
    case "completed":
    case "succeeded":
      return "emerald";
    case "pending":
    case "processing":
    case "confirmed":
    case "shipped":
    case "under_review":
      return "amber";
    case "rejected":
    case "cancelled":
    case "failed":
    case "suspended":
    case "banned":
    case "refunded":
    case "unpaid":
      return "rose";
    case "sold":
    case "draft":
    case "archived":
    default:
      return "zinc";
  }
}

export function StatusBadge({
  status,
  label,
  className,
}: {
  status: string;
  label?: string;
  className?: string;
}) {
  const tone = TONE_CLASSES[resolveBadgeTone(status)];
  const normalizedStatus = status.trim().toLowerCase();
  const displayText =
    label ??
    (normalizedStatus === "succeeded" ? "paid" : status.replace(/_/g, " "));

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize",
        tone.pill,
        className
      )}
    >
      <span aria-hidden="true" className={cn("size-1.5 shrink-0 rounded-full", tone.dot)} />
      {displayText}
    </span>
  );
}

/* ---------------- TableToolbar ---------------- */

export interface StatusOption {
  label: string;
  value: string;
  count?: number;
}

interface TableToolbarProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  statusOptions?: StatusOption[];
  activeStatus?: string;
  onStatusChange?: (value: string) => void;
  secondaryFilter?: ReactNode;
  shownCount: number;
  totalCount: number;
  onExportCsv?: () => void;
  className?: string;
}

export function TableToolbar({
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search...",
  statusOptions,
  activeStatus,
  onStatusChange,
  secondaryFilter,
  shownCount,
  totalCount,
  onExportCsv,
  className,
}: TableToolbarProps) {
  return (
    <div
      data-animate-enter
      className={cn(
        "flex flex-col gap-3 rounded-xl border bg-card p-3 sm:p-3.5",
        className
      )}
    >
      {/* Top row: Search + Secondary Filter + Result Counter + Export */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-xs">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
            />
            <input
              type="text"
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="h-9 w-full rounded-lg border border-border bg-background pl-8 pr-8 text-xs text-foreground outline-none placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/20"
            />
            {searchValue && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
          {secondaryFilter}
        </div>

        <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
          <span className="text-xs tabular-nums text-muted-foreground">
            Showing <strong className="font-medium text-foreground">{shownCount}</strong> of{" "}
            <strong className="font-medium text-foreground">{totalCount}</strong>
          </span>
          {onExportCsv && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onExportCsv}
              className="h-8 gap-1.5 px-2.5 text-xs"
            >
              <Download className="size-3.5" />
              Export CSV
            </Button>
          )}
        </div>
      </div>

      {/* Bottom row: Status Filter Pills */}
      {statusOptions && statusOptions.length > 0 && onStatusChange && (
        <div className="flex flex-wrap items-center gap-1.5 border-t border-border pt-2.5">
          {statusOptions.map((opt) => {
            const isActive = activeStatus === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onStatusChange(opt.value)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium transition-colors",
                  isActive
                    ? "border-[#1b7a53] bg-[#1b7a53] text-white"
                    : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <span>{opt.label}</span>
                {typeof opt.count === "number" && (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-px text-[10px] tabular-nums",
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    {opt.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ---------------- TableEmptyState ---------------- */

interface TableEmptyStateProps {
  icon?: ReactNode;
  title: string;
  description: string;
  isFiltered?: boolean;
  onResetFilters?: () => void;
  action?: ReactNode;
}

export function TableEmptyState({
  icon,
  title,
  description,
  isFiltered = false,
  onResetFilters,
  action,
}: TableEmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      {icon && (
        <div className="mb-3 grid size-11 place-items-center rounded-xl bg-muted text-muted-foreground">
          {icon}
        </div>
      )}
      <p className="text-sm font-semibold text-foreground">{title}</p>
      <p className="mt-1 max-w-sm text-xs text-muted-foreground">{description}</p>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        {isFiltered && onResetFilters && (
          <Button type="button" variant="outline" size="sm" onClick={onResetFilters}>
            Reset Filters
          </Button>
        )}
        {action}
      </div>
    </div>
  );
}

/* ---------------- CSV Export Helper ---------------- */

export function exportRowsToCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>
) {
  const escapeCell = (value: string | number | boolean | null | undefined) => {
    const str = value === null || value === undefined ? "" : String(value);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const csvContent = [
    headers.map(escapeCell).join(","),
    ...rows.map((row) => row.map(escapeCell).join(",")),
  ].join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
