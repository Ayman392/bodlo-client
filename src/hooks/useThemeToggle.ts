"use client";

import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "bodlo-theme";
const THEME_EVENT = "bodlo:theme-change";

export function useThemeToggle() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored === "dark" || stored === "light") {
        root.classList.toggle("dark", stored === "dark");
      }
    } catch {
      // Ignore storage access errors
    }

    const syncFromDom = () => {
      setIsDark(root.classList.contains("dark"));
    };

    syncFromDom();
    window.addEventListener(THEME_EVENT, syncFromDom);
    return () => window.removeEventListener(THEME_EVENT, syncFromDom);
  }, []);

  const toggleTheme = useCallback(() => {
    const root = document.documentElement;
    const next = !root.classList.contains("dark");
    root.classList.toggle("dark", next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? "dark" : "light");
    } catch {
      // Ignore storage access errors
    }
    setIsDark(next);
    window.dispatchEvent(new Event(THEME_EVENT));
  }, []);

  return { isDark, toggleTheme };
}
