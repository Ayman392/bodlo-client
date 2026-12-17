"use client";

import type { ReactNode } from "react";
import { Toaster } from "sonner";
import { AuthProvider } from "./AuthProvider";
import { SmoothScrollProvider } from "./SmoothScrollProvider";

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
