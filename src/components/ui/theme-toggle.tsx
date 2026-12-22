"use client";

import { Moon, Sun } from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { flushSync } from "react-dom";
import { cn } from "@/lib/utils";

type ViewTransitionDoc = Document & {
  startViewTransition?: (cb: () => void) => { ready: Promise<void> };
};

interface ThemeToggleProps {
  className?: string;
}

const THEME_KEY = "theme";
const LEGACY_THEME_KEY = "bodlo-theme";
const THEME_EVENT = "bodlo:theme-change";

export function ThemeToggle({ className }: ThemeToggleProps) {
  const toggleRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    try {
      const stored =
        window.localStorage.getItem(THEME_KEY) ||
        window.localStorage.getItem(LEGACY_THEME_KEY);
      if (stored === "dark" || stored === "light") {
        root.classList.toggle("dark", stored === "dark");
      }
    } catch {
      // Ignore storage access errors
    }

    const syncTheme = () => {
      setIsDark(root.classList.contains("dark"));
    };

    syncTheme();
    setMounted(true);

    const observer = new MutationObserver(syncTheme);
    observer.observe(root, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, []);

  const applyTheme = useCallback(() => {
    const nextDark = !document.documentElement.classList.contains("dark");
    setIsDark(nextDark);
    document.documentElement.classList.toggle("dark", nextDark);
    try {
      const value = nextDark ? "dark" : "light";
      window.localStorage.setItem(THEME_KEY, value);
      window.localStorage.setItem(LEGACY_THEME_KEY, value);
    } catch {
      // Ignore storage access errors
    }
    window.dispatchEvent(new Event(THEME_EVENT));
  }, []);

  const onToggle = useCallback(async () => {
    const doc = document as ViewTransitionDoc;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (!doc.startViewTransition || prefersReduced || !toggleRef.current) {
      applyTheme();
      return;
    }

    try {
      await doc.startViewTransition(() => {
        flushSync(() => {
          applyTheme();
        });
      }).ready;

      const { left, top, width, height } =
        toggleRef.current.getBoundingClientRect();
      const centerX = left + width / 2;
      const centerY = top + height / 2;
      const maxDistance = Math.hypot(
        Math.max(centerX, window.innerWidth - centerX),
        Math.max(centerY, window.innerHeight - centerY)
      );

      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${centerX}px ${centerY}px)`,
            `circle(${maxDistance}px at ${centerX}px ${centerY}px)`,
          ],
        },
        {
          duration: 700,
          easing: "ease-in-out",
          pseudoElement: "::view-transition-new(root)",
        }
      );
    } catch {
      // Ignore aborted transitions (e.g., rapid successive clicks)
    }
  }, [applyTheme]);

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      void onToggle();
    }
  };

  const activeDark = mounted ? isDark : false;

  return (
    <div
      ref={toggleRef}
      className={cn(
        "flex h-8 w-16 shrink-0 cursor-pointer rounded-full p-1 outline-none transition-all duration-300 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        activeDark
          ? "border border-zinc-800 bg-zinc-950"
          : "border border-zinc-200 bg-white",
        className
      )}
      onClick={() => void onToggle()}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-label="Toggle theme"
      aria-pressed={activeDark}
    >
      <div className="flex w-full items-center justify-between">
        <div
          className={cn(
            "flex h-6 w-6 items-center justify-center rounded-full transition-transform duration-300",
            activeDark
              ? "translate-x-0 transform bg-zinc-800"
              : "translate-x-8 transform bg-gray-200"
          )}
        >
          {activeDark ? (
            <Moon className="h-4 w-4 text-white" strokeWidth={1.5} />
          ) : (
            <Sun className="h-4 w-4 text-gray-700" strokeWidth={1.5} />
          )}
        </div>
        <div
          className={cn(
            "flex h-6 w-6 items-center justify-center rounded-full transition-transform duration-300",
            activeDark ? "bg-transparent" : "-translate-x-8 transform"
          )}
        >
          {activeDark ? (
            <Sun className="h-4 w-4 text-gray-500" strokeWidth={1.5} />
          ) : (
            <Moon className="h-4 w-4 text-black" strokeWidth={1.5} />
          )}
        </div>
      </div>
    </div>
  );
}

export default ThemeToggle;
