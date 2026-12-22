"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BadgeCheck,
  Check,
  MessageSquare,
  Search,
  ShieldCheck,
  Star,
  Store,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface StepItem {
  step: string;
  title: string;
  content: string;
  preview: React.ReactNode;
}

const defaultSteps: StepItem[] = [
  {
    step: "Step 1",
    title: "Browse & Chat",
    content:
      "Search verified pre-owned listings by category, price, and location. Message approved sellers in real time before you buy.",
    preview: (
      <div className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-[#e8f3ee] via-[#fbfdfb] to-[#f4f8f5] p-6 dark:from-[#0f1c16] dark:via-[#111e18] dark:to-[#1b7a53]/20 sm:p-8">
        <div className="flex items-center gap-2 rounded-xl border border-[#1b7a53]/15 bg-[#fbfdfb] px-3.5 py-2.5 text-sm text-zinc-500 shadow-sm dark:border-[#1b7a53]/25 dark:bg-[#111e18] dark:text-zinc-400">
          <Search className="size-4 text-[#1b7a53] dark:text-emerald-400" />
          <span>iPhone 13 • Dhaka • Like New</span>
        </div>

        <div className="space-y-3">
          <div className="flex items-start gap-2.5">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-zinc-200 text-xs font-bold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
              U
            </span>
            <div className="max-w-[82%] rounded-2xl rounded-tl-sm border border-[#1b7a53]/15 bg-[#fbfdfb] px-3.5 py-2 text-xs text-zinc-800 shadow-sm dark:border-[#1b7a53]/25 dark:bg-[#111e18] dark:text-zinc-200">
              Is the battery health still above 90%?
            </div>
          </div>
          <div className="flex items-start justify-end gap-2.5">
            <div className="max-w-[82%] rounded-2xl rounded-tr-sm bg-[#1b7a53] px-3.5 py-2 text-xs font-medium text-white shadow-sm">
              Yes! 93% battery health, box and cable included.
            </div>
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#e8f3ee] text-[#1b7a53] dark:bg-[#1b7a53]/20 dark:text-emerald-300">
              <MessageSquare className="size-3.5" />
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-600 dark:text-emerald-400">
            <span className="size-2 rounded-full bg-emerald-500" />
            Verified Seller Online
          </span>
          <span>Live Chat</span>
        </div>
      </div>
    ),
  },
  {
    step: "Step 2",
    title: "Pay Safely",
    content:
      "Complete your purchase through server-verified SSLCommerz Checkout. Every order amount is checked directly against our database.",
    preview: (
      <div className="flex h-full w-full flex-col justify-center bg-gradient-to-br from-emerald-50 via-[#fbfdfb] to-[#f4f8f5] p-6 dark:from-[#0f1c16] dark:via-[#111e18] dark:to-emerald-950/20 sm:p-8">
        <div className="mx-auto w-full max-w-md rounded-2xl border border-[#1b7a53]/15 bg-[#fbfdfb] p-5 shadow-md dark:border-[#1b7a53]/25 dark:bg-[#111e18]">
          <div className="flex items-center justify-between border-b border-zinc-100 pb-3.5 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-5 text-[#1b7a53] dark:text-emerald-400" />
              <span className="text-sm font-semibold text-zinc-900 dark:text-white">
                Bodlo Checkout
              </span>
            </div>
            <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              SSLCommerz Verified
            </span>
          </div>

          <div className="space-y-2.5 py-4 text-xs">
            <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
              <span>Samsung Galaxy Watch 6</span>
              <span className="font-medium text-zinc-900 dark:text-white">
                ৳15,500
              </span>
            </div>
            <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
              <span>Order protection</span>
              <span className="font-medium text-emerald-600 dark:text-emerald-400">
                Included
              </span>
            </div>
            <div className="h-px bg-zinc-100 dark:bg-zinc-800" />
            <div className="flex justify-between text-sm font-semibold text-zinc-900 dark:text-white">
              <span>Total Paid</span>
              <span>৳15,500</span>
            </div>
          </div>

          <div className="rounded-lg bg-[#1b7a53] py-2 text-center text-xs font-semibold text-white">
            Payment Confirmed • Receipt Ready
          </div>
        </div>
      </div>
    ),
  },
  {
    step: "Step 3",
    title: "Receive & Review",
    content:
      "Confirm delivery once your item arrives, download your PDF receipt, and leave a verified rating to help the Bodlo community.",
    preview: (
      <div className="flex h-full w-full flex-col justify-center bg-gradient-to-br from-amber-50 via-[#fbfdfb] to-[#f4f8f5] p-6 dark:from-[#0f1c16] dark:via-[#111e18] dark:to-amber-950/15 sm:p-8">
        <div className="mx-auto w-full max-w-md space-y-4 rounded-2xl border border-[#1b7a53]/15 bg-[#fbfdfb] p-5 shadow-md dark:border-[#1b7a53]/25 dark:bg-[#111e18]">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <Check className="size-3.5" />
              Order Delivered
            </span>
            <span className="text-[11px] text-zinc-500">Just now</span>
          </div>

          <div className="flex items-center gap-1 text-amber-400">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className="size-4 fill-amber-400" />
            ))}
          </div>

          <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
            &ldquo;Item matched the description perfectly and the seller shipped
            the same day. Smooth experience on Bodlo!&rdquo;
          </p>

          <div className="flex items-center gap-2.5 border-t border-zinc-100 pt-3 dark:border-zinc-800">
            <span className="flex size-7 items-center justify-center rounded-full bg-zinc-200 text-xs font-bold text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
              R
            </span>
            <div>
              <p className="text-xs font-semibold text-zinc-900 dark:text-white">
                Rafiq Hasan
              </p>
              <p className="text-[11px] text-zinc-500">Verified Buyer</p>
            </div>
          </div>
        </div>
      </div>
    ),
  },
  {
    step: "Step 4",
    title: "Sell & Earn",
    content:
      "Ready to pass on your own pre-owned gear? Apply to become an admin-verified seller, list items in minutes, and track sales and payouts from your Seller Dashboard.",
    preview: (
      <div className="flex h-full w-full flex-col justify-center bg-gradient-to-br from-[#e8f3ee] via-[#fbfdfb] to-[#f4f8f5] p-6 dark:from-[#0f1c16] dark:via-[#111e18] dark:to-[#1b7a53]/20 sm:p-8">
        <div className="mx-auto w-full max-w-md space-y-4 rounded-2xl border border-[#1b7a53]/15 bg-[#fbfdfb] p-5 shadow-md dark:border-[#1b7a53]/25 dark:bg-[#111e18]">
          <div className="flex items-center justify-between border-b border-zinc-100 pb-3.5 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <Store className="size-5 text-[#1b7a53] dark:text-emerald-400" />
              <span className="text-sm font-semibold text-zinc-900 dark:text-white">
                Seller Dashboard
              </span>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              <BadgeCheck className="size-3.5" />
              Admin Verified
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-xl border border-[#1b7a53]/15 bg-[#f4f8f5] px-2 py-2.5 dark:border-[#1b7a53]/25 dark:bg-[#0f1c16]">
              <p className="text-base font-bold text-zinc-900 dark:text-white">
                6
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Active
              </p>
            </div>
            <div className="rounded-xl border border-[#1b7a53]/15 bg-[#f4f8f5] px-2 py-2.5 dark:border-[#1b7a53]/25 dark:bg-[#0f1c16]">
              <p className="text-base font-bold text-zinc-900 dark:text-white">
                12
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Sold
              </p>
            </div>
            <div className="rounded-xl border border-[#1b7a53]/15 bg-[#f4f8f5] px-2 py-2.5 dark:border-[#1b7a53]/25 dark:bg-[#0f1c16]">
              <p className="text-base font-bold text-zinc-900 dark:text-white">
                4.9★
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Rating
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-zinc-100 bg-zinc-50/70 px-3.5 py-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-900/50">
            <span className="font-medium text-zinc-700 dark:text-zinc-300">
              MacBook Air M1 • Payout Sent
            </span>
            <span className="font-semibold text-zinc-900 dark:text-white">
              ৳74,500
            </span>
          </div>

          <div className="rounded-lg bg-[#1b7a53] py-2 text-center text-xs font-semibold text-white">
            Verified Seller • Payouts Enabled
          </div>
        </div>
      </div>
    ),
  },
];

interface HowBodloWorksProps {
  steps?: StepItem[];
  className?: string;
  title?: string;
  autoPlayInterval?: number;
}

export function HowBodloWorks({
  steps = defaultSteps,
  className,
  title = "How Bodlo Works",
  autoPlayInterval = 4000,
}: HowBodloWorksProps) {
  const [currentFeature, setCurrentFeature] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      if (progress < 100) {
        setProgress((prev) => prev + 100 / (autoPlayInterval / 100));
      } else {
        setCurrentFeature((prev) => (prev + 1) % steps.length);
        setProgress(0);
      }
    }, 100);

    return () => clearInterval(timer);
  }, [progress, steps.length, autoPlayInterval]);

  const handleSelectStep = (index: number) => {
    setCurrentFeature(index);
    setProgress(0);
  };

  return (
    <section
      className={cn(
        "w-full bg-transparent py-14 font-sans transition-colors duration-300 dark:bg-transparent sm:py-20 lg:py-24",
        className
      )}
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1b7a53] dark:text-emerald-400">
            Simple & Secure
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-zinc-900 dark:text-white md:text-4xl lg:text-5xl">
            {title}
          </h2>
        </div>

        <div className="flex flex-col gap-8 md:grid md:grid-cols-12 md:items-stretch md:gap-10 lg:gap-12">
          {/* Left: Stepper */}
          <div className="order-2 space-y-4 md:order-1 md:col-span-6 lg:col-span-5">
            {steps.map((feature, index) => {
              const isActive = index === currentFeature;
              const isCompleted = index <= currentFeature;

              return (
                <motion.button
                  key={feature.step}
                  type="button"
                  onClick={() => handleSelectStep(index)}
                  className="flex w-full cursor-pointer items-start gap-5 rounded-xl p-3 text-left transition-colors hover:bg-[#ebf3ee]/60 dark:hover:bg-[#111e18]/70"
                  initial={{ opacity: 0.45 }}
                  animate={{ opacity: isActive ? 1 : 0.45 }}
                  transition={{ duration: 0.35 }}
                >
                  <div
                    className={cn(
                      "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold transition-transform md:size-10",
                      isActive
                        ? "scale-105 border-[#1b7a53] bg-[#1b7a53] text-white"
                        : isCompleted
                        ? "border-[#1b7a53]/40 bg-[#1b7a53]/10 text-[#1b7a53] dark:text-emerald-400"
                        : "border-zinc-300 bg-zinc-100 text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400"
                    )}
                  >
                    {isCompleted ? (
                      <Check className="size-4 md:size-5" />
                    ) : (
                      <span>{index + 1}</span>
                    )}
                  </div>

                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-zinc-900 dark:text-white md:text-xl">
                      {feature.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {feature.content}
                    </p>
                  </div>
                </motion.button>
              );
            })}
          </div>

          {/* Right: Animated Preview Panel */}
          <div className="relative order-1 min-h-[340px] w-full overflow-hidden rounded-2xl border border-[#1b7a53]/15 bg-[#fbfdfb] shadow-sm dark:border-[#1b7a53]/25 dark:bg-[#111e18] md:order-2 md:col-span-6 md:h-full md:min-h-[480px] lg:col-span-7">
            <AnimatePresence mode="wait">
              {steps.map(
                (feature, index) =>
                  index === currentFeature && (
                    <motion.div
                      key={feature.step}
                      className="absolute inset-0"
                      initial={{ y: 40, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: -40, opacity: 0 }}
                      transition={{ duration: 0.4, ease: "easeInOut" }}
                    >
                      {feature.preview}
                    </motion.div>
                  )
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

export default HowBodloWorks;
