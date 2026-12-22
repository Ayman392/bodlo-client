"use client";

import * as React from "react";
import { Star, BadgeCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export type BodloTestimonial = {
  id: string;
  quote: string;
  name: string;
  initials: string;
  role: "Verified Buyer" | "Verified Seller";
  location: string;
  rating: number;
  item?: string;
  avatarBg: string;
};

const DEFAULT_TESTIMONIALS: BodloTestimonial[] = [
  {
    id: "1",
    quote:
      "Bought a Samsung Galaxy Watch 6 Classic and the condition matched the listing photos completely. SSLCommerz checkout felt way safer than sending money in random groups.",
    name: "Rafiq Hasan",
    initials: "RH",
    role: "Verified Buyer",
    location: "Dhaka",
    rating: 5,
    item: "Samsung Galaxy Watch 6",
    avatarBg: "bg-[#1b7a53]",
  },
  {
    id: "2",
    quote:
      "Once my seller application was approved, listing my old MacBook was super smooth. I got three serious messages the same day and closed the sale fast.",
    name: "Nusrat Jahan",
    initials: "NJ",
    role: "Verified Seller",
    location: "Chattogram",
    rating: 5,
    item: "MacBook Air M1",
    avatarBg: "bg-emerald-600",
  },
  {
    id: "3",
    quote:
      "The Bodlo Assistant actually saved me time. I asked for a study desk under my budget in Mirpur and it pointed me right to the best matching listings.",
    name: "Tanvir Ahmed",
    initials: "TA",
    role: "Verified Buyer",
    location: "Mirpur, Dhaka",
    rating: 5,
    item: "Wooden Study Desk",
    avatarBg: "bg-violet-600",
  },
  {
    id: "4",
    quote:
      "Admin moderation makes a huge difference. You don't have to wade through spam posts or fake prices like on social media marketplaces.",
    name: "Farhana Akter",
    initials: "FA",
    role: "Verified Buyer",
    location: "Sylhet",
    rating: 5,
    item: "University Textbooks",
    avatarBg: "bg-rose-600",
  },
  {
    id: "5",
    quote:
      "Having my sales, pending shipments, and payment history all in one Seller Dashboard makes selling pre-owned gear feel genuinely organized.",
    name: "Mehedi Karim",
    initials: "MK",
    role: "Verified Seller",
    location: "Uttara, Dhaka",
    rating: 5,
    item: "Sony WH-1000XM4",
    avatarBg: "bg-amber-600",
  },
  {
    id: "6",
    quote:
      "Picked up a commuter bike at half the retail price. Being able to chat directly with the seller before paying gave me total peace of mind.",
    name: "Sadia Islam",
    initials: "SI",
    role: "Verified Buyer",
    location: "Rajshahi",
    rating: 5,
    item: "Hybrid Commuter Bike",
    avatarBg: "bg-cyan-600",
  },
  {
    id: "7",
    quote:
      "Every listing being reviewed before going live keeps the community trustworthy. I've sold four items here without a single flaky buyer.",
    name: "Arifur Rahman",
    initials: "AR",
    role: "Verified Seller",
    location: "Dhanmondi, Dhaka",
    rating: 5,
    item: "Mechanical Keyboard",
    avatarBg: "bg-indigo-600",
  },
  {
    id: "8",
    quote:
      "Order tracking from confirmed to delivered is clear, and downloading the payment receipt right after checkout is a really nice touch.",
    name: "Tasnim Chowdhury",
    initials: "TC",
    role: "Verified Buyer",
    location: "Khulna",
    rating: 5,
    item: "Kindle Paperwhite",
    avatarBg: "bg-teal-600",
  },
  {
    id: "9",
    quote:
      "My go-to place for second-hand electronics now. Clean design, real reviews from delivered orders, and zero guesswork on pricing.",
    name: "Imran Hossain",
    initials: "IH",
    role: "Verified Buyer",
    location: "Banani, Dhaka",
    rating: 5,
    item: "iPhone 13 (128GB)",
    avatarBg: "bg-sky-600",
  },
];

const MARQUEE_STYLES = `
@keyframes bodlo-marquee-up {
  0% { transform: translateY(0%); }
  100% { transform: translateY(-50%); }
}
.bodlo-marquee-col {
  animation: bodlo-marquee-up var(--marquee-duration, 32s) linear infinite;
}
.bodlo-marquee-wrap:hover .bodlo-marquee-col {
  animation-play-state: paused;
}
@media (prefers-reduced-motion: reduce) {
  .bodlo-marquee-col {
    animation: none;
  }
}
`;

function TestimonialColumn({
  items,
  duration,
  className,
}: {
  items: BodloTestimonial[];
  duration: string;
  className?: string;
}) {
  return (
    <div className={cn("bodlo-marquee-wrap overflow-hidden", className)}>
      <div
        className="bodlo-marquee-col flex flex-col gap-5 pb-5"
        style={{ ["--marquee-duration" as string]: duration }}
      >
        {/* Duplicate list for seamless infinite loop */}
        {[...items, ...items].map((testimonial, idx) => (
          <TestimonialCard
            key={`${testimonial.id}-${idx}`}
            testimonial={testimonial}
          />
        ))}
      </div>
    </div>
  );
}

function TestimonialCard({
  testimonial,
  className,
}: {
  testimonial: BodloTestimonial;
  className?: string;
}) {
  const { quote, name, initials, role, location, rating, item, avatarBg } =
    testimonial;

  return (
    <figure
      className={cn(
        "w-full max-w-xs rounded-2xl border border-[#1b7a53]/15 bg-[#fbfdfb] p-6 shadow-sm transition-shadow duration-300 hover:shadow-md dark:border-[#1b7a53]/25 dark:bg-[#111e18]",
        className
      )}
    >
      {/* Stars + Item Tag */}
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-0.5 text-amber-400">
          {Array.from({ length: rating }).map((_, i) => (
            <Star key={i} className="size-3.5 fill-amber-400" />
          ))}
        </div>
        {item && (
          <span className="truncate rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
            {item}
          </span>
        )}
      </div>

      <blockquote className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
        &ldquo;{quote}&rdquo;
      </blockquote>

      <figcaption className="mt-5 flex items-center gap-3">
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white",
            avatarBg
          )}
        >
          {initials}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <cite className="truncate text-sm font-semibold not-italic text-zinc-900 dark:text-white">
              {name}
            </cite>
            <BadgeCheck className="size-4 shrink-0 text-[#1b7a53] dark:text-emerald-400" />
          </div>
          <span className="block truncate text-xs text-zinc-500 dark:text-zinc-400">
            {role} • {location}
          </span>
        </div>
      </figcaption>
    </figure>
  );
}

