export function formatBDT(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const hasFraction = Math.abs(safeAmount % 1) > Number.EPSILON;
  return `৳${safeAmount.toLocaleString("en-BD", {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0,
  })}`;
}

export function formatDate(
  date: string | Date | undefined | null,
  includeTime = false
): string {
  if (!date) return "—";
  const parsed = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleDateString("en-BD", {
    year: "numeric",
    month: "short",
    day: "numeric",
    ...(includeTime
      ? {
          hour: "2-digit",
          minute: "2-digit",
        }
      : {}),
  });
}

export function getStatusBadgeColor(status: string): string {
  switch (status.toLowerCase()) {
    case "approved":
    case "active":
    case "paid":
    case "succeeded":
    case "delivered":
      return "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
    case "pending":
    case "confirmed":
    case "shipped":
      return "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300";
    case "sold":
      return "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300";
    case "rejected":
    case "failed":
    case "cancelled":
    case "refunded":
    case "unpaid":
      return "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300";
    default:
      return "border-zinc-300 bg-zinc-100 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300";
  }
}
