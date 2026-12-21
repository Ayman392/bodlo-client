"use client";

import * as React from "react";

function rng(seed: number) {
  let a = (Number.isFinite(seed) ? Math.floor(seed) : 0) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Exact matte paper-white background extracted from BodloFooter.tsx:
 * - #f4f8f5 base (dark mode: #0b1410)
 * - Soft radial vignette (mix-blend-mode: multiply)
 * - Procedural 160x160 canvas grain tile (rng seed 42) at opacity 0.32
 */
export function PaperCanvasBackground() {
  const [grain, setGrain] = React.useState("");

  React.useEffect(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 160;
    const g = c.getContext("2d");
    if (!g) return;
    const img = g.createImageData(160, 160);
    const r = rng(42);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = r() < 0.5 ? 0 : 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = Math.floor(r() * 44);
    }
    g.putImageData(img, 0, 0);
    setGrain(c.toDataURL());
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 bg-[#f4f8f5] transition-colors duration-300 dark:bg-[#0b1410]"
    >
      {/* Subtle radial vignette matching BodloFooter */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 75% 75% at 50% 60%, transparent 45%, rgba(10, 36, 24, 0.07) 100%)",
          mixBlendMode: "multiply",
        }}
      />

      {/* Exact 160x160 canvas grain from BodloFooter */}
      {grain && (
        <div
          className="absolute inset-0 opacity-[0.32] dark:opacity-[0.18]"
          style={{
            backgroundImage: `url(${grain})`,
            backgroundRepeat: "repeat",
            backgroundSize: "160px 160px",
          }}
        />
      )}
    </div>
  );
}

export default PaperCanvasBackground;
