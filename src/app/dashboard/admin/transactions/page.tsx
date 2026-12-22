"use client";

import { Loader2, Receipt } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useDashboardAnimations } from "@/components/dashboard/DashboardMotion";
import {
  exportRowsToCsv,
  StatusBadge,
  TableEmptyState,
  TableToolbar,
} from "@/components/dashboard/TablePrimitives";
import { ProtectedRoute } from "@/components/shared/RoleGuard";
import { adminApi } from "@/lib/api";
import { formatBDT, formatDate } from "@/lib/format";
import type {
  AdminTransactionsSummary,
  OrderItem,
  PaymentRecord,
} from "@/types/marketplace";

const EMPTY_SUMMARY: AdminTransactionsSummary = {
  totalPaidRevenue: 0,
  paidCount: 0,
  totalTransactions: 0,
  pendingCount: 0,
  failedCount: 0,
  refundedAmount: 0,
  refundedCount: 0,
};

function resolveTxMeta(tx: PaymentRecord) {
  const order =
    typeof tx.orderId === "object" && tx.orderId
      ? (tx.orderId as OrderItem)
      : null;

  const orderIdStr = order?._id ?? (typeof tx.orderId === "string" ? tx.orderId : "");

  const orderBuyer =
    order && typeof order.buyerId === "object" && order.buyerId
      ? order.buyerId
      : null;
  const txBuyer =
    typeof tx.buyerId === "object" && tx.buyerId ? tx.buyerId : null;
  const buyer = orderBuyer ?? txBuyer;

  const orderSeller =
    order && typeof order.sellerId === "object" && order.sellerId
      ? order.sellerId
      : null;
  const txSeller =
    typeof tx.sellerId === "object" && tx.sellerId ? tx.sellerId : null;
  const seller = orderSeller ?? txSeller;

  const rawStatus = (tx.status || "").toLowerCase();
  const normalizedStatus =
    rawStatus === "succeeded"
      ? "paid"
      : rawStatus === "cancelled"
        ? "failed"
        : rawStatus;

  const methodLabel =
    tx.provider === "stripe" || tx.method.toLowerCase() === "stripe"
      ? "Stripe"
      : "SSLCommerz";

  return {
    orderIdStr,
    buyerName: buyer?.name || "—",
    buyerEmail: buyer?.email || "",
    sellerName: seller?.businessName || seller?.name || "—",
    normalizedStatus,
    methodLabel,
  };
}

