"use client";

import { AlertTriangle, Loader2, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";

function getFailureDescription(reason: string | null): string {
  switch (reason) {
    case "refund_required":
      return "Your payment went through, but the order was cancelled or the listing was already sold right before confirmation. Please do not pay again — your transaction has been flagged for a manual refund.";
    case "missing_params":
      return "SSLCommerz did not return the required payment verification parameters. No funds were confirmed for this order.";
    case "verification_failed":
      return "We could not verify this transaction with SSLCommerz. No funds were confirmed on Bodlo.";
    default:
      return "Your SSLCommerz payment could not be completed. No charge was confirmed on your order.";
  }
}

function PaymentFailContent() {
  const searchParams = useSearchParams();
  const tranId = searchParams.get("tranId") || searchParams.get("tran_id");
  const orderId = searchParams.get("orderId");
  const reason = searchParams.get("reason");
  const isRefundRequired = reason === "refund_required";

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <div
        className={`w-full rounded-2xl border bg-[#fbfdfb] p-8 shadow-xs dark:bg-[#111e18] ${
          isRefundRequired ? "border-amber-500/35" : "border-rose-500/25"
        }`}
      >
        {isRefundRequired ? (
          <RotateCcw className="mx-auto h-12 w-12 text-amber-500" />
        ) : (
          <AlertTriangle className="mx-auto h-12 w-12 text-rose-500" />
        )}
        <h1 className="mt-4 text-2xl font-bold text-zinc-900 dark:text-white">
          {isRefundRequired
            ? "Payment Received — Refund Queued"
            : "Payment Failed"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {getFailureDescription(reason)}
        </p>

        {(tranId || orderId) && (
          <div className="mt-4 space-y-1 rounded-lg bg-zinc-100 px-3 py-2 font-mono text-xs text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
            {tranId && <p className="break-all">Tran ID: {tranId}</p>}
            {orderId && <p className="break-all">Order ID: {orderId}</p>}
          </div>
        )}

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/dashboard/user?tab=orders">
            <Button className="bg-[#1b7a53] text-white hover:bg-[#145e40]">
              {isRefundRequired ? "View My Orders" : "Retry from My Orders"}
            </Button>
          </Link>
          {isRefundRequired ? (
            <Link href="/contact">
              <Button variant="outline">Contact Support</Button>
            </Link>
          ) : (
            <Link href="/listings">
              <Button variant="outline">Back to Listings</Button>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PaymentFailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#1b7a53]" />
        </div>
      }
    >
      <PaymentFailContent />
    </Suspense>
  );
}
