"use client";

import { Star } from "lucide-react";
import Link from "next/link";
import { BodloFeaturedListings } from "@/components/home/BodloFeaturedListings";
import { BodloHero } from "@/components/home/BodloHero";
import { HowBodloWorks } from "@/components/home/HowBodloWorks";
import { PopularCategories } from "@/components/home/PopularCategories";
import { WhyChooseBodlo } from "@/components/home/WhyChooseBodlo";
import { Button } from "@/components/ui/button";

const TESTIMONIALS = [
  {
    name: "Nadia Karim",
    role: "Verified Buyer",
    quote:
      "Bought a like-new mechanical keyboard and got a price-drop alert the exact morning the seller discounted it. Smooth Stripe checkout and instant PDF receipt!",
  },
  {
    name: "Tanvir Ahmed",
    role: "Approved Seller",
    quote:
      "The Bodlo seller dashboard makes tracking listings, monthly revenue, and shipments effortless. Buyers love chatting directly before purchasing.",
  },
  {
    name: "Farhana Islam",
    role: "Community Member",
    quote:
      "Bodlo Assistant helped me find a pre-owned study desk under my budget in seconds using live listings. Easily my favorite local marketplace.",
  },
];

export default function HomePage() {
  return (
    <div className="flex flex-col">
      {/* 1. Hero Section (rendered directly below BodloNavbar from RootLayout) */}
      <BodloHero />

      {/* 2. Featured Listings */}
      <BodloFeaturedListings />

      {/* 3. How Bodlo Works */}
      <HowBodloWorks />

      {/* 4. Popular Categories */}
      <PopularCategories />

      {/* 5. Why Choose Bodlo */}
      <WhyChooseBodlo />

      {/* 6. Testimonials */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <h2 className="text-2xl font-bold tracking-tight">
            Trusted by Our Community
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Hear what buyers and approved sellers say about Bodlo.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {TESTIMONIALS.map((t) => (
            <div key={t.name} className="rounded-xl border bg-card p-6">
              <div className="flex items-center gap-0.5 text-amber-500">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-current" />
                ))}
              </div>
              <p className="mt-3 text-sm text-muted-foreground">
                &ldquo;{t.quote}&rdquo;
              </p>
              <div className="mt-4 border-t pt-3">
                <p className="text-sm font-semibold">{t.name}</p>
                <p className="text-xs text-muted-foreground">{t.role}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 7. Seller CTA */}
      <section className="mx-auto w-full max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-foreground px-6 py-12 text-center text-background sm:px-12">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Turn Your Pre-Owned Goods Into Cash on Bodlo
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm opacity-85">
            Apply to become a verified Bodlo seller, reach local buyers, track
            monthly sales analytics, and get paid securely through Stripe.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link href="/dashboard/user?tab=become-seller">
              <Button variant="secondary" size="lg">
                Apply to Become a Seller
              </Button>
            </Link>
            <Link href="/listings">
              <Button
                variant="outline"
                size="lg"
                className="border-background/30 bg-transparent text-background hover:bg-background/10 hover:text-background"
              >
                Browse Marketplace
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
