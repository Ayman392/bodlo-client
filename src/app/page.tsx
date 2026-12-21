"use client";

import Link from "next/link";
import { BodloFeaturedListings } from "@/components/home/BodloFeaturedListings";
import { BodloHero } from "@/components/home/BodloHero";
import { HowBodloWorks } from "@/components/home/HowBodloWorks";
import { PopularCategories } from "@/components/home/PopularCategories";
import { Testimonials } from "@/components/home/Testimonials";
import { WhyChooseBodlo } from "@/components/home/WhyChooseBodlo";
import { Button } from "@/components/ui/button";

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
      <Testimonials />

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