interface TestimonialsProps {
  items?: BodloTestimonial[];
  className?: string;
}

export function Testimonials({
  items = DEFAULT_TESTIMONIALS,
  className,
}: TestimonialsProps) {
  const firstColumn = items.slice(0, 3);
  const secondColumn = items.slice(3, 6);
  const thirdColumn = items.slice(6, 9);

  return (
    <section
      className={cn(
        "relative w-full bg-transparent py-14 font-sans transition-colors duration-300 dark:bg-transparent sm:py-20 lg:py-24",
        className
      )}
    >
      <style>{MARQUEE_STYLES}</style>

      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mx-auto flex max-w-md flex-col items-center justify-center gap-3 text-center">
          <span className="rounded-full border border-[#1b7a53]/20 bg-[#fbfdfb] px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#1b7a53] dark:border-[#1b7a53]/30 dark:bg-[#111e18] dark:text-emerald-400">
            Testimonials
          </span>

          <h2 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-white lg:text-4xl">
            Trusted by the Bodlo community
          </h2>

          <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            Real feedback from buyers and verified sellers across Bangladesh.
          </p>
        </div>

        {/* 3-Column Infinite Vertical Marquee */}
        <div
          className="mt-12 flex max-h-[580px] justify-center gap-5 overflow-hidden"
          style={{
            maskImage:
              "linear-gradient(to bottom, transparent, black 18%, black 82%, transparent)",
            WebkitMaskImage:
              "linear-gradient(to bottom, transparent, black 18%, black 82%, transparent)",
          }}
        >
          <TestimonialColumn items={firstColumn} duration="28s" />
          <TestimonialColumn
            items={secondColumn}
            duration="38s"
            className="hidden md:block"
          />
          <TestimonialColumn
            items={thirdColumn}
            duration="32s"
            className="hidden lg:block"
          />
        </div>
      </div>
    </section>
  );
}

export default Testimonials;
