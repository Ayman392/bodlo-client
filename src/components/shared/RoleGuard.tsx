"use client";

import { Clock, ShieldAlert, XCircle } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import type { UserRole } from "@/types/marketplace";

interface RoleGuardProps {
  children: ReactNode;
  allowedRoles?: UserRole[];
  requireApprovedSeller?: boolean;
}

/**
 * Guards private routes while waiting for session + user hydration to finish,
 * preventing false redirects to `/login` on page refresh.
 */
export function RoleGuard({
  children,
  allowedRoles,
  requireApprovedSeller = false,
}: RoleGuardProps) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const allowedRolesKey = allowedRoles?.join(",") ?? "";

  useEffect(() => {
    if (isLoading) return;

    if (!user) {
      const nextParam = pathname
        ? `?callbackUrl=${encodeURIComponent(pathname)}`
        : "";
      router.replace(`/login${nextParam}`);
      return;
    }

    const parsedAllowedRoles = allowedRolesKey
      ? (allowedRolesKey.split(",") as UserRole[])
      : null;

    if (parsedAllowedRoles && !parsedAllowedRoles.includes(user.role)) {
      if (
        requireApprovedSeller &&
        (user.sellerStatus === "pending" || user.sellerStatus === "rejected")
      ) {
        return;
      }
      router.replace("/unauthorized");
    }
  }, [isLoading, user, allowedRolesKey, requireApprovedSeller, router, pathname]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-12">
        <div className="h-8 w-56 animate-pulse rounded-lg bg-[#ebf3ee] dark:bg-[#111e18]" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-28 animate-pulse rounded-2xl border border-[#1b7a53]/15 bg-[#fbfdfb] dark:border-[#1b7a53]/25 dark:bg-[#111e18]"
            />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-2xl border border-[#1b7a53]/15 bg-[#fbfdfb] dark:border-[#1b7a53]/25 dark:bg-[#111e18]" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  if (
    requireApprovedSeller &&
    user.role !== "admin" &&
    !(user.role === "seller" && user.sellerStatus === "approved")
  ) {
    const isPending = user.sellerStatus === "pending";
    const isRejected = user.sellerStatus === "rejected";

    return (
      <div className="mx-auto flex min-h-[65vh] max-w-lg flex-col justify-center px-4 py-12">
        <div className="rounded-2xl border border-[#1b7a53]/15 bg-[#fbfdfb] p-8 text-center shadow-sm dark:border-[#1b7a53]/25 dark:bg-[#111e18]">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-[#e8f3ee] text-[#1b7a53] dark:bg-[#1b7a53]/20 dark:text-emerald-400">
            {isPending ? (
              <Clock className="size-6" />
            ) : isRejected ? (
              <XCircle className="size-6 text-rose-600 dark:text-rose-400" />
            ) : (
              <ShieldAlert className="size-6" />
            )}
          </div>
          <h1 className="text-xl font-bold text-[#11241c] dark:text-[#edf3ef]">
            {isPending
              ? "Seller Application Pending Approval"
              : isRejected
                ? "Seller Application Rejected"
                : "Approved Seller Account Required"}
          </h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            {isPending
              ? "Your seller account is currently being reviewed by the Bodlo admin team. Once approved, you'll be able to publish listings and manage sales here."
              : isRejected
                ? "Your previous seller application was not approved. Please review the feedback and resubmit from your User Dashboard."
                : "Apply to become an admin-verified Bodlo seller to access the Seller Dashboard."}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/dashboard/user/become-seller"
              className="rounded-lg bg-[#1b7a53] px-4 py-2 text-sm font-semibold text-white hover:bg-[#145e40]"
            >
              Go to Seller Application
            </Link>
            <Link
              href="/listings"
              className="rounded-lg border border-[#1b7a53]/25 px-4 py-2 text-sm font-medium text-[#11241c] hover:bg-[#ebf3ee]/60 dark:text-[#edf3ef] dark:hover:bg-[#16261f]"
            >
              Browse Listings
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return null;
  }

  return <>{children}</>;
}

export const ProtectedRoute = RoleGuard;
export default RoleGuard;
