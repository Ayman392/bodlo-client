"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SellerCTAProps {
  eyebrow?: string;
  headline?: string;
  description?: string;
  primaryLabel?: string;
  primaryHref?: string;
  secondaryLabel?: string;
  secondaryHref?: string;
  checklist?: string[];
  className?: string;
}

const DEFAULT_CHECKLIST = [
  "Free seller application",
  "Admin-verified buyers",
  "Secure SSLCommerz payouts",
];

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function SellerCTA({
  eyebrow = "Start Selling on Bodlo",
  headline = "Turn your pre-owned gear into cash today",
  description = "Apply as a verified seller in minutes, list items with admin-backed trust, chat directly with buyers, and receive secure server-verified payouts.",
  primaryLabel = "Start Selling",
  primaryHref = "/register",
  secondaryLabel = "Explore Listings",
  secondaryHref = "/listings",
  checklist = DEFAULT_CHECKLIST,
  className,
}: SellerCTAProps) {
  const reduce = useReducedMotion() ?? false;
  const words = headline.split(" ");
  const afterHeadline = Math.min(0.9, 0.15 + words.length * 0.055);

  const enter = (delay: number) => ({
    initial: reduce ? { opacity: 0 } : { opacity: 0, y: 14 },
    whileInView: reduce ? { opacity: 1 } : { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.35 },
    transition: { duration: 0.55, delay, ease: EASE_OUT },
  });

  return (
    <section
      className={cn(
        "w-full bg-transparent py-14 font-sans transition-colors duration-300 dark:bg-transparent sm:py-20 lg:py-24",
        className
      )}
    >
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        {/* Outer wrapper with rotating gradient beam */}
        <div className="relative isolate overflow-hidden rounded-[2rem] bg-zinc-200 p-[1.5px] shadow-[0_24px_80px_-24px_rgba(27,122,83,0.28)] dark:bg-zinc-800 dark:shadow-[0_24px_80px_-24px_rgba(27,122,83,0.45)]">
          {/* Animated rotating conic beam */}
          <motion.div
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[max(200%,52rem)] bg-[conic-gradient(from_0deg,transparent_0deg,transparent_220deg,#1b7a53_275deg,#10b981_315deg,#059669_340deg,transparent_360deg)]"
            style={{ x: "-50%", y: "-50%" }}
            initial={{ rotate: 0 }}
            animate={reduce ? { rotate: 0 } : { rotate: 360 }}
            transition={
              reduce
                ? { duration: 0 }
                : { duration: 7.5, ease: "linear", repeat: Number.POSITIVE_INFINITY }
            }
          />

          {/* Inner Card Surface */}
          <div className="relative overflow-hidden rounded-[calc(2rem-1.5px)] bg-[#fbfdfb] px-6 py-14 text-center dark:bg-[#111e18] sm:px-12 sm:py-20">
            {/* Soft top green spotlight glow */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-3/4 bg-[radial-gradient(60%_70%_at_50%_0%,rgba(27,122,83,0.14),transparent_70%)] dark:bg-[radial-gradient(60%_70%_at_50%_0%,rgba(16,185,129,0.22),transparent_70%)]"
            />

            {/* Subtle radial dot pattern */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-40 dark:opacity-25"
              style={{
                backgroundImage:
                  "radial-gradient(currentColor 1px, transparent 1px)",
                backgroundSize: "20px 20px",
                maskImage:
                  "radial-gradient(ellipse 65% 65% at 50% 35%, black, transparent)",
                WebkitMaskImage:
                  "radial-gradient(ellipse 65% 65% at 50% 35%, black, transparent)",
              }}
            />

            {/* Content */}
            <div className="relative z-10 mx-auto flex max-w-2xl flex-col items-center gap-5">
              {/* Eyebrow badge */}
              <motion.div
                {...enter(0)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#1b7a53]/25 bg-[#e8f3ee] px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#1b7a53] dark:border-[#1b7a53]/40 dark:bg-[#1b7a53]/15 dark:text-emerald-400"
              >
                <Sparkles className="size-3.5" />
                {eyebrow}
              </motion.div>

              {/* Word-by-word animated headline */}
              <h2 className="text-balance text-3xl font-semibold leading-[1.1] tracking-tight text-zinc-900 dark:text-white sm:text-4xl lg:text-5xl">
                {words.map((word, idx) => (
                  <motion.span
                    key={`${word}-${idx}`}
                    initial={
                      reduce
                        ? { opacity: 0 }
                        : { opacity: 0, y: 18, filter: "blur(6px)" }
                    }
                    whileInView={
                      reduce
                        ? { opacity: 1 }
                        : { opacity: 1, y: 0, filter: "blur(0px)" }
                    }
                    viewport={{ once: true, amount: 0.4 }}
                    transition={{
                      duration: 0.5,
                      delay: 0.06 + idx * 0.055,
                      ease: EASE_OUT,
                    }}
                    className="mr-[0.26em] inline-block last:mr-0"
                  >
                    {word}
                  </motion.span>
                ))}
              </h2>

              {/* Supporting copy */}
              <motion.p
                {...enter(afterHeadline)}
                className="max-w-xl text-pretty text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 sm:text-base sm:leading-7"
              >
                {description}
              </motion.p>

              {/* Primary + Secondary CTAs */}
              <motion.div
                {...enter(afterHeadline + 0.08)}
                className="mt-2 flex flex-wrap items-center justify-center gap-3"
              >
                <Link
                  href={primaryHref}
                  className="group inline-flex h-11 items-center gap-2 rounded-full bg-[#1b7a53] px-6 text-sm font-semibold text-white shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#145e40] hover:shadow-lg dark:bg-[#1b7a53] dark:text-white dark:hover:bg-[#145e40] dark:hover:text-white"
                >
                  {primaryLabel}
                  <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>

                <Link
                  href={secondaryHref}
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-[#1b7a53]/25 bg-[#fbfdfb]/85 px-6 text-sm font-semibold text-zinc-800 backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1b7a53]/45 hover:bg-[#ebf3ee]/60 dark:border-[#1b7a53]/35 dark:bg-[#111e18]/85 dark:text-zinc-200 dark:hover:border-[#1b7a53]/55 dark:hover:bg-[#16261f]"
                >
                  {secondaryLabel}
                </Link>
              </motion.div>

              {/* Trust Checklist */}
              {checklist.length > 0 && (
                <motion.ul
                  initial="hidden"
                  whileInView="show"
                  viewport={{ once: true, amount: 0.4 }}
                  variants={{
                    show: {
                      transition: {
                        staggerChildren: 0.07,
                        delayChildren: afterHeadline + 0.16,
                      },
                    },
                  }}
                  className="mt-2 flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 text-xs font-medium text-zinc-600 dark:text-zinc-400 sm:text-sm"
                >
                  {checklist.map((item) => (
                    <motion.li
                      key={item}
                      variants={{
                        hidden: reduce ? { opacity: 0 } : { opacity: 0, y: 6 },
                        show: {
                          opacity: 1,
                          y: 0,
                          transition: { duration: 0.4, ease: EASE_OUT },
                        },
                      }}
                      className="inline-flex items-center gap-2"
                    >
                      <span className="grid size-4 place-items-center rounded-full bg-[#1b7a53]/15 text-[#1b7a53] dark:bg-[#1b7a53]/25 dark:text-emerald-400">
                        <Check className="size-2.5" strokeWidth={3} />
                      </span>
                      {item}
                    </motion.li>
                  ))}
                </motion.ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default SellerCTA;
