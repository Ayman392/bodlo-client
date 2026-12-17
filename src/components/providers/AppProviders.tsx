"use client";

import type { ReactNode } from "react";
import { Toaster } from "sonner";
import { SmoothScrollProvider } from "@/components/layout/SmoothScrollProvider";
import { AuthProvider } from "./AuthProvider";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <SmoothScrollProvider>
        {children}
        <Toaster position="top-right" richColors closeButton />
      </SmoothScrollProvider>
    </AuthProvider>
  );
}
