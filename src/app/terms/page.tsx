import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Terms of Service",
  description: "Read the rules and terms for buying and selling on Bodlo.",
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-14 sm:px-6 lg:px-8">
      <div className="space-y-3">
        <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          Legal
        </span>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Terms of Service
        </h1>
        <p className="text-sm text-muted-foreground">
          Last updated: December 2026
        </p>
      </div>

      <div className="space-y-6 rounded-xl border border-border bg-card p-6 text-sm leading-relaxed text-muted-foreground sm:p-8">
        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            1. Marketplace Accounts &amp; Verification
          </h2>
          <p>
            You must provide accurate account information when registering on
            Bodlo. Sellers must submit a verification application and receive
            admin approval before publishing listings.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            2. Listings &amp; Prohibited Items
          </h2>
          <p>
            All pre-owned items must be accurately described with honest
            condition ratings and real photos. Listings are subject to admin
            moderation, and counterfeit, stolen, or illegal items are strictly
            prohibited.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            3. Payments &amp; Orders
          </h2>
          <p>
            All online payments are processed in BDT and verified server-side
            through SSLCommerz. Order amounts are locked from the database at
            checkout. Refunds and cancellations are handled by administrators
            where eligible.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            4. Reviews &amp; Community Conduct
          </h2>
          <p>
            Reviews may only be submitted by the buyer after an order is marked
            delivered, with one verified review per order. Abusive messages,
            spam, or fraudulent activity may result in account suspension.
          </p>
        </section>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href="/">
          <Button variant="outline">Back to Home</Button>
        </Link>
        <Link href="/contact">
          <Button className="bg-[#1b7a53] text-white hover:bg-[#145e40]">
            Contact Support
          </Button>
        </Link>
      </div>
    </div>
  );
}
