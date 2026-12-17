"use client";

import type { OrderStatus, PaymentStatus } from "@/types/marketplace";

const STATUS_STYLES: Record<string, string> = {
  pending: "border-amber-300 bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
  confirmed: "border-sky-300 bg-sky-50 text-sky-800 dark:bg-sky-950/40 dark:text-sky-300",
  shipped: "border-indigo-300 bg-indigo-50 text-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-300",
  delivered: "border-emerald-300 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300",
  paid: "border-emerald-300 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300",
  approved: "border-emerald-300 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300",
  cancelled: "border-destructive/40 bg-destructive/10 text-destructive",
  rejected: "border-destructive/40 bg-destructive/10 text-destructive",
  failed: "border-destructive/40 bg-destructive/10 text-destructive",
  refunded: "border-purple-300 bg-purple-50 text-purple-800 dark:bg-purple-950/40 dark:text-purple-300",
  unpaid: "border-border bg-muted text-muted-foreground",
};

interface OrderStatusBadgeProps {
  status: OrderStatus | PaymentStatus | string;
}

export function OrderStatusBadge({ status }: OrderStatusBadgeProps) {
  const style =
    STATUS_STYLES[status.toLowerCase()] ||
    "border-border bg-muted text-foreground";

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${style}`}
    >
      {status}
    </span>
  );
}

export default OrderStatusBadge;