function AdminTransactionsContent() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [transactions, setTransactions] = useState<PaymentRecord[]>([]);
  const [summary, setSummary] = useState<AdminTransactionsSummary>(EMPTY_SUMMARY);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const loadTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.getTransactions({ limit: 200 });
      setTransactions(res.data?.transactions ?? []);
      setSummary(res.data?.summary ?? EMPTY_SUMMARY);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to load transactions"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTransactions();
  }, [loadTransactions]);

  const statusOptions = useMemo(() => {
    const counts = { paid: 0, pending: 0, failed: 0, refunded: 0 };
    for (const tx of transactions) {
      const { normalizedStatus } = resolveTxMeta(tx);
      if (normalizedStatus === "paid") counts.paid += 1;
      else if (normalizedStatus === "pending") counts.pending += 1;
      else if (normalizedStatus === "failed") counts.failed += 1;
      else if (normalizedStatus === "refunded") counts.refunded += 1;
    }
    return [
      { label: "All", value: "all", count: transactions.length },
      { label: "Paid", value: "paid", count: counts.paid },
      { label: "Pending", value: "pending", count: counts.pending },
      { label: "Failed", value: "failed", count: counts.failed },
      { label: "Refunded", value: "refunded", count: counts.refunded },
    ];
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      const meta = resolveTxMeta(tx);
      if (statusFilter !== "all" && meta.normalizedStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        tx.transactionId.toLowerCase().includes(q) ||
        meta.orderIdStr.toLowerCase().includes(q) ||
        meta.buyerName.toLowerCase().includes(q) ||
        meta.buyerEmail.toLowerCase().includes(q) ||
        meta.sellerName.toLowerCase().includes(q)
      );
    });
  }, [transactions, search, statusFilter]);

  useDashboardAnimations(containerRef, [
    loading,
    statusFilter,
    filteredTransactions.length,
  ]);

  const handleExportCsv = () => {
    exportRowsToCsv(
      "bodlo-admin-transactions.csv",
      [
        "Transaction ID",
        "Order ID",
        "Buyer",
        "Seller",
        "Amount (BDT)",
        "Method",
        "Status",
        "Date",
      ],
      filteredTransactions.map((tx) => {
        const meta = resolveTxMeta(tx);
        return [
          tx.transactionId,
          meta.orderIdStr,
          meta.buyerName,
          meta.sellerName,
          tx.amount,
          meta.methodLabel,
          meta.normalizedStatus,
          formatDate(tx.paidAt || tx.createdAt),
        ];
      })
    );
  };

  const isFiltered = Boolean(search.trim() || statusFilter !== "all");

  return (
    <div ref={containerRef} className="space-y-4">
      <div data-animate-enter>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Transactions
        </h1>
        <p className="text-xs text-muted-foreground">
          SSLCommerz payment ledger, settlement totals, and refund tracking.
        </p>
      </div>

      {/* Flat utilitarian KPI strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div
          data-animate-enter
          className="rounded-xl border border-border bg-card p-4"
        >
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Total Revenue
          </p>
          <p className="mt-1.5 text-xl font-semibold tabular-nums text-foreground">
            {loading ? "—" : formatBDT(summary.totalPaidRevenue)}
          </p>
          <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
            {summary.totalTransactions} total transactions
          </p>
        </div>

        <div
          data-animate-enter
          className="rounded-xl border border-border bg-card p-4"
        >
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Successful Payments
          </p>
          <p className="mt-1.5 text-xl font-semibold tabular-nums text-foreground">
            {loading ? "—" : summary.paidCount}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Verified settlements
          </p>
        </div>

        <div
          data-animate-enter
          className="rounded-xl border border-border bg-card p-4"
        >
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Pending / Failed
          </p>
          <p className="mt-1.5 text-xl font-semibold tabular-nums text-foreground">
            {loading ? "—" : summary.pendingCount + summary.failedCount}
          </p>
          <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
            {summary.pendingCount} pending · {summary.failedCount} failed
          </p>
        </div>

        <div
          data-animate-enter
          className="rounded-xl border border-border bg-card p-4"
        >
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Refunded
          </p>
          <p className="mt-1.5 text-xl font-semibold tabular-nums text-foreground">
            {loading ? "—" : formatBDT(summary.refundedAmount)}
          </p>
          <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
            {summary.refundedCount} refunded
          </p>
        </div>
      </div>

      <TableToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by Transaction ID, Order ID, buyer, or seller..."
        statusOptions={statusOptions}
        activeStatus={statusFilter}
        onStatusChange={setStatusFilter}
        shownCount={filteredTransactions.length}
        totalCount={transactions.length}
        onExportCsv={
          filteredTransactions.length > 0 ? handleExportCsv : undefined
        }
      />

      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center rounded-xl border border-border bg-card">
          <Loader2 className="size-5 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div
          data-animate-enter
          className="overflow-hidden rounded-xl border border-border bg-card"
        >
          {filteredTransactions.length === 0 ? (
            <TableEmptyState
              icon={<Receipt className="size-5" />}
              title={
                isFiltered ? "No matching transactions" : "No transactions yet"
              }
              description={
                isFiltered
                  ? "No payment records match your search or status filter."
                  : "Completed and attempted payments will appear here."
              }
              isFiltered={isFiltered}
              onResetFilters={() => {
                setSearch("");
                setStatusFilter("all");
              }}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] text-sm">
                <thead className="border-b border-border bg-muted/50 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2.5">Transaction ID</th>
                    <th className="px-4 py-2.5">Order ID</th>
                    <th className="px-4 py-2.5">Buyer</th>
                    <th className="px-4 py-2.5">Seller</th>
                    <th className="px-4 py-2.5 text-right">Amount</th>
                    <th className="px-4 py-2.5">Method</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredTransactions.map((tx) => {
                    const meta = resolveTxMeta(tx);
                    const txShort =
                      tx.transactionId.length > 18
                        ? `${tx.transactionId.slice(0, 10)}…${tx.transactionId.slice(-6)}`
                        : tx.transactionId;

                    return (
                      <tr
                        key={tx._id}
                        className="transition-colors hover:bg-muted/40"
                      >
                        <td
                          title={tx.transactionId}
                          className="whitespace-nowrap px-4 py-3 font-mono text-xs text-foreground"
                        >
                          {txShort}
                        </td>
                        <td
                          title={meta.orderIdStr || undefined}
                          className="whitespace-nowrap px-4 py-3 font-mono text-xs text-muted-foreground"
                        >
                          {meta.orderIdStr
                            ? `#${meta.orderIdStr.slice(-8).toUpperCase()}`
                            : "—"}
                        </td>
                        <td className="px-4 py-3">
                          <p className="max-w-[150px] truncate text-xs font-medium text-foreground">
                            {meta.buyerName}
                          </p>
                          {meta.buyerEmail && (
                            <p className="max-w-[150px] truncate text-[11px] text-muted-foreground">
                              {meta.buyerEmail}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <p className="max-w-[150px] truncate text-xs font-medium text-foreground">
                            {meta.sellerName}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right text-xs font-semibold tabular-nums text-foreground">
                          {formatBDT(tx.amount)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                          <p className="font-medium text-foreground">
                            {meta.methodLabel}
                          </p>
                          {tx.cardType && (
                            <p className="text-[11px] text-muted-foreground">
                              {tx.cardType}
                            </p>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <StatusBadge status={meta.normalizedStatus} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs tabular-nums text-muted-foreground">
                          {formatDate(tx.paidAt || tx.createdAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function AdminTransactionsPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminTransactionsContent />
    </ProtectedRoute>
  );
}
