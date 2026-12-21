"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CategoryTile {
  id: string;
  title: string;
  category: string;
  aspectRatio: number;
  href: string;
  src?: string;
  alt?: string;
  content?: React.ReactNode;
}

const GAP_PX = 12;

function useLaneCount(
  ref: React.RefObject<HTMLDivElement | null>,
  max: number,
  minWidth: number
) {
  const [lanes, setLanes] = useState(max);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const width = el.clientWidth;
      const fit = Math.floor((width + GAP_PX) / (minWidth + GAP_PX));
      setLanes(Math.max(1, Math.min(max, fit)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, max, minWidth]);
  return lanes;
}

function distribute(items: CategoryTile[], lanes: number) {
  const out: CategoryTile[][] = Array.from({ length: lanes }, () => []);
  const heights = new Array<number>(lanes).fill(0);
  for (const item of items) {
    let target = 0;
    for (let i = 1; i < lanes; i++) {
      if (heights[i] < heights[target]) target = i;
    }
    out[target].push(item);
    heights[target] += 1 / (item.aspectRatio || 1);
  }
  return out;
}

/* Placeholder layered SVG artwork for each Bodlo category (swap with real `src` photos anytime) */
function Artwork({
  bg,
  c1,
  c2,
  shape,
}: {
  bg: string;
  c1: string;
  c2: string;
  shape: "mountains" | "dunes" | "city" | "arches" | "waves" | "forest";
}) {
  const id = useId();
  if (shape === "mountains") {
    return (
      <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="block h-full w-full" aria-hidden="true">
        <rect width="400" height="300" fill={bg} />
        <circle cx="300" cy="80" r="26" fill="#fff6dc" opacity="0.9" />
        <path d="M0 210 L80 120 L140 180 L220 90 L310 190 L360 150 L400 180 V300 H0Z" fill={c1} />
        <path d="M0 250 L70 200 L150 240 L240 190 L330 245 L400 220 V300 H0Z" fill={c2} />
      </svg>
    );
  }
  if (shape === "dunes") {
    return (
      <svg viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" className="block h-full w-full" aria-hidden="true">
        <rect width="300" height="400" fill={bg} />
        <circle cx="90" cy="120" r="34" fill="#fff1c9" opacity="0.85" />
        <path d="M0 260 Q90 210 170 250 T300 240 V400 H0Z" fill={c1} />
        <path d="M0 310 Q110 270 200 315 T300 300 V400 H0Z" fill={c2} />
        <path d="M0 360 Q120 330 300 365 V400 H0Z" fill="#8e4a2c" />
      </svg>
    );
  }
  if (shape === "city") {
    return (
      <svg viewBox="0 0 300 420" preserveAspectRatio="xMidYMid slice" className="block h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1b1f4b" />
            <stop offset="1" stopColor="#e2708a" />
          </linearGradient>
        </defs>
        <rect width="300" height="420" fill={`url(#${id})`} />
        {[
          [10, 220, 50],
          [62, 160, 44],
          [110, 250, 40],
          [154, 120, 56],
          [214, 200, 38],
          [256, 170, 44],
        ].map(([x, y, w]) => (
          <g key={x}>
            <rect x={x} y={y} width={w} height={420 - y} fill="#141633" />
            {Array.from({ length: 6 }, (_, row) => (
              <rect
                key={row}
                x={x + 8}
                y={y + 16 + row * 28}
                width={w - 16}
                height="6"
                fill="#ffd27a"
                opacity={(row + x) % 3 === 0 ? 0.15 : 0.7}
              />
            ))}
          </g>
        ))}
      </svg>
    );
  }
  if (shape === "arches") {
    return (
      <svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" className="block h-full w-full" aria-hidden="true">
        <rect width="400" height="400" fill={bg} />
        {[40, 160, 280].map((x) => (
          <path key={x} d={`M${x} 400 V200 A40 40 0 0 1 ${x + 80} 200 V400Z`} fill={c1} />
        ))}
        <rect y="360" width="400" height="40" fill={c2} opacity="0.6" />
      </svg>
    );
  }
  if (shape === "waves") {
    return (
      <svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" className="block h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffb17a" />
            <stop offset="1" stopColor="#ff7a8a" />
          </linearGradient>
        </defs>
        <rect width="400" height="260" fill={`url(#${id})`} />
        <circle cx="200" cy="140" r="40" fill="#fff0c2" />
        <rect y="140" width="400" height="120" fill="#2b4a7a" />
        {[160, 185, 210, 235].map((y) => (
          <path
            key={y}
            d={`M0 ${y} Q50 ${y - 6} 100 ${y} T200 ${y} T300 ${y} T400 ${y}`}
            stroke="#9cc3ff"
            strokeOpacity="0.35"
            strokeWidth="2"
            fill="none"
          />
        ))}
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 300 380" preserveAspectRatio="xMidYMid slice" className="block h-full w-full" aria-hidden="true">
      <rect width="300" height="380" fill={bg} />
      {[
        [20, 0.55, "#5e8f6b"],
        [90, 0.7, "#3f6f50"],
        [170, 0.6, "#5e8f6b"],
        [230, 0.8, "#2f5a40"],
        [55, 0.95, "#24452f"],
        [150, 1, "#1d3a27"],
      ].map(([x, s, c]) => {
        const scale = s as number;
        const cx = x as number;
        const top = 380 - 300 * scale;
        return <path key={`${cx}-${scale}`} d={`M${cx} ${top} L${cx + 60 * scale} 380 L${cx - 60 * scale} 380Z`} fill={c as string} />;
      })}
    </svg>
  );
}

const DEFAULT_ITEMS: CategoryTile[] = [
  {
    id: "smartphones",
    title: "Smartphones",
    category: "Electronics",
    aspectRatio: 4 / 3,
    href: "/listings?category=electronics&sub=smartphones",
    content: <Artwork shape="mountains" bg="#9ab8e6" c1="#5470a8" c2="#2c3e6e" />,
  },
  {
    id: "laptops",
    title: "Laptops & PCs",
    category: "Electronics",
    aspectRatio: 5 / 7,
    href: "/listings?category=electronics&sub=laptops",
    content: <Artwork shape="city" bg="#1b1f4b" c1="#141633" c2="#ffd27a" />,
  },
  {
    id: "furniture",
    title: "Desks & Chairs",
    category: "Furniture",
    aspectRatio: 3 / 4,
    href: "/listings?category=furniture",
    content: <Artwork shape="dunes" bg="#f6d3a0" c1="#d98a4e" c2="#b8643a" />,
  },
  {
    id: "books",
    title: "Academic Books",
    category: "Books",
    aspectRatio: 1,
    href: "/listings?category=books",
    content: <Artwork shape="arches" bg="#efe2cf" c1="#c7a982" c2="#c7a982" />,
  },
  {
    id: "bikes",
    title: "Cycles & Gear",
    category: "Bikes",
    aspectRatio: 3 / 2,
    href: "/listings?category=bikes",
    content: <Artwork shape="waves" bg="#ffb17a" c1="#2b4a7a" c2="#9cc3ff" />,
  },
  {
    id: "fashion",
    title: "Pre-loved Fashion",
    category: "Fashion",
    aspectRatio: 4 / 5,
    href: "/listings?category=fashion",
    content: <Artwork shape="forest" bg="#cfe3d2" c1="#3f6f50" c2="#1d3a27" />,
  },
  {
    id: "watches",
    title: "Smartwatches",
    category: "Electronics",
    aspectRatio: 4 / 5,
    href: "/listings?category=electronics&sub=watches",
    content: <Artwork shape="arches" bg="#f2cfd1" c1="#b46f78" c2="#b46f78" />,
  },
  {
    id: "audio",
    title: "Headphones & Audio",
    category: "Electronics",
    aspectRatio: 4 / 3,
    href: "/listings?category=electronics&sub=audio",
    content: <Artwork shape="mountains" bg="#f5c1a5" c1="#a0607a" c2="#5a3557" />,
  },
];

interface PopularCategoriesProps {
  items?: CategoryTile[];
  columns?: number;
  minColumnWidth?: number;
  allLabel?: string;
  className?: string;
}

export function PopularCategories({
  items = DEFAULT_ITEMS,
  columns = 3,
  minColumnWidth = 200,
  allLabel = "All",
  className,
}: PopularCategoriesProps) {
  const uid = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const lanes = useLaneCount(rootRef, columns, minColumnWidth);

  const categories = useMemo(() => {
    const seen: string[] = [];
    for (const item of items) {
      if (item.category && !seen.includes(item.category)) {
        seen.push(item.category);
      }
    }
    return seen;
  }, [items]);

  const [active, setActive] = useState(allLabel);

  const visible = useMemo(
    () =>
      active === allLabel
        ? items
        : items.filter((item) => item.category === active),
    [items, active, allLabel]
  );

  return (
    <section
      className={cn(
        "w-full bg-[#ebf3ee]/70 py-14 font-sans transition-colors duration-300 dark:bg-[#0f1c16]/70 sm:py-20 lg:py-24",
        className
      )}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mb-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1b7a53] dark:text-emerald-400">
              Popular Categories
            </p>
            <h2 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white sm:text-3xl lg:text-4xl">
              Explore by what you need
            </h2>
          </div>

          <Link
            href="/listings"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-700 transition-colors hover:text-[#1b7a53] dark:text-zinc-300 dark:hover:text-emerald-400"
          >
            Browse all listings
            <ArrowRight className="size-4" />
          </Link>
        </div>

        <LayoutGroup id={uid}>
          {/* Filter Chips with Gliding Pill */}
          <fieldset className="-mx-1 mb-5 flex min-w-0 gap-1 overflow-x-auto px-1 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <legend className="sr-only">Filter by category</legend>
            {[allLabel, ...categories].map((name) => {
              const selected = name === active;
              return (
                <button
                  key={name}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setActive(name)}
                  className={cn(
                    "relative h-8 shrink-0 cursor-pointer rounded-full px-3.5 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#1b7a53]",
                    selected
                      ? "text-white dark:text-zinc-950"
                      : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
                  )}
                >
                  {selected && (
                    <motion.span
                      aria-hidden
                      layoutId={`${uid}-chip`}
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-zinc-900 dark:bg-zinc-100"
                    />
                  )}
                  <span className="relative z-10">{name}</span>
                </button>
              );
            })}
          </fieldset>

          {/* True Masonry Grid — Text Revealed ONLY on Hover */}
          <div ref={rootRef}>
            <div className="flex items-start gap-3">
              {distribute(visible, lanes).map((lane, laneIndex) => (
                <ul
                  key={laneIndex}
                  className="m-0 flex min-w-0 flex-1 flex-col gap-3 p-0"
                >
                  <AnimatePresence initial={false} mode="popLayout">
                    {lane.map((item) => (
                      <motion.li
                        key={item.id}
                        layoutId={`${uid}-tile-${item.id}`}
                        initial={{ opacity: 0, scale: 0.94 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.94 }}
                        transition={{
                          layout: { type: "spring", stiffness: 360, damping: 32 },
                          duration: 0.2,
                        }}
                        className="list-none"
                      >
                        <Link
                          href={item.href}
                          className="group/tile relative block w-full overflow-hidden rounded-xl bg-zinc-200 text-left outline-none focus-visible:ring-2 focus-visible:ring-[#1b7a53] dark:bg-zinc-900"
                          style={{ aspectRatio: item.aspectRatio }}
                        >
                          {/* Media layer with subtle zoom on hover */}
                          <span className="block h-full w-full transition-transform duration-500 ease-out group-hover/tile:scale-[1.06]">
                            {item.src ? (
                              <img
                                src={item.src}
                                alt={item.alt ?? item.title}
                                draggable={false}
                                className="block h-full w-full object-cover"
                              />
                            ) : (
                              item.content
                            )}
                          </span>

                          {/* Hover-only Caption Overlay */}
                          <span className="pointer-events-none absolute inset-x-0 bottom-0 flex translate-y-1 flex-col gap-0.5 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-3.5 pb-3 pt-10 text-white opacity-0 transition-all duration-300 ease-out group-hover/tile:translate-y-0 group-hover/tile:opacity-100 group-focus-visible/tile:translate-y-0 group-focus-visible/tile:opacity-100">
                            <span className="truncate text-sm font-medium">
                              {item.title}
                            </span>
                            <span className="truncate text-xs text-white/75">
                              {item.category}
                            </span>
                          </span>
                        </Link>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              ))}
            </div>
          </div>
        </LayoutGroup>
      </div>
    </section>
  );
}

export default PopularCategories;