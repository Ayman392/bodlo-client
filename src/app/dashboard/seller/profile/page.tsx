"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useState, type SyntheticEvent } from "react";
import { toast } from "sonner";
import { ImageUploader } from "@/components/dashboard/ImageUploader";
import { ProtectedRoute } from "@/components/shared/RoleGuard";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { usersApi } from "@/lib/api";

function getInitials(name?: string): string {
  if (!name) return "S";
  const parts = name.trim().split(/\s+/);
  return (
    parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`
      : name.slice(0, 2)
  ).toUpperCase();
}

function SellerProfileContent() {
  const { user, refreshUser } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [businessName, setBusinessName] = useState(user?.businessName || "");
  const [businessDescription, setBusinessDescription] = useState(
    user?.businessDescription || ""
  );
  const [phone, setPhone] = useState(user?.phone || "");
  const [address, setAddress] = useState(user?.address || user?.location || "");
  const [profileImage, setProfileImage] = useState(
    user?.profileImage || user?.image || ""
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name || "");
    setBusinessName(user.businessName || "");
    setBusinessDescription(user.businessDescription || "");
    setPhone(user.phone || "");
    setAddress(user.address || user.location || "");
    setProfileImage(user.profileImage || user.image || "");
  }, [user]);

  const handleSubmit = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error("Name must be at least 2 characters.");
      return;
    }
    if (businessName.trim().length < 2) {
      toast.error("Business / shop name must be at least 2 characters.");
      return;
    }

    try {
      setSaving(true);
      await usersApi.updateProfile({
        name: name.trim(),
        businessName: businessName.trim(),
        businessDescription: businessDescription.trim(),
        phone: phone.trim(),
        address: address.trim(),
        location: address.trim(),
        profileImage: profileImage.trim(),
      });
      await refreshUser();
      toast.success("Seller profile updated successfully.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update seller profile"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Seller Profile
        </h1>
        <p className="text-xs text-muted-foreground">
          Manage your shop identity, description, contact details, and avatar.
        </p>
      </div>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="space-y-5 rounded-xl border border-border bg-card p-5"
      >
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            {profileImage ? (
              <img
                src={profileImage}
                alt={businessName || name || "Seller photo"}
                referrerPolicy="no-referrer"
                className="size-14 shrink-0 rounded-full border border-border object-cover"
              />
            ) : (
              <div className="grid size-14 shrink-0 place-items-center rounded-full border border-border bg-muted text-sm font-semibold text-foreground">
                {getInitials(businessName || name)}
              </div>
            )}
            <div>
              <p className="text-sm font-medium text-foreground">
                Shop / Profile Photo
              </p>
              <p className="text-xs text-muted-foreground">
                Displayed on your seller storefront and listing pages.
              </p>
            </div>
          </div>

          <ImageUploader
            images={profileImage ? [profileImage] : []}
            onChange={(urls) => setProfileImage(urls[0] || "")}
            maxImages={1}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="seller-business-name"
              className="mb-1.5 block text-xs font-medium text-foreground"
            >
              Shop / Business Name *
            </label>
            <input
              id="seller-business-name"
              type="text"
              required
              minLength={2}
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="e.g. Dhaka Tech Vault"
              className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
            />
          </div>

          <div>
            <label
              htmlFor="seller-owner-name"
              className="mb-1.5 block text-xs font-medium text-foreground"
            >
              Full Name *
            </label>
            <input
              id="seller-owner-name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
            />
          </div>

          <div>
            <label
              htmlFor="seller-profile-phone"
              className="mb-1.5 block text-xs font-medium text-foreground"
            >
              Contact Phone
            </label>
            <input
              id="seller-profile-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="017XX-XXXXXX"
              className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm tabular-nums text-foreground outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
            />
          </div>

          <div>
            <label
              htmlFor="seller-profile-address"
              className="mb-1.5 block text-xs font-medium text-foreground"
            >
              Address / Area
            </label>
            <input
              id="seller-profile-address"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g. Mirpur, Dhaka"
              className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
            />
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="seller-business-description"
              className="text-xs font-medium text-foreground"
            >
              Business Description
            </label>
            <span className="text-[11px] tabular-nums text-muted-foreground">
              {businessDescription.length}/1000
            </span>
          </div>
          <textarea
            id="seller-business-description"
            rows={4}
            maxLength={1000}
            value={businessDescription}
            onChange={(e) => setBusinessDescription(e.target.value)}
            placeholder="Tell buyers what kinds of pre-owned goods you specialize in..."
            className="w-full rounded-lg border border-border bg-background p-3 text-sm text-foreground outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
          />
        </div>

        <div className="flex justify-end border-t border-border pt-4">
          <Button
            type="submit"
            disabled={saving}
            className="h-9 bg-[#1b7a53] px-4 text-xs text-white hover:bg-[#145e40]"
          >
            {saving ? (
              <>
                <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                Saving...
              </>
            ) : (
              "Save Changes"
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}

export default function SellerProfilePage() {
  return (
    <ProtectedRoute requireApprovedSeller>
      <SellerProfileContent />
    </ProtectedRoute>
  );
}
