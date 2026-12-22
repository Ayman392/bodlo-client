"use client";

import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { type RefObject, useSyncExternalStore } from "react";
import { formatBDT } from "@/lib/format";

gsap.registerPlugin(useGSAP);

export type CountFormat = "bdt" | "number" | "percent" | "decimal";

const formatCount: Record<CountFormat, (value: number) => string> = {
  bdt: (value) => formatBDT(Math.round(value)),
  number: (value) => Math.round(value).toLocaleString("en-BD"),
  percent: (value) => `${value.toFixed(1)}%`,
  decimal: (value) => value.toFixed(1),
};

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(callback: () => void) {
  const media = window.matchMedia(REDUCED_MOTION_QUERY);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function getReducedMotionSnapshot() {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function getReducedMotionServerSnapshot() {
  return false;
}

function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );
}

export function AnimatedCounter({
  value,
  format = "number",
  className,
}: {
  value: number;
  format?: CountFormat;
  className?: string;
}) {
  const safeValue = Number.isFinite(value) ? value : 0;
  const text = formatCount[format](safeValue);

  return (
    <>
      <span
        data-count-to={safeValue}
        data-count-format={format}
        aria-hidden="true"
        className={className}
      >
        {text}
      </span>
      <span className="sr-only">{text}</span>
    </>
  );
}

export function useDashboardAnimations(
  containerRef: RefObject<HTMLElement | null>,
  deps: unknown[] = []
) {
  const reduced = usePrefersReducedMotion();

  useGSAP(
    () => {
      const layer = containerRef.current;
      if (!layer) return;

      const counts = layer.querySelectorAll<HTMLElement>("[data-count-to]");
      gsap.set(layer, { clearProps: "opacity,filter" });

      if (reduced) {
        counts.forEach((el) => {
          const fmt = (el.dataset.countFormat as CountFormat) || "number";
          const target = Number(el.dataset.countTo ?? 0);
          el.textContent = formatCount[fmt](target);
        });
        return;
      }

      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

      // 1. Container blur-fade reveal
      tl.fromTo(
        layer,
        { opacity: 0.55, filter: "blur(5px)" },
        {
          opacity: 1,
          filter: "blur(0px)",
          clearProps: "opacity,filter",
          duration: 0.32,
        },
        0
      );

      // 2. Staggered card/section entrance
      const enters = layer.querySelectorAll("[data-animate-enter]");
      if (enters.length > 0) {
        tl.from(
          enters,
          {
            y: 18,
            opacity: 0,
            stagger: 0.045,
            duration: 0.5,
            clearProps: "transform,opacity",
          },
          0.035
        );
      }

      // 3. Chart bar reveals
      const bars = layer.querySelectorAll("[data-animate-bar]");
      if (bars.length > 0) {
        tl.from(
          bars,
          {
            scaleY: 0,
            transformOrigin: "center bottom",
            stagger: 0.034,
            duration: 0.46,
            clearProps: "transform",
          },
          0.17
        );
      }

      // 4. Chart line/area clip reveal
      const lines = layer.querySelectorAll("[data-animate-line]");
      if (lines.length > 0) {
        tl.fromTo(
          lines,
          { clipPath: "inset(0 100% 0 0)" },
          {
            clipPath: "inset(0 0% 0 0)",
            duration: 0.74,
            clearProps: "clipPath",
          },
          0.14
        );
      }

      // 5. Progress meter fills
      const fills = layer.querySelectorAll("[data-animate-fill]");
      if (fills.length > 0) {
        tl.from(
          fills,
          {
            scaleX: 0,
            transformOrigin: "left center",
            duration: 0.58,
            stagger: 0.045,
            clearProps: "transform",
          },
          0.18
        );
      }

      // 6. Animated numeric counters
      counts.forEach((el, index) => {
        const fmt = (el.dataset.countFormat as CountFormat) || "number";
        const target = Number(el.dataset.countTo ?? 0);
        const formatter = formatCount[fmt] ?? formatCount.number;
        const counter = { value: 0 };

        tl.to(
          counter,
          {
            value: target,
            duration: 0.75,
            onUpdate: () => {
              el.textContent = formatter(counter.value);
            },
          },
          0.09 + index * 0.02
        );
      });
    },
    { scope: containerRef, dependencies: [...deps, reduced], revertOnUpdate: true }
  );
}
