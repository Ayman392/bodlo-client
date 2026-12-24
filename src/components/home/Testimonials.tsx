"use client";

import * as React from "react";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BadgeCheck, MessageSquareQuote, Star } from "lucide-react";
import { reviewsApi } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { FeaturedReviewItem } from "@/types/marketplace";

export type BodloTestimonial = {
  id: string;
  quote: string;
  name: string;
  initials: string;
  avatar?: string;
  role: "Verified Buyer" | "Verified Seller";
  location: string;
  rating: number;
  item?: string;
  avatarBg: string;
};

const AVATAR_BG_POOL = [
  "bg-[#1b7a53]",
  "bg-emerald-600",
  "bg-teal-600",
  "bg-cyan-600",
  "bg-sky-600",
  "bg-indigo-600",
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (name.slice(0, 2) || "BM").toUpperCase();
}

function mapReviewToTestimonial(
  review: FeaturedReviewItem,
  index: number
): BodloTestimonial {
  const name = review.reviewer?.name?.trim() || "Bodlo Member";
  return {
    id: review._id,
    quote: review.comment?.trim() || "Great experience buying on Bodlo!",
    name,
    initials: getInitials(name),
    avatar: review.reviewer?.avatar || undefined,
    role: "Verified Buyer",
    location: review.reviewer?.location?.trim() || "Bangladesh",
    rating: Math.max(1, Math.min(5, Math.round(review.rating || 5))),
    item: review.listingTitle?.trim() || undefined,
    avatarBg: AVATAR_BG_POOL[index % AVATAR_BG_POOL.length],
  };
}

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

function ReviewerAvatar({
  src,
  alt,
  initials,
  bgClass,
}: {
  src?: string;
  alt: string;
  initials: string;
  bgClass: string;
}) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="size-9 shrink-0 rounded-full border border-[#1b7a53]/20 object-cover"
      />
    );
  }

  return (
    <span
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white",
        bgClass
      )}
    >
      {initials}
    </span>
  );
}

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
  const { quote, name, initials, avatar, role, location, rating, item, avatarBg } =
    testimonial;

  return (
    <figure
      className={cn(
        "flex h-full w-full max-w-xs flex-col justify-between rounded-2xl border border-[#1b7a53]/15 bg-[#fbfdfb] p-6 shadow-sm transition-shadow duration-300 hover:shadow-md dark:border-[#1b7a53]/25 dark:bg-[#111e18]",
        className
      )}
    >
      <div>
        {/* Stars + Item Tag */}
        <div className="mb-4 flex items-center justify-between gap-2">
          <div
            className="flex items-center gap-0.5 text-amber-400"
            aria-label={`${rating} out of 5 stars`}
          >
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
      </div>

      <figcaption className="mt-5 flex items-center gap-3">
        <ReviewerAvatar
          src={avatar}
          alt={name}
          initials={initials}
          bgClass={avatarBg}
        />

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

export function Testimonials({ items, className }: TestimonialsProps) {
  const [reviews, setReviews] = useState<BodloTestimonial[]>(items ?? []);
  const [loading, setLoading] = useState(!items);

  useEffect(() => {
    if (items) {
      setReviews(items);
      setLoading(false);
      return;
    }

    let cancelled = false;

    reviewsApi
      .getFeatured(6)
      .then((res) => {
        if (cancelled) return;
        const mapped = (res.data ?? []).map(mapReviewToTestimonial);
        setReviews(mapped);
      })
      .catch(() => {
        if (!cancelled) setReviews([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [items]);

  const useMarquee = reviews.length >= 6;
  const firstColumn = reviews.filter((_, idx) => idx % 3 === 0);
  const secondColumn = reviews.filter((_, idx) => idx % 3 === 1);
  const thirdColumn = reviews.filter((_, idx) => idx % 3 === 2);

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
            Verified feedback from real delivered orders across Bangladesh.
          </p>
        </div>

        {/* Loading / Empty / Reviews */}
        {loading ? (
          <div className="mx-auto mt-12 grid max-w-5xl grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="h-52 animate-pulse rounded-2xl border border-[#1b7a53]/15 bg-[#fbfdfb] p-6 dark:border-[#1b7a53]/25 dark:bg-[#111e18]"
              >
                <div className="mb-4 flex items-center justify-between">
                  <div className="h-4 w-24 rounded bg-zinc-200/70 dark:bg-zinc-800" />
                  <div className="h-5 w-20 rounded-full bg-zinc-200/70 dark:bg-zinc-800" />
                </div>
                <div className="space-y-2">
                  <div className="h-3.5 w-full rounded bg-zinc-200/70 dark:bg-zinc-800" />
                  <div className="h-3.5 w-11/12 rounded bg-zinc-200/70 dark:bg-zinc-800" />
                  <div className="h-3.5 w-2/3 rounded bg-zinc-200/70 dark:bg-zinc-800" />
                </div>
                <div className="mt-6 flex items-center gap-3">
                  <div className="size-9 rounded-full bg-zinc-200/70 dark:bg-zinc-800" />
                  <div className="space-y-1.5">
                    <div className="h-3.5 w-24 rounded bg-zinc-200/70 dark:bg-zinc-800" />
                    <div className="h-3 w-32 rounded bg-zinc-200/70 dark:bg-zinc-800" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : reviews.length === 0 ? (
          <div className="mx-auto mt-12 max-w-lg rounded-2xl border border-dashed border-[#1b7a53]/25 bg-[#fbfdfb] px-6 py-12 text-center dark:border-[#1b7a53]/30 dark:bg-[#111e18]">
            <MessageSquareQuote className="mx-auto size-8 text-[#1b7a53]/70 dark:text-emerald-400/70" />
            <h3 className="mt-3 text-base font-semibold text-zinc-900 dark:text-white">
              Verified buyer reviews coming soon
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
              Reviews appear here automatically after buyers receive and rate
              delivered orders on Bodlo.
            </p>
            <Link
              href="/listings"
              className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1b7a53] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#145e40]"
            >
              Explore Listings
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        ) : useMarquee ? (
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
        ) : (
          <div className="mx-auto mt-12 grid max-w-5xl grid-cols-1 justify-items-center gap-5 md:grid-cols-2 lg:grid-cols-3">
            {reviews.map((testimonial) => (
              <TestimonialCard
                key={testimonial.id}
                testimonial={testimonial}
                className="max-w-none"
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default Testimonials;
