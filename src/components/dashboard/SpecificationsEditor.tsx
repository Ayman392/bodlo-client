"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface SpecRow {
  key: string;
  value: string;
}

const QUICK_SPEC_KEYS = [
  "Brand",
  "Model",
  "Warranty",
  "Usage Duration",
  "Color",
] as const;

export function specsArrayToRecord(
  rows: SpecRow[]
): Record<string, string> | undefined {
  const result: Record<string, string> = {};
  for (const row of rows) {
    const k = row.key.trim();
    const v = row.value.trim();
    if (k && v) {
      result[k] = v;
    }
  }
  return Object.keys(result).length > 0 ? result : undefined;
}

export function recordToSpecsArray(
  record?: Record<string, string> | null
): SpecRow[] {
  if (!record) return [];
  return Object.entries(record).map(([key, value]) => ({
    key,
    value: String(value ?? ""),
  }));
}

interface SpecificationsEditorProps {
  rows: SpecRow[];
  onChange: (rows: SpecRow[]) => void;
}

export function SpecificationsEditor({
  rows,
  onChange,
}: SpecificationsEditorProps) {
  const existingKeys = new Set(rows.map((r) => r.key.trim().toLowerCase()));

  const handleRowChange = (
    index: number,
    field: "key" | "value",
    val: string
  ) => {
    onChange(
      rows.map((row, idx) => (idx === index ? { ...row, [field]: val } : row))
    );
  };

  const handleAddRow = (presetKey = "") => {
    if (presetKey && existingKeys.has(presetKey.toLowerCase())) return;
    onChange([...rows, { key: presetKey, value: "" }]);
  };

  const handleRemoveRow = (index: number) => {
    onChange(rows.filter((_, idx) => idx !== index));
  };

  return (
    <div className="space-y-3">
      {/* Quick-add chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        {QUICK_SPEC_KEYS.map((key) => {
          const exists = existingKeys.has(key.toLowerCase());
          return (
            <button
              key={key}
              type="button"
              disabled={exists}
              onClick={() => handleAddRow(key)}
              className={cn(
                "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                exists
                  ? "cursor-not-allowed border-border bg-muted/50 text-muted-foreground opacity-60"
                  : "border-border bg-background text-muted-foreground hover:border-emerald-600/50 hover:text-emerald-700 dark:hover:text-emerald-400"
              )}
            >
              + {key}
            </button>
          );
        })}
      </div>

      {/* Key-value rows */}
      {rows.length > 0 && (
        <div className="space-y-2">
          {rows.map((row, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                type="text"
                value={row.key}
                onChange={(e) => handleRowChange(idx, "key", e.target.value)}
                placeholder="Key (e.g. Brand)"
                aria-label={`Specification key ${idx + 1}`}
                className="h-9 flex-1 rounded-lg border border-border bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20"
              />
              <input
                type="text"
                value={row.value}
                onChange={(e) => handleRowChange(idx, "value", e.target.value)}
                placeholder="Value (e.g. Apple)"
                aria-label={`Specification value ${idx + 1}`}
                className="h-9 flex-1 rounded-lg border border-border bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20"
              />
              <button
                type="button"
                onClick={() => handleRemoveRow(idx)}
                aria-label={`Remove specification ${idx + 1}`}
                className="grid size-9 shrink-0 place-items-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => handleAddRow("")}
        className="h-8 gap-1.5 text-xs"
      >
        <Plus className="size-3.5" />
        Add Specification
      </Button>
    </div>
  );
}
