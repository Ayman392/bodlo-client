"use client";

import { Loader2, ShieldCheck } from "lucide-react";
import { useEffect, useState, type SyntheticEvent } from "react";
import { toast } from "sonner";
import { ImageUploader } from "@/components/dashboard/ImageUploader";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { usersApi } from "@/lib/api";

function getInitials(name?: string): string {
  if (!name) return "A";
  const parts = name.trim().split(/\s+/);
  return (
    parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`
      : name.slice(0, 2)
  ).toUpperCase();
}

export default function AdminProfilePage() {
  const { user, refreshUser } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [address, setAddress] = useState(user?.address || user?.location || "");
  const [profileImage, setProfileImage] = useState(
    user?.profileImage || user?.image || ""
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name || "");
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

    try {
      setSaving(true);
      await usersApi.updateProfile({
        name: name.trim(),
        phone: phone.trim(),
        address: address.trim(),
        location: address.trim(),
        profileImage: profileImage.trim(),
      });
      await refreshUser();
      toast.success("Admin profile updated successfully.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update profile"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Profile Settings
          </h1>
          <p className="text-xs text-muted-foreground">
            Update your administrator display name, profile photo, phone number,
            and address.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1b7a53]/25 bg-[#e8f3ee] px-2.5 py-1 text-xs font-medium text-[#1b7a53] dark:border-emerald-400/30 dark:bg-[#1b7a53]/15 dark:text-emerald-400">
          <ShieldCheck className="size-3.5" />
          Admin Account
        </span>
      </div>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="space-y-5 rounded-xl border border-border bg-card p-5"
      >
        {/* Avatar Preview + Uploader */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            {profileImage ? (
              <img
                src={profileImage}
                alt={name || "Admin profile photo"}
                referrerPolicy="no-referrer"
                className="size-14 shrink-0 rounded-full border border-border object-cover"
              />
            ) : (
              <div className="grid size-14 shrink-0 place-items-center rounded-full border border-border bg-muted text-sm font-semibold text-foreground">
                {getInitials(name)}
              </div>
            )}
            <div>
              <p className="text-sm font-medium text-foreground">
                Profile Photo
              </p>
              <p className="text-xs text-muted-foreground">
                Upload a square photo via Cloudinary or paste an image URL.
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
              htmlFor="admin-profile-name"
              className="mb-1.5 block text-xs font-medium text-foreground"
            >
              Full Name *
            </label>
            <input
              id="admin-profile-name"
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
              htmlFor="admin-profile-email"
              className="mb-1.5 block text-xs font-medium text-foreground"
            >
              Email
            </label>
            <input
              id="admin-profile-email"
              type="email"
              readOnly
              disabled
              value={user?.email || ""}
              className="h-9 w-full cursor-not-allowed rounded-lg border border-border bg-muted/60 px-3 text-sm text-muted-foreground"
            />
          </div>

          <div>
            <label
              htmlFor="admin-profile-phone"
              className="mb-1.5 block text-xs font-medium text-foreground"
            >
              Phone
            </label>
            <input
              id="admin-profile-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="017XX-XXXXXX"
              className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm tabular-nums text-foreground outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
            />
          </div>

          <div>
            <label
              htmlFor="admin-profile-address"
              className="mb-1.5 block text-xs font-medium text-foreground"
            >
              Address / Area
            </label>
            <input
              id="admin-profile-address"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g. Gulshan 2, Dhaka"
              className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
            />
          </div>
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
