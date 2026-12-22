"use client";

import { CheckCircle2, Clock, Loader2, Store, XCircle } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type SyntheticEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { sellerApplicationsApi } from "@/lib/api";
import {
  invalidateDashboardCache,
  useCachedDashboardData,
} from "@/lib/dashboardCache";
import { formatDate, getStatusBadgeColor } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { SellerApplicationItem } from "@/types/marketplace";

export default function ApplySellerPage() {
  const { user, refreshUser } = useAuth();
  const [submitting, setSubmitting] = useState(false);

  const [shopName, setShopName] = useState("");
  const [nidNumber, setNidNumber] = useState("");
  const [businessDescription, setBusinessDescription] = useState("");
  const [phone, setPhone] = useState(user?.phone || "");
  const [location, setLocation] = useState(user?.location || user?.address || "");

  const {
    data: applicationsData,
    isLoading: loading,
    refetch,
  } = useCachedDashboardData<SellerApplicationItem[]>(
    "user:seller-applications",
    () =>
      sellerApplicationsApi
        .getMine()
        .then((res) => res.data ?? [])
        .catch(() => [])
  );
  const applications = applicationsData ?? [];

  useEffect(() => {
    if (user?.phone && !phone) setPhone(user.phone);
    if ((user?.location || user?.address) && !location) {
      setLocation(user.location || user.address || "");
    }
  }, [user, phone, location]);

  const latestApp = applications[0] ?? null;
  const isApproved =
    user?.role === "seller" && user?.sellerStatus === "approved";
  const isPending =
    !isApproved &&
    (user?.sellerStatus === "pending" || latestApp?.status === "pending");
  const isRejected =
    !isApproved &&
    !isPending &&
    (user?.sellerStatus === "rejected" || latestApp?.status === "rejected");

  const handleSubmit = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (shopName.trim().length < 2) {
      toast.error("Shop / business name must be at least 2 characters.");
      return;
    }
    if (nidNumber.trim().length < 3) {
      toast.error("Please provide your NID number or verification document link.");
      return;
    }
    if (businessDescription.trim().length < 10) {
      toast.error("Business description must be at least 10 characters.");
      return;
    }

    try {
      setSubmitting(true);
      await sellerApplicationsApi.submit({
        businessName: shopName.trim(),
        nidNumber: nidNumber.trim(),
        nidOrDocument: nidNumber.trim(),
        businessDescription: businessDescription.trim(),
        reason: businessDescription.trim(),
        phone: phone.trim() || undefined,
        address: location.trim() || undefined,
      });
      invalidateDashboardCache("user:seller-applications");
      invalidateDashboardCache("admin:sellers");
      toast.success("Seller application submitted! Admin review is pending.");
      await Promise.all([refetch({ force: true, silent: true }), refreshUser()]);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to submit application"
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[30vh] items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Become a Verified Seller
        </h1>
        <p className="text-sm text-muted-foreground">
          Apply once to list pre-owned items, chat with buyers, and receive
          SSLCommerz-backed payouts on Bodlo.
        </p>
      </div>

      {isApproved && (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-6 text-center">
          <CheckCircle2 className="mx-auto size-10 text-emerald-600 dark:text-emerald-400" />
          <h2 className="mt-3 text-lg font-semibold text-foreground">
            You are an Approved Seller
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Your seller workspace is unlocked. Create listings and track sales
            from Seller Analytics.
          </p>
          <Link href="/dashboard/seller" className="mt-4 inline-block">
            <Button className="bg-[#1b7a53] text-white hover:bg-[#145e40]">
              Open Seller Analytics
            </Button>
          </Link>
        </div>
      )}

      {isPending && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-6">
          <div className="flex items-start gap-3">
            <Clock className="mt-0.5 size-6 shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="space-y-1.5">
              <h2 className="text-base font-semibold text-foreground">
                Application Pending Admin Review
              </h2>
              <p className="text-sm text-muted-foreground">
                We received your seller application and our admin team will
                review it shortly. You will receive an email and in-app
                notification once approved.
              </p>
              {latestApp && (
                <div className="mt-3 space-y-1 rounded-xl border border-border bg-background p-4 text-xs">
                  <p>
                    <strong>Shop Name:</strong> {latestApp.businessName}
                  </p>
                  <p>
                    <strong>Submitted:</strong>{" "}
                    {formatDate(latestApp.createdAt, true)}
                  </p>
                  <p className="flex items-center gap-2">
                    <strong>Status:</strong>
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase",
                        getStatusBadgeColor(latestApp.status)
                      )}
                    >
                      {latestApp.status}
                    </span>
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {!isApproved && !isPending && (
        <div className="space-y-4">
          {isRejected && (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-4 text-sm">
              <div className="flex items-start gap-2.5">
                <XCircle className="mt-0.5 size-5 shrink-0 text-rose-600 dark:text-rose-400" />
                <div>
                  <p className="font-semibold text-foreground">
                    Previous Application Rejected
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {latestApp?.adminNote ||
                      "Please update your verification details and submit a new application below."}
                  </p>
                </div>
              </div>
            </div>
          )}

          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="space-y-4 rounded-2xl border border-border bg-background p-6"
          >
            <div className="flex items-center gap-2 border-b border-border pb-3">
              <Store className="size-4 text-[#1b7a53]" />
              <h2 className="text-sm font-semibold text-foreground">
                Seller Application Details
              </h2>
            </div>

            <div>
              <label
                htmlFor="shopName"
                className="mb-1 block text-xs font-medium text-foreground"
              >
                Shop / Business Name *
              </label>
              <input
                id="shopName"
                type="text"
                required
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder="e.g. Dhaka Pre-Owned Tech"
                className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div>
              <label
                htmlFor="nidNumber"
                className="mb-1 block text-xs font-medium text-foreground"
              >
                NID Number or Verification Document URL *
              </label>
              <input
                id="nidNumber"
                type="text"
                required
                value={nidNumber}
                onChange={(e) => setNidNumber(e.target.value)}
                placeholder="e.g. 19981234567890 or document link"
                className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="phone"
                  className="mb-1 block text-xs font-medium text-foreground"
                >
                  Contact Phone
                </label>
                <input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div>
                <label
                  htmlFor="location"
                  className="mb-1 block text-xs font-medium text-foreground"
                >
                  Location / Address
                </label>
                <input
                  id="location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Mirpur, Dhaka"
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="businessDescription"
                className="mb-1 block text-xs font-medium text-foreground"
              >
                Business Description *
              </label>
              <textarea
                id="businessDescription"
                required
                rows={4}
                value={businessDescription}
                onChange={(e) => setBusinessDescription(e.target.value)}
                placeholder="Tell us what kind of pre-owned items you plan to sell on Bodlo..."
                className="w-full rounded-xl border border-border bg-background p-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <Button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#1b7a53] text-white hover:bg-[#145e40]"
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Submitting Application...
                </>
              ) : (
                "Submit Seller Application"
              )}
            </Button>
          </form>
        </div>
      )}
    </div>
  );
}
