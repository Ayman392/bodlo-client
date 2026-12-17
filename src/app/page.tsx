"use client";

import {
  ArrowRight,
  BellRing,
  CheckCircle2,
  MessageCircle,
  Search,
  ShieldCheck,
  Star,
  Store,
  Tag,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import {
  ListingCard,
  ListingCardSkeleton,
} from "@/components/listings/ListingCard";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";
import type { CategoryItem, ListingItem } from "@/types/marketplace";

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Browse & Chat Live",
    description:
      "Search verified pre-owned listings by category, condition, location, and budget, or chat directly with sellers.",
  },
  {
    step: "02",
    title: "Pay Securely via Stripe",
    description:
      "Checkout with server-verified Stripe payments. Items are reserved and marked sold immediately on confirmation.",
  },
  {
    step: "03",
    title: "Confirm Delivery & Review",
    description:
      "Track shipment updates, download official Bodlo PDF receipts, confirm delivery, and rate verified sellers.",
  },
];

const WHY_BODLO = [
  {
    icon: ShieldCheck,
    title: "Approved Sellers & Moderation",
    description:
      "Every seller is reviewed by Bodlo admins before publishing listings, keeping the marketplace clean and trustworthy.",
  },
  {
    icon: Tag,
    title: "Server-Verified Pricing",
    description:
      "Order totals and Stripe Checkout sessions are verified strictly on the server so prices can never be tampered with.",
  },
  {
    icon: BellRing,
    title: "Automatic Price-Drop Alerts",
    description:
      "Save items to your wishlist and receive instant in-app and email alerts whenever a seller lowers the price.",
  },
  {
    icon: MessageCircle,
    title: "Real-Time Buyer–Seller Chat",
    description:
      "Ask questions and coordinate handoff details instantly with Pusher-powered real-time messaging.",
  },
];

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
  const router = useRouter();
  const [heroSearch, setHeroSearch] = useState("");
  const [featuredListings, setFeaturedListings] = useState<ListingItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loadingListings, setLoadingListings] = useState(true);
  const [loadingCategories, setLoadingCategories] = useState(true);

  useEffect(() => {
    let cancelled = false;

    apiFetch<ListingItem[]>("/api/listings", {
      query: { featured: true, limit: 6 },
    })
      .then(async (res) => {
        if (cancelled) return;
        if (res.data && res.data.length > 0) {
          setFeaturedListings(res.data);
        } else {
          const fallback = await apiFetch<ListingItem[]>("/api/listings", {
            query: { sort: "newest", limit: 6 },
          });
          if (!cancelled) setFeaturedListings(fallback.data ?? []);
        }
      })
      .catch(() => {
        if (!cancelled) setFeaturedListings([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingListings(false);
      });

    apiFetch<CategoryItem[]>("/api/categories")
      .then((res) => {
        if (!cancelled) setCategories((res.data ?? []).slice(0, 8));
      })
      .catch(() => {
        if (!cancelled) setCategories([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingCategories(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleHeroSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = heroSearch.trim();
    router.push(q ? `/listings?search=${encodeURIComponent(q)}` : "/listings");
  };

  return (
    <div className="flex flex-col">
      {/* 1. Hero Section */}
      <section className="border-b bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
              <CheckCircle2 className="h-3.5 w-3.5 text-foreground" />
              Verified Community Pre-Owned Marketplace
            </span>
            <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
              Buy &amp; Sell Pre-Owned Goods with Confidence on Bodlo
            </h1>
            <p className="mt-4 text-base text-muted-foreground sm:text-lg">
              Discover quality second-hand electronics, furniture, books, and
              more from approved community sellers — backed by Stripe Checkout,
              live chat, and AI shopping help.
            </p>

            <form
              onSubmit={handleHeroSearch}
              className="mx-auto mt-8 flex max-w-xl flex-col gap-2 sm:flex-row"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="search"
                  value={heroSearch}
                  onChange={(e) => setHeroSearch(e.target.value)}
                  placeholder="Try 'iPhone', 'wooden desk', 'camera'..."
                  className="h-11 w-full rounded-xl border bg-background pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <Button type="submit" size="lg" className="h-11 rounded-xl px-6">
                Search Bodlo
              </Button>
            </form>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link href="/listings">
                <Button variant="outline">
                  Explore All Listings
                  <ArrowRight className="ml-1.5 h-4 w-4" />
                </Button>
              </Link>
              <Link href="/register">
                <Button variant="ghost">
                  <Store className="mr-1.5 h-4 w-4" />
                  Become a Seller
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Featured Listings */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">
              Featured Listings
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Hand-picked and popular pre-owned finds available right now.
            </p>
          </div>
          <Link
            href="/listings"
            className="inline-flex items-center gap-1 text-sm font-medium hover:underline"
          >
            View all
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loadingListings ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <ListingCardSkeleton key={idx} />
            ))}
          </div>
        ) : featuredListings.length === 0 ? (
          <div className="rounded-xl border border-dashed p-12 text-center text-sm text-muted-foreground">
            No approved listings are live yet. Check back soon or apply to
            publish the first item on Bodlo!
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredListings.map((item) => (
              <ListingCard key={item._id} listing={item} />
            ))}
          </div>
        )}
      </section>

      {/* 3. Popular Categories */}
      <section className="border-y bg-muted/20">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">
                Popular Categories
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Jump straight into the pre-owned categories you care about.
              </p>
            </div>
            <Link
              href="/categories"
              className="inline-flex items-center gap-1 text-sm font-medium hover:underline"
            >
              All categories
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loadingCategories ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-28 animate-pulse rounded-xl border bg-muted"
                />
              ))}
            </div>
          ) : categories.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Categories will appear here once added by a Bodlo administrator.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {categories.map((cat) => (
                <Link
                  key={cat._id}
                  href={`/categories/${cat._id}`}
                  className="group flex flex-col justify-between rounded-xl border bg-card p-5 transition-all hover:shadow-sm"
                >
                  <div className="flex items-center gap-3">
                    {cat.image ? (
                      <img
                        src={cat.image}
                        alt={cat.name}
                        className="h-10 w-10 rounded-lg object-cover"
                      />
                    ) : (
                      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-sm font-bold">
                        {cat.name.charAt(0).toUpperCase()}
                      </span>
                    )}
                    <span className="font-semibold group-hover:underline">
                      {cat.name}
                    </span>
                  </div>
                  {cat.description && (
                    <p className="mt-3 line-clamp-2 text-xs text-muted-foreground">
                      {cat.description}
                    </p>
                  )}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4. How Bodlo Works */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <h2 className="text-2xl font-bold tracking-tight">How Bodlo Works</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Three simple steps from discovery to delivery.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {HOW_IT_WORKS.map((item) => (
            <div key={item.step} className="rounded-xl border bg-card p-6">
              <span className="text-xs font-bold tracking-widest text-muted-foreground">
                STEP {item.step}
              </span>
              <h3 className="mt-2 text-lg font-semibold">{item.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Why Choose Bodlo */}
      <section className="border-y bg-muted/20">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-10 text-center">
            <h2 className="text-2xl font-bold tracking-tight">
              Why Choose Bodlo
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Built for safety, transparency, and real community value.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_BODLO.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="rounded-xl border bg-card p-5"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-semibold">{feature.title}</h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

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
