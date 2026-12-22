"use client";

import { BodloFeaturedListings } from "@/components/home/BodloFeaturedListings";
import { BodloHero } from "@/components/home/BodloHero";
import { HowBodloWorks } from "@/components/home/HowBodloWorks";
import { LiveCategoryStrip } from "@/components/home/LiveCategoryStrip";
import { PopularCategories } from "@/components/home/PopularCategories";
import { SellerCTA } from "@/components/home/SellerCTA";
import { Testimonials } from "@/components/home/Testimonials";
import { WhyChooseBodlo } from "@/components/home/WhyChooseBodlo";

export default function HomePage() {
  return (
    <div className="flex flex-col">
      {/* 1. Hero Section (rendered directly below BodloNavbar from RootLayout) */}
      <BodloHero />

      {/* Live Category Strip */}
      <LiveCategoryStrip />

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
      <SellerCTA />
    </div>
  );
}
