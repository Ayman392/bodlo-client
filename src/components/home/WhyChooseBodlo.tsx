"use client";

import * as React from "react";
import { ShieldCheck } from "lucide-react";

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export type BentoFeatureKey =
  | "verified"
  | "moderated"
  | "payments"
  | "reviews"
  | "assistant";

export interface BentoFeatureCopy {
  title: string;
  description: string;
}

export interface WhyChooseBodloProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "title"> {
  heading?: React.ReactNode;
  features?: Partial<Record<BentoFeatureKey, BentoFeatureCopy>>;
  accent?: string;
  logo?: React.ReactNode;
  liveLabel?: string;
  actionLabel?: string;
  flowLabels?: [string, string, string, string, string];
  fontFamily?: string;
}

const DEFAULT_COPY: Record<BentoFeatureKey, BentoFeatureCopy> = {
  verified: {
    title: "Verified Sellers",
    description:
      "Every seller submits an application and is reviewed by an admin before they can list items.",
  },
  moderated: {
    title: "Moderated Listings",
    description:
      "All new products go through approval before appearing on the public marketplace.",
  },
  payments: {
    title: "Secure Payments",
    description:
      "Server-verified SSLCommerz checkout with unique transaction IDs and downloadable receipts.",
  },
  reviews: {
    title: "Community Reviews",
    description:
      "Only buyers with delivered orders can leave ratings and feedback—one verified review per order.",
  },
  assistant: {
    title: "AI Shopping Assistant",
    description:
      "Ask Bodlo Assistant in plain language to find matching listings, categories, and pricing from live data.",
  },
};

const mix = (pct: number, other: string) =>
  `color-mix(in srgb, var(--bf-accent) ${pct}%, ${other})`;

const STYLES = `
@keyframes bf-ping { 0% { transform: scale(1); opacity: .6 } 75%, 100% { transform: scale(2.4); opacity: 0 } }
@keyframes bf-halo { 0%, 100% { transform: scale(1); opacity: 1 } 50% { transform: scale(1.09); opacity: .55 } }
@keyframes bf-float { 0%, 100% { transform: translateY(0) rotate(var(--bf-r, 0deg)) } 50% { transform: translateY(-7px) rotate(calc(var(--bf-r, 0deg) + 5deg)) } }
@keyframes bf-dash { from { stroke-dashoffset: 116 } to { stroke-dashoffset: 0 } }
@keyframes bf-breathe { 0%, 100% { transform: scale(1); opacity: 1 } 50% { transform: scale(1.06); opacity: .8 } }
@keyframes bf-cursor {
  0% { transform: translate(124px, 86px); opacity: 0 }
  10% { opacity: 1 }
  38%, 42% { transform: translate(50px, 9px) scale(1) }
  46% { transform: translate(50px, 9px) scale(.84) }
  52%, 68% { transform: translate(50px, 9px) scale(1); opacity: 1 }
  100% { transform: translate(130px, 78px); opacity: 0 }
}
@keyframes bf-press { 0%, 43% { transform: scale(1) } 47% { transform: scale(.95) } 57%, 100% { transform: scale(1) } }
@keyframes bf-ripple { 0%, 45% { transform: scale(1); opacity: 0 } 47% { opacity: .6 } 72%, 100% { transform: scale(1.32, 1.85); opacity: 0 } }
.bf-root [data-bf-anim] { animation-play-state: paused; }
.bf-root[data-inview="true"] [data-bf-anim] { animation-play-state: running; }
.bf-origin { transform-box: fill-box; transform-origin: center; }
@media (prefers-reduced-motion: reduce) {
  .bf-root [data-bf-anim] { animation: none !important; }
  .bf-root [data-bf-enter] { transition: none !important; }
}
`;

function DefaultLogo() {
  return <ShieldCheck className="h-[50%] w-[50%] text-white" strokeWidth={2.2} />;
}

