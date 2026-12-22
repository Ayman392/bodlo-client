"use client";

import { CheckCircle2, Download, Loader2, XCircle } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";
import { downloadBodloOrderReceipt } from "@/lib/invoice";
import { formatTaka } from "@/lib/utils";
import type { OrderItem, PaymentRecord } from "@/types/marketplace";

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const orderId = searchParams.get("orderId");

  const [status, setStatus] = useState<"verifying" | "success" | "error">(
    "verifying"
  );
  const [message, setMessage] = useState(
    "Verifying your Stripe payment with Bodlo..."
  );
  const [order, setOrder] = useState<OrderItem | null>(null);

  useEffect(() => {
    if (!sessionId) {
      setStatus("error");
      setMessage("Missing Stripe checkout session ID.");
      return;
    }

    let cancelled = false;

    apiFetch<{ order: OrderItem; payment: PaymentRecord }>(
      "/api/payments/verify-session",
      {
        method: "POST",
        auth: true,
        body: { sessionId },
      }
    )
      .then(async (res) => {
        if (cancelled) return;
        const verifiedOrderId = res.data?.order?._id || orderId;
        if (verifiedOrderId) {
          const fullOrder = await apiFetch<OrderItem>(
            `/api/orders/${verifiedOrderId}`,
            { auth: true }
          ).catch(() => null);
          if (!cancelled) {
            setOrder(fullOrder?.data ?? res.data.order);
          }
        }
        if (!cancelled) {
          setStatus("success");
          setMessage(
            res.message || "Payment verified and your Bodlo order is confirmed!"
          );
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setStatus("error");
          setMessage(
            err instanceof Error
              ? err.message
              : "Could not verify payment status."
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [sessionId, orderId]);

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <div className="w-full rounded-2xl border bg-card p-8 shadow-sm">
        {status === "verifying" && (
          <>
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-muted-foreground" />
            <h1 className="mt-4 text-xl font-bold">Verifying Payment</h1>
            <p className="mt-2 text-sm text-muted-foreground">{message}</p>
          </>
        )}

        {status === "success" && (
          <>
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
            <h1 className="mt-4 text-2xl font-bold">Payment Confirmed!</h1>
            <p className="mt-2 text-sm text-muted-foreground">{message}</p>
            {order && (
              <div className="mt-5 rounded-xl border bg-muted/40 p-4 text-left text-xs space-y-1">
                <p>
                  <strong>Order ID:</strong> {order._id}
                </p>
                <p>
                  <strong>Amount Paid:</strong> {formatTaka(order.amount)}
                </p>
                <p>
                  <strong>Status:</strong> {order.status.toUpperCase()}
                </p>
              </div>
            )}
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {order && (
                <Button
                  variant="outline"
                  onClick={() => downloadBodloOrderReceipt(order)}
                >
                  <Download className="mr-1.5 h-4 w-4" />
                  Download PDF Receipt
                </Button>
              )}
              <Link href="/dashboard/user?tab=orders">
                <Button>View My Orders</Button>
              </Link>
            </div>
          </>
        )}

        {status === "error" && (
          <>
            <XCircle className="mx-auto h-12 w-12 text-destructive" />
            <h1 className="mt-4 text-2xl font-bold">Verification Issue</h1>
            <p className="mt-2 text-sm text-muted-foreground">{message}</p>
            <div className="mt-6 flex justify-center gap-3">
              <Link href="/dashboard/user?tab=orders">
                <Button>Check My Orders</Button>
              </Link>
              <Link href="/listings">
                <Button variant="outline">Browse Listings</Button>
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <PaymentSuccessContent />
    </Suspense>
  );
}
