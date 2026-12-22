"use client";

import { usePathname } from "next/navigation";
import { Suspense } from "react";
import BodloNavbar from "@/components/layout/BodloNavbar";

function ConditionalNavbarInner() {
  const pathname = usePathname();

  if (pathname?.startsWith("/dashboard")) {
    return null;
  }

  return <BodloNavbar />;
}

export function ConditionalNavbar() {
  return (
    <Suspense fallback={null}>
      <ConditionalNavbarInner />
    </Suspense>
  );
}

export default ConditionalNavbar;
