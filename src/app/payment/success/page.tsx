"use client";

import {
  CheckCircle2,
  Loader2,
  Printer,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { paymentsApi } from "@/lib/api";
import { formatBDT, formatDate } from "@/lib/format";
import type { Receipt } from "@/types/marketplace";

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const tranId = searchParams.get("tranId") || searchParams.get("tran_id");
  const orderId = searchParams.get("orderId");

  const [status, setStatus] = useState<"loading" | "success" | "error">(
    "loading"
  );
  const [message, setMessage] = useState(
    "Loading your verified SSLCommerz receipt..."
  );
  const [receipt, setReceipt] = useState<Receipt | null>(null);

  useEffect(() => {
    if (!tranId) {
      setStatus("error");
      setMessage(
        "Missing transaction ID. Please open your order from My Orders to view your receipt."
      );
      return;
    }

    let cancelled = false;

    paymentsApi
      .getReceipt(tranId)
      .then((res) => {
        if (cancelled) return;
        setReceipt(res.data);
        setStatus("success");
        setMessage("Your payment has been verified by SSLCommerz and Bodlo.");
      })
      .catch((err) => {
        if (cancelled) return;
        setStatus("error");
        setMessage(
          err instanceof Error
            ? err.message
            : "Could not load your payment receipt. Make sure you are signed in with the buyer account."
        );
      });

    return () => {
      cancelled = true;
    };
  }, [tranId, orderId]);

  return (
    <div className="mx-auto flex min-h-[72vh] max-w-2xl flex-col items-center justify-center px-4 py-12">
      {status === "loading" && (
        <div className="w-full rounded-2xl border border-[#1b7a53]/20 bg-[#fbfdfb] p-10 text-center shadow-xs dark:border-[#1b7a53]/30 dark:bg-[#111e18]">
          <Loader2 className="mx-auto h-10 w-10 animate-spin text-[#1b7a53]" />
          <h1 className="mt-4 text-xl font-bold text-zinc-900 dark:text-white">
            Verifying Payment Receipt
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">{message}</p>
        </div>
      )}

      {status === "error" && (
        <div className="w-full max-w-lg rounded-2xl border border-rose-500/25 bg-[#fbfdfb] p-8 text-center shadow-xs dark:bg-[#111e18]">
          <XCircle className="mx-auto h-12 w-12 text-rose-500" />
          <h1 className="mt-4 text-2xl font-bold text-zinc-900 dark:text-white">
            Receipt Unavailable
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">{message}</p>
          {tranId && (
            <p className="mt-3 rounded-lg bg-zinc-100 px-3 py-1.5 font-mono text-xs text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
              Tran ID: {tranId}
            </p>
          )}
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/dashboard/user/orders">
              <Button className="bg-[#1b7a53] text-white hover:bg-[#145e40]">
                View My Orders
              </Button>
            </Link>
            <Link href="/listings">
              <Button variant="outline">Browse Listings</Button>
            </Link>
          </div>
        </div>
      )}

      {status === "success" && receipt && (
        <div className="w-full overflow-hidden rounded-2xl border border-[#1b7a53]/25 bg-[#fbfdfb] shadow-lg print:border-zinc-300 print:shadow-none dark:border-[#1b7a53]/35 dark:bg-[#111e18]">
          {/* Header */}
          <div className="border-b border-[#1b7a53]/15 bg-[#e8f3ee]/80 px-6 py-6 text-center dark:border-[#1b7a53]/25 dark:bg-[#1b7a53]/20">
            <CheckCircle2 className="mx-auto h-11 w-11 text-[#1b7a53] dark:text-emerald-400" />
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
              Payment Confirmed
            </h1>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
              Bodlo Marketplace Official Receipt
            </p>
          </div>

          {/* Receipt Body */}
          <div className="space-y-6 p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1b7a53]/15 bg-[#f4f8f5] px-4 py-3 dark:border-[#1b7a53]/25 dark:bg-[#0b1410]">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Amount Paid (BDT)
                </p>
                <p className="text-2xl font-bold text-[#1b7a53] dark:text-emerald-400">
                  {formatBDT(receipt.amount)}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold uppercase text-emerald-700 dark:text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                {receipt.status === "succeeded" ? "paid" : receipt.status}
              </span>
            </div>

            {/* Transaction Grid */}
            <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div className="rounded-xl border border-[#1b7a53]/10 p-3 dark:border-[#1b7a53]/20">
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                  Receipt Number
                </p>
                <p className="mt-0.5 font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  {receipt.receiptNumber}
                </p>
              </div>
              <div className="rounded-xl border border-[#1b7a53]/10 p-3 dark:border-[#1b7a53]/20">
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                  Transaction ID
                </p>
                <p className="mt-0.5 font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  {receipt.transactionId}
                </p>
              </div>
              <div className="rounded-xl border border-[#1b7a53]/10 p-3 dark:border-[#1b7a53]/20">
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                  Payment Method
                </p>
                <p className="mt-0.5 text-xs font-semibold uppercase text-zinc-900 dark:text-zinc-100">
                  {receipt.cardType || receipt.provider || "SSLCommerz"}
                </p>
              </div>
              <div className="rounded-xl border border-[#1b7a53]/10 p-3 dark:border-[#1b7a53]/20">
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                  Paid At
                </p>
                <p className="mt-0.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  {formatDate(receipt.paidAt, true)}
                </p>
              </div>
              {receipt.bankTranId && (
                <div className="rounded-xl border border-[#1b7a53]/10 p-3 sm:col-span-2 dark:border-[#1b7a53]/20">
                  <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                    Bank Transaction Reference
                  </p>
                  <p className="mt-0.5 font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    {receipt.bankTranId}
                  </p>
                </div>
              )}
            </div>

            {/* Item Summary */}
            {receipt.listing && (
              <div className="rounded-xl border border-[#1b7a53]/15 p-4 dark:border-[#1b7a53]/25">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#1b7a53] dark:text-emerald-400">
                  Purchased Item
                </p>
                <p className="mt-1 text-sm font-semibold text-zinc-900 dark:text-white">
                  {receipt.listing.title}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {receipt.listing.condition && (
                    <span className="capitalize">
                      {receipt.listing.condition}
                    </span>
                  )}
                  {receipt.listing.condition && receipt.listing.location
                    ? " • "
                    : ""}
                  {receipt.listing.location || ""}
                </p>
              </div>
            )}

            {/* Buyer & Seller */}
            <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
              <div className="rounded-xl border border-[#1b7a53]/10 p-4 dark:border-[#1b7a53]/20">
                <p className="font-semibold uppercase tracking-wide text-muted-foreground">
                  Buyer Details
                </p>
                <p className="mt-1.5 text-sm font-semibold text-zinc-900 dark:text-white">
                  {receipt.buyer?.name || "Bodlo Buyer"}
                </p>
                {receipt.buyer?.email && (
                  <p className="text-muted-foreground">{receipt.buyer.email}</p>
                )}
                {receipt.buyer?.phone && (
                  <p className="text-muted-foreground">{receipt.buyer.phone}</p>
                )}
                {receipt.order?.shippingAddress && (
                  <p className="mt-1 text-zinc-600 dark:text-zinc-300">
                    {receipt.order.shippingAddress}
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-[#1b7a53]/10 p-4 dark:border-[#1b7a53]/20">
                <p className="font-semibold uppercase tracking-wide text-muted-foreground">
                  Seller Details
                </p>
                <p className="mt-1.5 text-sm font-semibold text-zinc-900 dark:text-white">
                  {receipt.seller?.businessName ||
                    receipt.seller?.name ||
                    "Verified Seller"}
                </p>
                {receipt.seller?.email && (
                  <p className="text-muted-foreground">{receipt.seller.email}</p>
                )}
                {receipt.seller?.phone && (
                  <p className="text-muted-foreground">{receipt.seller.phone}</p>
                )}
                {receipt.seller?.location && (
                  <p className="mt-1 text-zinc-600 dark:text-zinc-300">
                    {receipt.seller.location}
                  </p>
                )}
              </div>
            </div>

            {/* Action Buttons (hidden when printing) */}
            <div className="flex flex-wrap items-center justify-center gap-3 border-t border-[#1b7a53]/15 pt-5 print:hidden dark:border-[#1b7a53]/25">
              <Button
                type="button"
                variant="outline"
                onClick={() => window.print()}
                className="border-[#1b7a53]/30 hover:border-[#1b7a53] hover:text-[#1b7a53]"
              >
                <Printer className="mr-1.5 h-4 w-4" />
                Print / Save PDF Receipt
              </Button>
              <Link href="/dashboard/user/orders">
                <Button className="bg-[#1b7a53] text-white hover:bg-[#145e40]">
                  View My Orders
                </Button>
              </Link>
              <Link href="/listings">
                <Button variant="ghost">Browse More</Button>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#1b7a53]" />
        </div>
      }
    >
      <PaymentSuccessContent />
    </Suspense>
  );
}
