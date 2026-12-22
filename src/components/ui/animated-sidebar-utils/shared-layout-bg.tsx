"use client";

import { motion } from "motion/react";
import {
  forwardRef,
  type HTMLAttributes,
  type MouseEvent,
  useCallback,
  useRef,
  useState,
} from "react";
import { SPRING_LAYOUT } from "@/components/ui/animated-sidebar-utils/ease";
import { cn } from "@/lib/utils";

export interface SharedLayoutBgProps extends HTMLAttributes<HTMLElement> {
  as?: "ul" | "div" | "nav";
  inset?: number;
  pillClassName?: string;
  pillContainerClassName?: string;
}

export const SharedLayoutBg = forwardRef<HTMLElement, SharedLayoutBgProps>(
  function SharedLayoutBg(
    {
      as = "div",
      inset = 0,
      pillClassName,
      pillContainerClassName,
      className,
      children,
      onMouseMove,
      onMouseLeave,
      ...props
    },
    forwardedRef
  ) {
    const containerRef = useRef<HTMLElement | null>(null);
    const [pill, setPill] = useState<{
      y: number;
      height: number;
      visible: boolean;
    }>({ y: 0, height: 36, visible: false });

    const setRefs = useCallback(
      (node: HTMLElement | null) => {
        containerRef.current = node;
        if (typeof forwardedRef === "function") forwardedRef(node);
        else if (forwardedRef) forwardedRef.current = node;
      },
      [forwardedRef]
    );

    const handlePointerMove = useCallback(
      (event: MouseEvent<HTMLElement>) => {
        onMouseMove?.(event);
        const container = containerRef.current;
        if (!container) return;

        const target = event.target as HTMLElement | null;

        // Hide parent hover pill when pointer is inside an expanded submenu
        if (target?.closest('[data-slot="sidebar-menu-sub"]')) {
          setPill((prev) => (prev.visible ? { ...prev, visible: false } : prev));
          return;
        }

        const item = target?.closest<HTMLElement>(
          '[data-slot="sidebar-menu-item"], li'
        );
        if (!item || !container.contains(item)) {
          setPill((prev) => (prev.visible ? { ...prev, visible: false } : prev));
          return;
        }

        // Measure only the direct button/link row so an expanded submenu never stretches the pill
        const triggerEl =
          item.querySelector<HTMLElement>(":scope > a, :scope > button") ??
          item;
        const nextY = item.offsetTop + triggerEl.offsetTop + inset;
        const nextHeight = Math.max(0, triggerEl.offsetHeight - inset * 2);
        setPill((prev) =>
          prev.visible && prev.y === nextY && prev.height === nextHeight
            ? prev
            : { y: nextY, height: nextHeight, visible: true }
        );
      },
      [inset, onMouseMove]
    );

    const handlePointerLeave = useCallback(
      (event: MouseEvent<HTMLElement>) => {
        onMouseLeave?.(event);
        setPill((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      },
      [onMouseLeave]
    );

    const content = (
      <>
        <motion.div
          aria-hidden="true"
          initial={false}
          animate={{
            y: pill.y,
            height: pill.height,
            opacity: pill.visible ? 1 : 0,
          }}
          transition={SPRING_LAYOUT}
          className={cn(
            "pointer-events-none absolute inset-x-0 top-0 z-0",
            pillContainerClassName
          )}
        >
          <div className={cn("h-full w-full", pillClassName)} />
        </motion.div>
        {children}
      </>
    );

    const sharedClassName = cn("relative", className);

    if (as === "ul") {
      return (
        <ul
          {...(props as HTMLAttributes<HTMLUListElement>)}
          ref={setRefs as React.Ref<HTMLUListElement>}
          onMouseMove={handlePointerMove}
          onMouseLeave={handlePointerLeave}
          className={sharedClassName}
        >
          {content}
        </ul>
      );
    }

    if (as === "nav") {
      return (
        <nav
          {...(props as HTMLAttributes<HTMLElement>)}
          ref={setRefs}
          onMouseMove={handlePointerMove}
          onMouseLeave={handlePointerLeave}
          className={sharedClassName}
        >
          {content}
        </nav>
      );
    }

    return (
      <div
        {...(props as HTMLAttributes<HTMLDivElement>)}
        ref={setRefs as React.Ref<HTMLDivElement>}
        onMouseMove={handlePointerMove}
        onMouseLeave={handlePointerLeave}
        className={sharedClassName}
      >
        {content}
      </div>
    );
  }
);

export default SharedLayoutBg;
