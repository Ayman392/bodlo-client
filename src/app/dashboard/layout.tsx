import { Suspense, type ReactNode } from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<div className="min-h-svh w-full bg-background" />}>
      <DashboardShell>{children}</DashboardShell>
    </Suspense>
  );
}
