"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

// Combined component for 404 page
export default function NotFoundPage() {
  return (
    <div className="fixed inset-0 z-[9999] flex h-screen w-screen items-center justify-center overflow-hidden bg-[#1b7a53] dark:bg-emerald-950">
      <MessageDisplay />
      <CharactersAnimation />
      <CircleAnimation />
    </div>
  );
}

// 1. Message Display Component
function MessageDisplay() {
  const router = useRouter();
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(true);
    }, 1200);

    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="absolute z-[100] flex h-[90%] w-[90%] flex-col items-center justify-center">
      <div
        className={`flex flex-col items-center transition-opacity duration-500 ${
          isVisible ? "opacity-100" : "opacity-0"
        }`}
      >
        <div className="m-[1%] text-[35px] font-semibold text-foreground">
          Page Not Found
        </div>
        <div className="m-[1%] text-[80px] font-bold text-foreground">
          404
        </div>
        <div className="m-[1%] w-1/2 min-w-[40%] text-center text-[15px] text-muted-foreground">
          The page you are looking for might have been removed, had its name
          changed, or is temporarily unavailable.
        </div>
        <div className="mt-8 flex gap-6">
          <button
            type="button"
            onClick={() => router.back()}
            className="group flex h-auto cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-6 py-2 text-base font-medium text-foreground transition-all duration-300 ease-in-out hover:scale-105 hover:bg-muted"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="transition-transform group-hover:-translate-x-1"
            >
              <path d="m12 19-7-7 7-7" />
              <path d="M19 12H5" />
            </svg>
            Go Back
          </button>
          <button
            type="button"
            onClick={() => router.push("/")}
            className="group flex h-auto cursor-pointer items-center gap-2 rounded-lg bg-[#1b7a53] px-6 py-2 text-base font-medium text-white transition-all duration-300 ease-in-out hover:scale-105 hover:bg-[#145e40]"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="transition-transform group-hover:translate-x-0.5"
            >
              <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
            Go Home
          </button>
        </div>
      </div>
    </div>
  );
}

// 2. Characters Animation Component
type StickFigure = {
  top?: string;
  bottom?: string;
  src: string;
  transform?: string;
  speedX: number;
  speedRotation?: number;
};

function CharactersAnimation() {
  const charactersRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Define stick figures with their properties
    const stickFigures: StickFigure[] = [
      {
        top: "0%",
        src: "https://cdn.21st.dev/assets/mirror/54/54f366bdbf75b7a2d3b9f2264c3ada12aefcaf6e6a467bcecc856ffcd686e52e.svg",
        transform: "rotateZ(-90deg)",
        speedX: 1500,
      },
      {
        top: "10%",
        src: "https://cdn.21st.dev/assets/mirror/7e/7e48603d6fd3fac9720b25b4b6a06d107feea2d21ef8fa0720921808b9808514.svg",
        speedX: 3000,
        speedRotation: 2000,
      },
      {
        top: "20%",
        src: "https://cdn.21st.dev/assets/mirror/4f/4fd3a604a36cc8811c341ef3221010ed11e2563d4add29901922d7464c28c186.svg",
        speedX: 5000,
        speedRotation: 1000,
      },
      {
        top: "25%",
        src: "https://cdn.21st.dev/assets/mirror/54/54f366bdbf75b7a2d3b9f2264c3ada12aefcaf6e6a467bcecc856ffcd686e52e.svg",
        speedX: 2500,
        speedRotation: 1500,
      },
      {
        top: "35%",
        src: "https://cdn.21st.dev/assets/mirror/54/54f366bdbf75b7a2d3b9f2264c3ada12aefcaf6e6a467bcecc856ffcd686e52e.svg",
        speedX: 2000,
        speedRotation: 300,
      },
      {
        bottom: "5%",
        src: "https://cdn.21st.dev/assets/mirror/66/668d66f4c4d1dbc5c421692b4e5ad644c0f11f0327da214bcae21f78816c6b2f.svg",
        speedX: 0, // No horizontal movement
      },
    ];

    const container = charactersRef.current;
    if (!container) return;

    const buildCharacters = () => {
      container.innerHTML = "";

      // Create and animate each stick figure
      stickFigures.forEach((figure, index) => {
        const stick = document.createElement("img");
        stick.className = "characters dark:invert dark:opacity-85";
        stick.alt = "";
        stick.setAttribute("aria-hidden", "true");
        stick.style.position = "absolute";
        stick.style.width = "18%";
        stick.style.height = "18%";

        // Set position
        if (figure.top) stick.style.top = figure.top;
        if (figure.bottom) stick.style.bottom = figure.bottom;

        // Set image source
        stick.src = figure.src;

        // Set initial transform if specified
        if (figure.transform) stick.style.transform = figure.transform;

        // Append to the container
        container.appendChild(stick);

        // Skip animation for the last figure (index 5)
        if (index === 5) return;

        // Horizontal movement animation
        stick.animate([{ left: "100%" }, { left: "-20%" }], {
          duration: figure.speedX,
          easing: "linear",
          fill: "forwards",
        });

        // Skip rotation for the first figure (index 0)
        if (index === 0) return;

        // Rotation animation
        if (figure.speedRotation) {
          stick.animate(
            [{ transform: "rotate(0deg)" }, { transform: "rotate(-360deg)" }],
            {
              duration: figure.speedRotation,
              iterations: Infinity,
              easing: "linear",
            }
          );
        }
      });
    };

    buildCharacters();

    const handleResize = () => {
      buildCharacters();
    };

    window.addEventListener("resize", handleResize);

    // Cleanup function
    return () => {
      window.removeEventListener("resize", handleResize);
      container.innerHTML = "";
    };
  }, []);

  return (
    <div
      ref={charactersRef}
      className="pointer-events-none absolute h-[95%] w-[99%]"
    />
  );
}

