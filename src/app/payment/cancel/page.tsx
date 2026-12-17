import { XCircle } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function PaymentCancelPage() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <XCircle className="h-12 w-12 text-muted-foreground" />
      <h1 className="mt-4 text-2xl font-bold">Checkout Cancelled</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Your Stripe checkout was cancelled and no payment was charged. You can
        retry checkout anytime from your orders dashboard.
      </p>
      <div className="mt-6 flex gap-3">
        <Link href="/dashboard/user?tab=orders">
          <Button>View My Orders</Button>
        </Link>
        <Link href="/listings">
          <Button variant="outline">Continue Browsing</Button>
        </Link>
      </div>
    </div>
  );
}
