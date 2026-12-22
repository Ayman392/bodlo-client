"use client";

import { Heart, Loader2, Trash2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ListingCard } from "@/components/listings/ListingCard";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { usersApi } from "@/lib/api";
import type { Listing } from "@/types/marketplace";

export default function UserWishlistPage() {
  const { refreshUser } = useAuth();
  const [items, setItems] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const loadWishlist = useCallback(async () => {
    setLoading(true);
    try {
      const res = await usersApi.getWishlist();
      setItems(res.data ?? []);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to load wishlist"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWishlist();
  }, [loadWishlist]);

  const handleRemove = async (listingId: string) => {
    try {
      setRemovingId(listingId);
      await usersApi.toggleWishlist(listingId);
      setItems((prev) => prev.filter((item) => item._id !== listingId));
      void refreshUser();
      toast.success("Removed from wishlist.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to remove item"
      );
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Wishlist
        </h1>
        <p className="text-sm text-muted-foreground">
          Saved pre-owned items with automatic price-drop notifications.
        </p>
      </div>

      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-12 text-center">
          <Heart className="mx-auto size-9 text-muted-foreground" />
          <h2 className="mt-3 text-base font-semibold text-foreground">
            Your wishlist is empty
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Tap the heart icon on any listing to save it here.
          </p>
          <Link href="/listings" className="mt-4 inline-block">
            <Button className="bg-[#1b7a53] text-white hover:bg-[#145e40]">
              Browse Listings
            </Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <div key={item._id} className="flex flex-col gap-2">
              <div className="flex-1">
                <ListingCard listing={item} />
              </div>
              <Button
                variant="outline"
                size="sm"
                disabled={removingId === item._id}
                onClick={() => void handleRemove(item._id)}
                className="w-full"
              >
                {removingId === item._id ? (
                  <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                ) : (
                  <Trash2 className="mr-1.5 size-3.5" />
                )}
                Remove from Wishlist
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