// 3. Circle Animation Component
interface Circulo {
  x: number;
  y: number;
  size: number;
}

function resolveBgColor(): string {
  const isDark = document.documentElement.classList.contains("dark");
  const fallback = isDark ? "#0b1410" : "#f4f8f5";
  const computed = getComputedStyle(document.body).backgroundColor;
  if (
    !computed ||
    computed === "transparent" ||
    computed === "rgba(0, 0, 0, 0)"
  ) {
    return fallback;
  }
  return computed;
}

function CircleAnimation() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestIdRef = useRef<number | undefined>(undefined);
  const timerRef = useRef(0);
  const circulosRef = useRef<Circulo[]>([]);
  const fillColorRef = useRef<string>("#f4f8f5");

  // Initialize canvas and start animation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    fillColorRef.current = resolveBgColor();

    const initArr = () => {
      circulosRef.current = [];

      for (let index = 0; index < 300; index++) {
        const randomX =
          Math.floor(Math.random() * (canvas.width * 3 - canvas.width * 1.2 + 1)) +
          canvas.width * 1.2;

        const randomY =
          Math.floor(Math.random() * (canvas.height - canvas.height * -0.2 + 1)) +
          canvas.height * -0.2;

        const size = canvas.width / 1000;

        circulosRef.current.push({ x: randomX, y: randomY, size });
      }
    };

    const paintCurrentCircles = () => {
      const context = canvas.getContext("2d");
      if (!context) return;

      context.setTransform(1, 0, 0, 1, 0, 0);
      context.fillStyle = fillColorRef.current;
      context.clearRect(0, 0, canvas.width, canvas.height);

      circulosRef.current.forEach((circulo) => {
        context.beginPath();
        context.arc(circulo.x, circulo.y, circulo.size, 0, 360);
        context.fill();
      });
    };

    const draw = () => {
      const context = canvas.getContext("2d");
      if (!context) return;

      timerRef.current++;
      context.setTransform(1, 0, 0, 1, 0, 0);

      const distanceX = canvas.width / 80;
      const growthRate = canvas.width / 1000;

      context.fillStyle = fillColorRef.current;
      context.clearRect(0, 0, canvas.width, canvas.height);

      circulosRef.current.forEach((circulo) => {
        context.beginPath();

        if (timerRef.current < 65) {
          circulo.x = circulo.x - distanceX;
          circulo.size = circulo.size + growthRate;
        }

        if (timerRef.current > 65 && timerRef.current < 500) {
          circulo.x = circulo.x - distanceX * 0.02;
          circulo.size = circulo.size + growthRate * 0.2;
        }

        context.arc(circulo.x, circulo.y, circulo.size, 0, 360);
        context.fill();
      });

      if (timerRef.current > 500) {
        if (requestIdRef.current !== undefined) {
          cancelAnimationFrame(requestIdRef.current);
          requestIdRef.current = undefined;
        }
        return;
      }

      requestIdRef.current = requestAnimationFrame(draw);
    };

    // Set canvas dimensions
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    // Initialize and start animation
    timerRef.current = 0;
    initArr();
    draw();

    // Sync circle fill color when Light/Dark theme toggles
    const themeObserver = new MutationObserver(() => {
      fillColorRef.current = resolveBgColor();
      if (timerRef.current > 500) {
        paintCurrentCircles();
      }
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    // Handle window resize
    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      fillColorRef.current = resolveBgColor();

      timerRef.current = 0;
      if (requestIdRef.current !== undefined) {
        cancelAnimationFrame(requestIdRef.current);
        requestIdRef.current = undefined;
      }

      const context = canvas.getContext("2d");
      if (context) {
        context.setTransform(1, 0, 0, 1, 0, 0);
        context.clearRect(0, 0, canvas.width, canvas.height);
      }

      initArr();
      draw();
    };

    window.addEventListener("resize", handleResize);

    // Clean up
    return () => {
      themeObserver.disconnect();
      window.removeEventListener("resize", handleResize);
      if (requestIdRef.current !== undefined) {
        cancelAnimationFrame(requestIdRef.current);
      }
    };
  }, []);

  return <canvas ref={canvasRef} className="h-full w-full" />;
}
