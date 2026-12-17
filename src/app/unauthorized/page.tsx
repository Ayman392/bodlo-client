"use client";

import { ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/components/providers/AuthProvider";
import { Button } from "@/components/ui/button";

export default function UnauthorizedPage() {
  const { user } = useAuth();
  const dashboardHref =
    user?.role === "admin"
      ? "/dashboard/admin"
      : user?.role === "seller"
        ? "/dashboard/seller"
        : "/dashboard/user";

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
        <ShieldAlert className="h-7 w-7" />
      </div>
      <h1 className="text-2xl font-bold">Access Restricted</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        You do not have permission to view this Bodlo page. Please sign in with
        an authorized role or return to your dashboard.
      </p>
      <div className="mt-6 flex gap-3">
        <Link href="/">
          <Button variant="outline">Back to Home</Button>
        </Link>
        <Link href={user ? dashboardHref : "/login"}>
          <Button>{user ? "Go to My Dashboard" : "Sign In"}</Button>
        </Link>
      </div>
    </div>
  );
}
