"use client";

import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { BodloFooter } from "@/components/layout/BodloFooter";

function ConditionalFooterInner() {
  const pathname = usePathname();
  const normalizedPath = pathname?.replace(/\/+$/, "") || "/";

  if (
    normalizedPath === "/dashboard" ||
    normalizedPath.startsWith("/dashboard/") ||
    normalizedPath === "/listings"
  ) {
    return null;
  }

  return <BodloFooter />;
}

export function ConditionalFooter() {
  return (
    <Suspense fallback={null}>
      <ConditionalFooterInner />
    </Suspense>
  );
}

export default ConditionalFooter;
