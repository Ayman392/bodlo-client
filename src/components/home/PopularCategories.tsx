"use client";

import React, { useId, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import {
  ArrowRight,
  Bike,
  BookOpen,
  Headphones,
  Laptop,
  Shirt,
  Smartphone,
  Sofa,
  Watch,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface CategoryTile {
  id: string;
  title: string;
  caption: string;
  category: string;
  count: string;
  href: string;
  aspectRatio: number;
  gradient: string;
  icon: React.ReactNode;
}

const DEFAULT_CATEGORIES: CategoryTile[] = [
  {
    id: "smartphones",
    title: "Smartphones",
    caption: "Verified iPhones, Samsung, and Pixel devices.",
    category: "Electronics",
    count: "120+ listings",
    href: "/listings?category=electronics&sub=smartphones",
    aspectRatio: 4 / 3,
    gradient: "from-blue-600 via-blue-700 to-indigo-900",
    icon: <Smartphone className="size-8 text-white/90" />,
  },
  {
    id: "laptops",
    title: "Laptops & PCs",
    caption: "MacBooks, ultrabooks, and study workstations.",
    category: "Electronics",
    count: "85+ listings",
    href: "/listings?category=electronics&sub=laptops",
    aspectRatio: 5 / 6,
    gradient: "from-zinc-800 via-zinc-900 to-black",
    icon: <Laptop className="size-8 text-white/90" />,
  },
  {
    id: "study-desks",
    title: "Desks & Chairs",
    caption: "Ergonomic chairs, study tables, and home office gear.",
    category: "Furniture",
    count: "64+ listings",
    href: "/listings?category=furniture",
    aspectRatio: 4 / 5,
    gradient: "from-amber-600 via-orange-700 to-stone-900",
    icon: <Sofa className="size-8 text-white/90" />,
  },
  {
    id: "textbooks",
    title: "Academic Books",
    caption: "University textbooks, fiction, and exam prep guides.",
    category: "Books",
    count: "140+ listings",
    href: "/listings?category=books",
    aspectRatio: 1,
    gradient: "from-emerald-600 via-teal-700 to-slate-900",
    icon: <BookOpen className="size-8 text-white/90" />,
  },
  {
    id: "bikes",
    title: "Cycles & Gear",
    caption: "Commuter bicycles, helmets, and accessories.",
    category: "Bikes",
    count: "42+ listings",
    href: "/listings?category=bikes",
    aspectRatio: 3 / 2,
    gradient: "from-cyan-600 via-sky-700 to-slate-900",
    icon: <Bike className="size-8 text-white/90" />,
  },
  {
    id: "watches",
    title: "Smartwatches",
    caption: "Galaxy Watch, Apple Watch, and rugged bands.",
    category: "Electronics",
    count: "53+ listings",
    href: "/listings?category=electronics&sub=watches",
    aspectRatio: 4 / 3,
    gradient: "from-violet-600 via-purple-700 to-indigo-950",
    icon: <Watch className="size-8 text-white/90" />,
  },
  {
    id: "audio",
    title: "Headphones & Audio",
    caption: "Noise-canceling headsets, earbuds, and speakers.",
    category: "Electronics",
    count: "71+ listings",
    href: "/listings?category=electronics&sub=audio",
    aspectRatio: 4 / 3,
    gradient: "from-rose-600 via-pink-700 to-zinc-900",
    icon: <Headphones className="size-8 text-white/90" />,
  },
  {
    id: "fashion",
    title: "Pre-loved Fashion",
    caption: "Jackets, sneakers, backpacks, and everyday wear.",
    category: "Fashion",
    count: "95+ listings",
    href: "/listings?category=fashion",
    aspectRatio: 4 / 5,
    gradient: "from-slate-600 via-zinc-700 to-neutral-900",
    icon: <Shirt className="size-8 text-white/90" />,
  },
];

interface PopularCategoriesProps {
  items?: CategoryTile[];
  className?: string;
}

export function PopularCategories({
  items = DEFAULT_CATEGORIES,
  className,
}: PopularCategoriesProps) {
  const uid = useId();
  const [active, setActive] = useState("All");

  const categories = useMemo(() => {
    const seen: string[] = [];
    for (const item of items) {
      if (!seen.includes(item.category)) seen.push(item.category);
    }
    return ["All", ...seen];
  }, [items]);

  const visible = useMemo(
    () =>
      active === "All"
        ? items
        : items.filter((item) => item.category === active),
    [items, active]
  );

  return (
    <section
      className={cn(
        "w-full bg-zinc-50 py-14 font-sans transition-colors duration-300 dark:bg-zinc-900/40 sm:py-20 lg:py-24",
        className
      )}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-10 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-600 dark:text-blue-400">
              Popular Categories
            </p>
            <h2 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white sm:text-3xl lg:text-4xl">
              Explore by what you need
            </h2>
          </div>

          <Link
            href="/listings"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-700 transition-colors hover:text-blue-600 dark:text-zinc-300 dark:hover:text-blue-400"
          >
            Browse all categories
            <ArrowRight className="size-4" />
          </Link>
        </div>

        <LayoutGroup id={uid}>
          {/* Filter Pills */}
          <div className="mb-8 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {categories.map((name) => {
              const selected = name === active;
              return (
                <button
                  key={name}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setActive(name)}
                  className={cn(
                    "relative h-9 shrink-0 cursor-pointer rounded-full px-4 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-blue-500",
                    selected
                      ? "text-white dark:text-zinc-950"
                      : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
                  )}
                >
                  {selected && (
                    <motion.span
                      layoutId={`${uid}-chip`}
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-zinc-900 dark:bg-white"
                    />
                  )}
                  <span className="relative z-10">{name}</span>
                </button>
              );
            })}
          </div>

          {/* Responsive Category Grid */}
          <motion.div
            layout
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <AnimatePresence mode="popLayout">
              {visible.map((item) => (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  transition={{ duration: 0.22 }}
                >
                  <Link
                    href={item.href}
                    className="group relative flex h-56 flex-col justify-between overflow-hidden rounded-2xl p-5 text-white shadow-sm transition-transform duration-300 hover:-translate-y-0.5 hover:shadow-lg"
                  >
                    {/* Gradient Background */}
                    <div
                      className={cn(
                        "absolute inset-0 bg-gradient-to-br transition-transform duration-500 group-hover:scale-105",
                        item.gradient
                      )}
                    />
                    {/* Subtle Scrim */}
                    <div className="pointer-events-none absolute inset-0 bg-black/15 transition-opacity group-hover:bg-black/5" />

                    {/* Top: Icon & Count */}
                    <div className="relative z-10 flex items-start justify-between">
                      <div className="grid size-12 place-items-center rounded-xl bg-white/15 backdrop-blur-sm">
                        {item.icon}
                      </div>
                      <span className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium backdrop-blur-sm">
                        {item.count}
                      </span>
                    </div>

                    {/* Bottom: Title & Caption */}
                    <div className="relative z-10 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-lg font-semibold tracking-tight">
                          {item.title}
                        </h3>
                        <ArrowRight className="size-4 shrink-0 opacity-75 transition-transform duration-300 group-hover:translate-x-1 group-hover:opacity-100" />
                      </div>
                      <p className="line-clamp-1 text-xs text-white/80">
                        {item.caption}
                      </p>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        </LayoutGroup>
      </div>
    </section>
  );
}

export default PopularCategories;
