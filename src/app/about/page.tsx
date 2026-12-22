import { CheckCircle2, Recycle, ShieldCheck, Users } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "About Us",
  description:
    "Learn how Bodlo builds a safer, more sustainable community marketplace for pre-owned goods.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 space-y-12">
      <div className="space-y-4">
        <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          About Bodlo
        </span>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Giving Quality Pre-Owned Goods a Second Life in Your Community
        </h1>
        <p className="text-base leading-relaxed text-muted-foreground">
          Bodlo is a role-based community buy-and-sell marketplace built to make
          second-hand commerce safe, transparent, and effortless. Every seller
          goes through admin verification, every payment is verified server-side
          through SSLCommerz, and every buyer can track shipments, chat in real
          time, and download official Bodlo PDF receipts.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
        <div className="rounded-xl border bg-card p-6">
          <ShieldCheck className="h-6 w-6" />
          <h2 className="mt-3 font-semibold">Trust First</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Strict role-based access control, verified seller applications, and
            moderated listings keep Bodlo safe for everyone.
          </p>
        </div>

        <div className="rounded-xl border bg-card p-6">
          <Recycle className="h-6 w-6" />
          <h2 className="mt-3 font-semibold">Circular Commerce</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Extending the lifecycle of electronics, furniture, and essentials
            reduces waste while saving buyers money.
          </p>
        </div>

        <div className="rounded-xl border bg-card p-6">
          <Users className="h-6 w-6" />
          <h2 className="mt-3 font-semibold">Community Powered</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Direct buyer–seller chat, wishlist price-drop alerts, and verified
            delivery reviews foster lasting trust.
          </p>
        </div>
      </div>

      <div className="rounded-2xl border bg-muted/30 p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <CheckCircle2 className="h-5 w-5" />
            Ready to explore Bodlo?
          </h2>
          <p className="text-sm text-muted-foreground">
            Browse verified pre-owned listings or apply to open your seller
            storefront today.
          </p>
        </div>
        <div className="flex gap-3">
          <Link href="/listings">
            <Button>Browse Listings</Button>
          </Link>
          <Link href="/register">
            <Button variant="outline">Join Bodlo</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
