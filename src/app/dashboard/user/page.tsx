"use client";

import { Loader2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";

function UserDashboardRedirectContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tab = searchParams.get("tab");

  useEffect(() => {
    if (tab === "wishlist") {
      router.replace("/dashboard/user/wishlist");
    } else if (tab === "become-seller" || tab === "apply-seller") {
      router.replace("/dashboard/user/apply-seller");
    } else {
      router.replace("/dashboard/user/orders");
    }
  }, [router, tab]);

  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <Loader2 className="size-6 animate-spin text-muted-foreground" />
    </div>
  );
}

export default function UserDashboardIndexPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <UserDashboardRedirectContent />
    </Suspense>
  );
}
