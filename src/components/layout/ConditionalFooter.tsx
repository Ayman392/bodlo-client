"use client";

import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { BodloFooter } from "@/components/layout/BodloFooter";

function ConditionalFooterInner() {
  const pathname = usePathname();

  if (pathname?.startsWith("/dashboard")) {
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