function AccentTile({
  size,
  radius,
  children,
}: {
  size: number;
  radius: number;
  children: React.ReactNode;
}) {
  return (
    <div
      className="relative flex items-center justify-center"
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        background: `linear-gradient(150deg, ${mix(78, "#fff")}, var(--bf-accent) 55%, ${mix(85, "#000")})`,
        boxShadow: `inset 0 1px 0 rgba(255,255,255,.55), inset 0 -2px 6px ${mix(60, "#000")}, 0 10px 24px -8px ${mix(70, "transparent")}`,
      }}
    >
      {children}
    </div>
  );
}

/* ------------------------------- 1 · Verified Sellers ------------------------------- */

const SELLER_GLYPHS: React.ReactNode[] = [
  <svg key="a" viewBox="0 0 28 28" className="h-6 w-6">
    <path d="M14 5 23 21H5z" fill="none" stroke="#60a5fa" strokeWidth="2.4" strokeLinejoin="round" />
  </svg>,
  <svg key="b" viewBox="0 0 28 28" className="h-6 w-6">
    <circle cx="14" cy="11" r="4.5" fill="#a78bfa" />
    <path d="M6.5 22c1.5-4 13.5-4 15 0" fill="none" stroke="#a78bfa" strokeWidth="2.4" strokeLinecap="round" />
  </svg>,
  <svg key="c" viewBox="0 0 28 28" className="h-6 w-6">
    <rect x="6" y="7" width="16" height="14" rx="3" fill="none" stroke="#38bdf8" strokeWidth="2.4" />
    <path d="M10 14h8" stroke="#38bdf8" strokeWidth="2.4" strokeLinecap="round" />
  </svg>,
  <svg key="d" viewBox="0 0 28 28" className="h-6 w-6">
    <circle cx="14" cy="14" r="8" fill="none" stroke="#fbbf24" strokeWidth="2.4" />
    <path d="m10.5 14 2.5 2.5 4.5-5" fill="none" stroke="#fbbf24" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>,
  <svg key="e" viewBox="0 0 28 28" className="h-6 w-6">
    <path d="M14 5v18M5 14h18" stroke="#34d399" strokeWidth="2.8" strokeLinecap="round" />
  </svg>,
  <svg key="f" viewBox="0 0 28 28" className="h-6 w-6">
    <rect x="6" y="6" width="7" height="7" rx="2" fill="#f472b6" />
    <rect x="15" y="6" width="7" height="7" rx="2" fill="#f472b6" fillOpacity=".55" />
    <rect x="6" y="15" width="7" height="7" rx="2" fill="#f472b6" fillOpacity=".55" />
    <rect x="15" y="15" width="7" height="7" rx="2" fill="#f472b6" />
  </svg>,
];

const TILE = 52;
const STEP = 92;

function VerifiedArt({ logo }: { logo: React.ReactNode }) {
  const n = SELLER_GLYPHS.length;
  const keyframes = React.useMemo(() => {
    let kf = "";
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 100;
      const b = ((i + 0.6) / n) * 100;
      kf += `${a.toFixed(3)}%, ${b.toFixed(3)}% { transform: translateX(${-i * STEP}px); } `;
    }
    kf += `100% { transform: translateX(${-n * STEP}px); }`;
    return `@keyframes bf-track { ${kf} }`;
  }, [n]);
  const tiles = [...SELLER_GLYPHS, ...SELLER_GLYPHS, ...SELLER_GLYPHS, ...SELLER_GLYPHS];
  const mask =
    "linear-gradient(90deg, transparent 0%, #000 18%, #000 calc(50% - 68px), transparent calc(50% - 58px), transparent calc(50% + 58px), #000 calc(50% + 68px), #000 82%, transparent 100%)";

  return (
    <div className="absolute inset-0">
      <style>{keyframes}</style>
      <div className="absolute inset-0" style={{ maskImage: mask, WebkitMaskImage: mask }}>
        <div
          className="absolute left-1/2 top-1/2"
          style={{ marginLeft: -(n * STEP + TILE / 2), marginTop: -TILE / 2 }}
        >
          <div
            data-bf-anim
            className="flex"
            style={{
              gap: STEP - TILE,
              animation: `bf-track ${n * 1.9}s cubic-bezier(.7,0,.25,1) infinite`,
            }}
          >
            {tiles.map((glyph, i) => (
              <div
                key={i}
                className="flex shrink-0 items-center justify-center rounded-[15px] border border-[#1b7a53]/15 bg-[#fbfdfb] shadow-sm dark:border-[#1b7a53]/25 dark:bg-[#111e18]"
                style={{ width: TILE, height: TILE }}
              >
                {glyph}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <span
          data-bf-anim
          className="absolute left-1/2 top-1/2 -ml-[66px] -mt-[66px] h-[132px] w-[132px] rounded-[36px]"
          style={{
            background: mix(14, "transparent"),
            animation: "bf-halo 3.2s ease-in-out infinite",
          }}
        />
        <span
          data-bf-anim
          className="absolute left-1/2 top-1/2 -ml-[54px] -mt-[54px] h-[108px] w-[108px] rounded-[30px]"
          style={{
            background: mix(24, "transparent"),
            animation: "bf-halo 3.2s ease-in-out .35s infinite",
          }}
        />
        <AccentTile size={84} radius={24}>
          {logo}
        </AccentTile>
      </div>
    </div>
  );
}

/* ------------------------------- 2 · Moderated Listings ------------------------------- */

const GAUGE = { cx: 130, cy: 132, r: 92, segments: 5 };

function gaugePoint(deg: number, r: number) {
  const a = (deg * Math.PI) / 180;
  const x = Number((GAUGE.cx + r * Math.cos(a)).toFixed(2));
  const y = Number((GAUGE.cy + r * Math.sin(a)).toFixed(2));
  return [x, y] as const;
}

function useTween(target: number, ms = 1000) {
  const [value, setValue] = React.useState(target);
  const current = React.useRef(target);
  React.useEffect(() => {
    const from = current.current;
    const start = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const t = Math.min((now - start) / ms, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      current.current = from + (target - from) * eased;
      setValue(current.current);
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return value;
}

function GaugeArt({ value, liveLabel }: { value: number; liveLabel: string }) {
  const shown = useTween(value);
  const span = 180 / GAUGE.segments;
  const fade = "linear-gradient(to bottom, #000 62%, transparent 98%)";
  const shades = [
    mix(55, "#0a2e1f"),
    mix(78, "#0a2e1f"),
    "var(--bf-accent)",
    mix(80, "#fff"),
    mix(60, "#fff"),
  ];

  return (
    <div className="absolute inset-0">
      <div className="absolute left-5 top-4 flex items-center gap-2 text-[13px] font-medium text-zinc-700 dark:text-zinc-300">
        <span className="relative flex h-2.5 w-2.5">
          <span
            data-bf-anim
            className="absolute inset-0 rounded-full"
            style={{
              background: "var(--bf-accent)",
              animation: "bf-ping 1.8s cubic-bezier(0,0,.2,1) infinite",
            }}
          />
          <span
            className="relative h-2.5 w-2.5 rounded-full"
            style={{ background: "var(--bf-accent)" }}
          />
        </span>
        {liveLabel}
      </div>
      <div
        className="absolute right-5 top-4 rounded-full px-2.5 py-0.5 text-[12px] font-semibold tabular-nums"
        style={{
          color: "var(--bf-accent)",
          background: mix(14, "transparent"),
        }}
      >
        {Math.min(99, Math.round(shown * 100))}%
      </div>

      <div
        className="absolute inset-x-0 bottom-0 flex justify-center"
        style={{ maskImage: fade, WebkitMaskImage: fade }}
      >
        <svg
          viewBox="0 0 260 150"
          className="w-[290px] max-w-[94%] text-zinc-900 dark:text-zinc-100"
          aria-hidden
        >
          {shades.map((color, i) => {
            const a0 = 180 + i * span + 1.2;
            const a1 = 180 + (i + 1) * span - 1.2;
            const [x0, y0] = gaugePoint(a0, GAUGE.r);
            const [x1, y1] = gaugePoint(a1, GAUGE.r);
            const lit = value * GAUGE.segments > i + 0.15;
            return (
              <path
                key={i}
                d={`M${x0} ${y0} A${GAUGE.r} ${GAUGE.r} 0 0 1 ${x1} ${y1}`}
                fill="none"
                strokeWidth="30"
                style={{
                  stroke: color,
                  opacity: lit ? 1 : 0.24,
                  transition: "opacity .7s ease",
                }}
              />
            );
          })}

          <path
            d={`M${GAUGE.cx - 70} ${GAUGE.cy} A70 70 0 0 1 ${GAUGE.cx + 70} ${GAUGE.cy} Z`}
            className="fill-zinc-100 stroke-zinc-200 dark:fill-zinc-900 dark:stroke-zinc-800"
            strokeWidth="1"
          />
          {Array.from({ length: 13 }, (_, i) => {
            const [x0, y0] = gaugePoint(180 + i * 15, 62);
            const [x1, y1] = gaugePoint(180 + i * 15, i % 3 === 0 ? 54 : 58);
            return (
              <line
                key={i}
                x1={x0}
                y1={y0}
                x2={x1}
                y2={y1}
                stroke="currentColor"
                strokeOpacity={i % 3 === 0 ? 0.35 : 0.18}
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            );
          })}
          <path
            d={`M${GAUGE.cx - 36} ${GAUGE.cy} A36 36 0 0 1 ${GAUGE.cx + 36} ${GAUGE.cy} Z`}
            className="fill-[#fbfdfb] stroke-zinc-200 dark:fill-[#111e18] dark:stroke-zinc-800"
            strokeWidth="1"
          />

          <g transform={`translate(${GAUGE.cx} ${GAUGE.cy})`}>
            <g
              style={{
                transform: `rotate(${-90 + value * 180}deg)`,
                transition: "transform 1.25s cubic-bezier(.3,1.5,.5,1)",
                filter: "drop-shadow(0 2px 3px rgba(0,0,0,.28))",
              }}
            >
              <path
                d="M-4.5 0 L-1 -84 Q0 -87 1 -84 L4.5 0 Z"
                fill="currentColor"
                fillOpacity=".88"
              />
            </g>
            <circle
              r="9"
              className="fill-[#fbfdfb] dark:fill-[#111e18]"
              stroke="currentColor"
              strokeOpacity=".8"
              strokeWidth="3"
            />
          </g>
        </svg>
      </div>
    </div>
  );
}

/* ------------------------------- 3 · Secure Payments ------------------------------- */

function PaymentArt({ label }: { label: string }) {
  const loop = "4.4s";
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <span
        data-bf-anim
        className="absolute h-9 w-44 translate-y-7 rounded-[100%] blur-xl"
        style={{
          background: mix(48, "transparent"),
          animation: "bf-breathe 4.4s ease-in-out infinite",
        }}
      />
      <div className="relative">
        <span
          data-bf-anim
          className="absolute inset-0 rounded-full"
          style={{
            border: "2px solid var(--bf-accent)",
            animation: `bf-ripple ${loop} ease-out infinite`,
          }}
        />
        <div
          data-bf-anim
          className="relative inline-flex select-none items-center gap-2 rounded-full px-5 py-2.5 text-[14px] font-semibold text-white"
          style={{
            background: `linear-gradient(180deg, ${mix(86, "#fff")}, ${mix(90, "#000")})`,
            boxShadow: `inset 0 1px 0 rgba(255,255,255,.45), inset 0 -1px 0 rgba(0,0,0,.12), 0 10px 22px -8px ${mix(85, "transparent")}`,
            textShadow: "0 1px 1px rgba(0,0,0,.18)",
            animation: `bf-press ${loop} ease-in-out infinite`,
          }}
        >
          <svg
            viewBox="0 0 20 20"
            className="h-[17px] w-[17px]"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            aria-hidden
          >
            <rect x="2.5" y="4.5" width="15" height="11" rx="2" />
            <path d="M2.5 8.5h15" strokeLinecap="round" />
            <path d="M6 12h4" strokeLinecap="round" />
          </svg>
          {label}
        </div>
        <svg
          data-bf-anim
          viewBox="0 0 24 24"
          className="absolute left-1/2 top-1/2 h-6 w-6"
          style={{
            animation: `bf-cursor ${loop} cubic-bezier(.5,0,.2,1) infinite`,
            filter: "drop-shadow(0 3px 4px rgba(0,0,0,.3))",
            transformOrigin: "2px 2px",
          }}
          aria-hidden
        >
          <path
            d="M4 2.5 19.5 11l-6.8 1.9L10 19.8z"
            className="fill-zinc-900 stroke-white dark:fill-white dark:stroke-zinc-950"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  );
}

/* ------------------------------- 4 · Community Reviews ------------------------------- */

const BADGES: Array<{
  x: number;
  y: number;
  size: number;
  color: string;
  glyph: string;
  r: number;
  d: number;
}> = [
  { x: -136, y: -86, size: 40, color: "#f59e0b", glyph: "★", r: -12, d: 4.6 },
  { x: -84, y: -138, size: 36, color: "#0ea5e9", glyph: "5", r: 8, d: 5.4 },
  { x: -26, y: -124, size: 46, color: "accent", glyph: "✓", r: -4, d: 5 },
  { x: 36, y: -154, size: 38, color: "#10b981", glyph: "★", r: 10, d: 4.2 },
  { x: 88, y: -120, size: 42, color: "#8b5cf6", glyph: "4.9", r: -8, d: 5.8 },
  { x: 140, y: -96, size: 34, color: "#f43f5e", glyph: "♥", r: 14, d: 4.9 },
];

function ReviewsArt({ seen, font }: { seen: boolean; font: string }) {
  const shadeId = React.useId();
  const fade = "linear-gradient(to bottom, #000 70%, transparent 100%)";
  return (
    <div className="absolute inset-0" style={{ maskImage: fade, WebkitMaskImage: fade }}>
      <div
        data-bf-anim
        className="absolute inset-0"
        style={{
          animation: "bf-breathe 6s ease-in-out infinite",
          transformOrigin: "50% 100%",
        }}
      >
        <span
          className="absolute bottom-0 left-1/2 h-[420px] w-[420px] -translate-x-1/2 translate-y-1/2 rounded-full"
          style={{ background: mix(18, "transparent") }}
        />
        <span
          className="absolute bottom-0 left-1/2 h-[330px] w-[330px] -translate-x-1/2 translate-y-1/2 rounded-full"
          style={{ background: mix(24, "transparent") }}
        />
        <span className="absolute bottom-0 left-1/2 h-[236px] w-[236px] -translate-x-1/2 translate-y-1/2 rounded-full bg-[#fbfdfb] dark:bg-[#111e18]" />
      </div>

      <div className="absolute bottom-0 left-1/2 z-10">
        {BADGES.map((badge, i) => {
          const color = badge.color === "accent" ? "var(--bf-accent)" : badge.color;
          return (
            <div
              key={i}
              data-bf-enter
              className="absolute"
              style={{
                left: badge.x - badge.size / 2,
                top: badge.y - badge.size / 2,
                width: badge.size,
                height: badge.size,
                opacity: seen ? 1 : 0,
                transform: seen
                  ? "translate(0, 0) scale(1)"
                  : `translate(${-badge.x * 0.8}px, ${-badge.y - 10}px) scale(.25)`,
                transition: `transform .95s cubic-bezier(.3,1.45,.5,1) ${0.35 + i * 0.09}s, opacity .4s ease ${0.35 + i * 0.09}s`,
              }}
            >
              <div
                data-bf-anim
                className="flex h-full w-full items-center justify-center rounded-full font-bold text-white ring-[3px] ring-[#fbfdfb] dark:ring-[#111e18]"
                style={{
                  ["--bf-r" as string]: `${badge.r}deg`,
                  fontFamily: font,
                  fontSize: badge.glyph.length > 1 ? badge.size * 0.32 : badge.size * 0.44,
                  background: `radial-gradient(circle at 32% 26%, color-mix(in srgb, ${color} 70%, #fff), ${color} 58%, color-mix(in srgb, ${color} 78%, #000))`,
                  boxShadow:
                    "inset 0 0 0 1.5px rgba(255,255,255,.28), 0 8px 16px -6px rgba(0,0,0,.35)",
                  animation: `bf-float ${badge.d}s ease-in-out ${-i * 0.7}s infinite`,
                }}
              >
                {badge.glyph}
              </div>
            </div>
          );
        })}
      </div>

      <svg
        viewBox="0 0 240 132"
        className="absolute bottom-[-22px] left-1/2 z-20 w-[236px] -translate-x-1/2 text-zinc-900 dark:text-zinc-100"
        stroke="currentColor"
        strokeOpacity=".14"
        strokeLinejoin="round"
        aria-hidden
      >
        <defs>
          <linearGradient id={shadeId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="currentColor" stopOpacity=".015" />
            <stop offset="1" stopColor="currentColor" stopOpacity=".1" />
          </linearGradient>
        </defs>
        <path d="M52 30h136l10 18H42z" className="fill-[#fbfdfb] dark:fill-[#111e18]" />
        <path d="M52 30h136l10 18H42z" fill="#000" fillOpacity=".1" />
        <path d="M42 48 16 40l12-20 24 10z" className="fill-[#fbfdfb] dark:fill-[#111e18]" />
        <path d="M198 48l28-14-14-20-24 16z" className="fill-[#fbfdfb] dark:fill-[#111e18]" />
        <rect x="42" y="48" width="156" height="86" className="fill-[#fbfdfb] dark:fill-[#111e18]" />
        <rect x="42" y="48" width="156" height="86" fill={`url(#${shadeId})`} />
      </svg>
    </div>
  );
}

/* ------------------------------- 5 · AI Shopping Assistant ------------------------------- */

const FLOW: Array<{
  chip?: { x: number; y: number; w: number; color: string };
  d: string;
  dot: [number, number];
}> = [
  {
    chip: { x: 26, y: 50, w: 96, color: "#f59e0b" },
    d: "M122 62H150Q160 62 160 72V84Q160 94 170 94H196",
    dot: [122, 62],
  },
  {
    chip: { x: 316, y: 26, w: 102, color: "#3b82f6" },
    d: "M316 38H300Q290 38 290 48V78Q290 88 280 88H264",
    dot: [316, 38],
  },
  {
    chip: { x: 348, y: 96, w: 88, color: "#10b981" },
    d: "M348 108H264",
    dot: [348, 108],
  },
  {
    chip: { x: 324, y: 160, w: 92, color: "#8b5cf6" },
    d: "M324 172H300Q290 172 290 162V138Q290 128 280 128H264",
    dot: [324, 172],
  },
  {
    chip: { x: 46, y: 150, w: 78, color: "#ec4899" },
    d: "M124 162H150Q160 162 160 152V132Q160 122 170 122H196",
    dot: [124, 162],
  },
  { d: "M150 20H220Q230 20 230 30V74", dot: [150, 20] },
  { d: "M84 108H196", dot: [84, 108] },
];

function FlowArt({ labels, logo }: { labels: string[]; logo: React.ReactNode }) {
  const tileId = React.useId();
  return (
    <div className="absolute inset-0 flex items-center justify-center px-3">
      <svg
        viewBox="0 0 460 210"
        className="w-full max-w-[470px] text-zinc-900 dark:text-zinc-100"
        aria-hidden
      >
        <defs>
          <linearGradient id={tileId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: mix(76, "#fff") }} />
            <stop offset=".55" style={{ stopColor: "var(--bf-accent)" }} />
            <stop offset="1" style={{ stopColor: mix(85, "#000") }} />
          </linearGradient>
        </defs>

        {FLOW.map((item, i) => (
          <g key={i}>
            <path
              d={item.d}
              fill="none"
              stroke="currentColor"
              strokeOpacity=".16"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              data-bf-anim
              d={item.d}
              fill="none"
              pathLength={100}
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="11 100"
              style={{
                stroke: "var(--bf-accent)",
                animation: `bf-dash ${2.6 + (i % 3) * 0.5}s linear ${-i * 0.55}s infinite`,
              }}
            />
            <circle
              cx={item.dot[0]}
              cy={item.dot[1]}
              r="3"
              className="fill-[#fbfdfb] dark:fill-[#111e18]"
              stroke="currentColor"
              strokeOpacity=".3"
              strokeWidth="1.5"
            />
          </g>
        ))}

        {FLOW.map((item, i) =>
          item.chip ? (
            <g key={`chip-${i}`}>
              <rect
                x={item.chip.x}
                y={item.chip.y}
                width={item.chip.w}
                height="24"
                rx="12"
                className="fill-[#fbfdfb] dark:fill-[#111e18]"
              />
              <rect
                x={item.chip.x}
                y={item.chip.y}
                width={item.chip.w}
                height="24"
                rx="12"
                fill={item.chip.color}
                fillOpacity=".15"
              />
              <text
                x={item.chip.x + item.chip.w / 2}
                y={item.chip.y + 12.5}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="11.5"
                fontWeight="500"
                style={{
                  fill: `color-mix(in srgb, ${item.chip.color} 78%, currentColor)`,
                }}
              >
                {labels[i]}
              </text>
            </g>
          ) : null
        )}

        <rect
          data-bf-anim
          x="184"
          y="62"
          width="92"
          height="92"
          rx="26"
          className="bf-origin"
          style={{
            fill: mix(18, "transparent"),
            animation: "bf-halo 3.2s ease-in-out infinite",
          }}
        />
        <rect x="196" y="74" width="68" height="68" rx="19" fill={`url(#${tileId})`} />
        <rect
          x="196.5"
          y="74.5"
          width="67"
          height="67"
          rx="18.5"
          fill="none"
          stroke="#fff"
          strokeOpacity=".4"
        />
        <foreignObject x="196" y="74" width="68" height="68">
          <div className="flex h-full w-full items-center justify-center">{logo}</div>
        </foreignObject>
      </svg>
    </div>
  );
}

/* -------------------------------------- Main Component -------------------------------------- */

const GAUGE_SEQUENCE = [0.84, 0.72, 0.94, 0.88];

export function WhyChooseBodlo({
  heading = (
    <>
      Why choose Bodlo
      <br />
      for pre-owned goods
    </>
  ),
  features,
  accent = "#1b7a53",
  logo,
  liveLabel = "Admin review",
  actionLabel = "Pay via SSLCommerz",
  flowLabels = ["Live Search", "Categories", "Fair Price", "AI Match", "Listings"],
  fontFamily = 'var(--font-inter), "Inter", ui-sans-serif, system-ui, sans-serif',
  className,
  style,
  ...props
}: WhyChooseBodloProps) {
  const ref = React.useRef<HTMLElement>(null);
  const [inView, setInView] = React.useState(false);
  const [seen, setSeen] = React.useState(false);
  const [gauge, setGauge] = React.useState(0.18);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
        if (entry.isIntersecting) setSeen(true);
      },
      { threshold: 0.12 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  React.useEffect(() => {
    if (!inView) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let i = 0;
    const first = window.setTimeout(() => setGauge(GAUGE_SEQUENCE[0]), 350);
    if (still) return () => window.clearTimeout(first);
    const id = window.setInterval(() => {
      i = (i + 1) % GAUGE_SEQUENCE.length;
      setGauge(GAUGE_SEQUENCE[i]);
    }, 2700);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [inView]);

  const copy = { ...DEFAULT_COPY, ...features };
  const mark = logo ?? <DefaultLogo />;

  const enter = (
    index: number
  ): React.HTMLAttributes<HTMLElement> & { "data-bf-enter": true } => ({
    "data-bf-enter": true,
    style: {
      opacity: seen ? 1 : 0,
      transform: seen ? "none" : "translateY(18px)",
      filter: seen ? "none" : "blur(6px)",
      transition: `opacity .7s ease ${index * 0.08}s, transform .8s cubic-bezier(.2,.7,.2,1) ${index * 0.08}s, filter .7s ease ${index * 0.08}s`,
    },
  });

  const cards: Array<{ key: BentoFeatureKey; wide: boolean; art: React.ReactNode }> = [
    { key: "verified", wide: false, art: <VerifiedArt logo={mark} /> },
    { key: "moderated", wide: false, art: <GaugeArt value={gauge} liveLabel={liveLabel} /> },
    { key: "payments", wide: false, art: <PaymentArt label={actionLabel} /> },
    { key: "reviews", wide: true, art: <ReviewsArt seen={seen} font={fontFamily} /> },
    { key: "assistant", wide: true, art: <FlowArt labels={flowLabels} logo={mark} /> },
  ];

  return (
    <section
      ref={ref}
      data-inview={inView}
      className={cn(
        "bf-root relative w-full bg-transparent px-4 py-14 font-sans text-zinc-900 transition-colors duration-300 dark:bg-transparent dark:text-zinc-100 sm:px-6 sm:py-20",
        className
      )}
      style={{ ["--bf-accent" as string]: accent, ...style }}
      {...props}
    >
      <style>{STYLES}</style>
      <div className="mx-auto max-w-[1040px] rounded-[2.25rem] border border-[#1b7a53]/15 bg-[#ebf3ee]/70 px-4 pb-4 pt-10 dark:border-[#1b7a53]/25 dark:bg-[#0f1c16]/70 sm:px-9 sm:pb-9 sm:pt-14">
        <h2
          {...enter(0)}
          className="mx-auto max-w-2xl text-balance text-center text-[2rem] font-semibold leading-[1.1] tracking-[-0.02em] sm:text-[2.75rem]"
          style={{ ...enter(0).style, fontFamily }}
        >
          {heading}
        </h2>

        <div className="mt-9 grid grid-cols-1 gap-3.5 sm:mt-12 md:grid-cols-6 md:gap-4">
          {cards.map((card, i) => (
            <article
              key={card.key}
              {...enter(i + 1)}
              className={cn(
                "group relative flex flex-col overflow-hidden rounded-[1.75rem] border border-[#1b7a53]/15 bg-[#fbfdfb] text-zinc-900 shadow-sm transition-shadow hover:shadow-lg dark:border-[#1b7a53]/25 dark:bg-[#111e18] dark:text-zinc-100",
                card.wide ? "md:col-span-3" : "md:col-span-2"
              )}
            >
              <div
                className={cn(
                  "relative w-full overflow-hidden",
                  card.wide ? "h-[214px]" : "h-[204px]"
                )}
              >
                {card.art}
              </div>
              <div className="relative px-6 pb-6 pt-1">
                <h3
                  className="text-[17px] font-semibold leading-snug tracking-[-0.01em]"
                  style={{ fontFamily }}
                >
                  {copy[card.key].title}
                </h3>
                <p className="mt-1.5 text-pretty text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {copy[card.key].description}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default WhyChooseBodlo;
