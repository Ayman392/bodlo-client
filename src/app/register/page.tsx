"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ImagePlus, Loader2, ShoppingBag, Store, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type ChangeEvent } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { sellerApplicationsApi } from "@/lib/api";

const BANGLADESH_LOCATIONS = [
  "Mirpur, Dhaka",
  "Dhanmondi, Dhaka",
  "Uttara, Dhaka",
  "Banani, Dhaka",
  "Gulshan, Dhaka",
  "Mohammadpur, Dhaka",
  "Chattogram",
  "Sylhet",
  "Rajshahi",
  "Khulna",
];

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const MAX_AVATAR_DIMENSION = 256;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
]);

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const largestSide = Math.max(img.naturalWidth, img.naturalHeight);
        if (!largestSide) {
          reject(new Error("Invalid image dimensions"));
          return;
        }

        const scale = Math.min(1, MAX_AVATAR_DIMENSION / largestSide);
        const width = Math.max(1, Math.round(img.naturalWidth * scale));
        const height = Math.max(1, Math.round(img.naturalHeight * scale));

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Could not initialize image processor"));
          return;
        }

        // Fill white behind transparent PNGs/WebPs before JPEG encoding
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        resolve(canvas.toDataURL("image/jpeg", 0.82));
      } catch (err) {
        reject(
          err instanceof Error ? err : new Error("Failed to process image")
        );
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not read the selected image file"));
    };

    img.src = objectUrl;
  });
}

const registerSchema = z.object({
  name: z.string().trim().min(2, "Full name must be at least 2 characters"),
  email: z.string().email("Enter a valid email address"),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter"),
  phone: z.string().trim().max(30).optional(),
  location: z.string().trim().max(150).optional(),
  profileImage: z
    .string()
    .trim()
    .refine(
      (val) =>
        !val ||
        /^https?:\/\/.+/i.test(val) ||
        /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(
          val
        ),
      "Upload a PNG, JPG, WebP, or GIF image or enter a valid http(s) URL"
    )
    .optional(),
  intent: z.enum(["buy", "sell"]),
  businessName: z.string().trim().optional(),
  businessDescription: z.string().trim().optional(),
  nidNumber: z.string().trim().optional(),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const { register: registerUser, refreshUser, loginWithGoogle } = useAuth();
  const [googleLoading, setGoogleLoading] = useState(false);
  const [imageProcessing, setImageProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      intent: "buy",
      location: "Mirpur, Dhaka",
      profileImage: "",
    },
  });

  const selectedIntent = watch("intent");
  const profileImage = watch("profileImage") || "";
  const isDataUrlImage = profileImage.startsWith("data:");

  const handleImageFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      toast.error("Please select a PNG, JPG, WebP, or GIF image.");
      e.target.value = "";
      return;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      toast.error("Profile image must be 2 MB or smaller.");
      e.target.value = "";
      return;
    }

    try {
      setImageProcessing(true);
      const dataUrl = await compressImageToDataUrl(file);
      setValue("profileImage", dataUrl, { shouldValidate: true });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to load selected image."
      );
    } finally {
      setImageProcessing(false);
      e.target.value = "";
    }
  };

  const handleRemoveImage = () => {
    setValue("profileImage", "", { shouldValidate: true });
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const onSubmit = async (values: RegisterFormValues) => {
    try {
      await registerUser({
        name: values.name,
        email: values.email,
        password: values.password,
        phone: values.phone || undefined,
        location: values.location || undefined,
        address: values.location || undefined,
        profileImage: values.profileImage || undefined,
        intent: values.intent,
      });

      if (
        values.intent === "sell" &&
        values.businessName &&
        values.businessName.length >= 2 &&
        values.nidNumber &&
        values.nidNumber.length >= 3 &&
        values.businessDescription &&
        values.businessDescription.length >= 10
      ) {
        try {
          await sellerApplicationsApi.submit({
            businessName: values.businessName,
            businessDescription: values.businessDescription,
            reason: values.businessDescription,
            nidNumber: values.nidNumber,
            phone: values.phone || undefined,
            address: values.location || undefined,
          });
          toast.success(
            "Account created & seller application submitted for admin review!"
          );
        } catch (appError) {
          toast.warning(
            appError instanceof Error
              ? `Account created, but seller application failed: ${appError.message}`
              : "Account created! Complete your seller application in your dashboard."
          );
        }
      } else if (values.intent === "sell") {
        toast.success(
          "Account created! Complete your seller verification from your dashboard."
        );
      } else {
        toast.success("Welcome to Bodlo! Your account is ready.");
      }

      await refreshUser();
      router.push(
        values.intent === "sell"
          ? "/dashboard/user?tab=become-seller"
          : "/dashboard/user"
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to create account"
      );
    }
  };

  const handleGoogleRegister = async () => {
    try {
      setGoogleLoading(true);
      await loginWithGoogle(
        selectedIntent === "sell"
          ? "/dashboard/user?tab=become-seller"
          : "/"
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Google sign-up failed"
      );
      setGoogleLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[80vh] max-w-lg flex-col justify-center px-4 py-12">
      <div className="rounded-2xl border border-[#1b7a53]/15 bg-[#fbfdfb] p-6 shadow-sm dark:border-[#1b7a53]/25 dark:bg-[#111e18] sm:p-8">
        <div className="mb-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1b7a53] dark:text-emerald-400">
            Join Bodlo
          </p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#11241c] dark:text-[#edf3ef]">
            Create your Bodlo account
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Choose whether you want to buy or sell pre-owned goods in Bangladesh.
          </p>
        </div>

        {/* Buy / Sell Intent Toggle */}
        <div className="mb-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setValue("intent", "buy")}
            className={`flex flex-col items-center gap-1.5 rounded-xl border p-3.5 text-sm transition-all ${
              selectedIntent === "buy"
                ? "border-[#1b7a53] bg-[#e8f3ee] font-semibold text-[#11241c] dark:border-emerald-400 dark:bg-[#1b7a53]/20 dark:text-[#edf3ef]"
                : "border-[#1b7a53]/15 text-zinc-600 hover:bg-[#ebf3ee]/60 dark:border-[#1b7a53]/25 dark:text-zinc-400 dark:hover:bg-[#16261f]"
            }`}
          >
            <ShoppingBag className="h-5 w-5 text-[#1b7a53] dark:text-emerald-400" />
            <span>I want to buy</span>
            <span className="text-[11px] font-normal text-zinc-500 dark:text-zinc-400">
              Browse, chat &amp; shop
            </span>
          </button>

          <button
            type="button"
            onClick={() => setValue("intent", "sell")}
            className={`flex flex-col items-center gap-1.5 rounded-xl border p-3.5 text-sm transition-all ${
              selectedIntent === "sell"
                ? "border-[#1b7a53] bg-[#e8f3ee] font-semibold text-[#11241c] dark:border-emerald-400 dark:bg-[#1b7a53]/20 dark:text-[#edf3ef]"
                : "border-[#1b7a53]/15 text-zinc-600 hover:bg-[#ebf3ee]/60 dark:border-[#1b7a53]/25 dark:text-zinc-400 dark:hover:bg-[#16261f]"
            }`}
          >
            <Store className="h-5 w-5 text-[#1b7a53] dark:text-emerald-400" />
            <span>I want to sell on Bodlo</span>
            <span className="text-[11px] font-normal text-zinc-500 dark:text-zinc-400">
              Requires admin approval
            </span>
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Optional Profile Image Upload */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium">
              Profile Photo{" "}
              <span className="text-xs font-normal text-zinc-500">
                (optional)
              </span>
            </label>
            <div className="flex flex-col gap-3 rounded-xl border border-dashed border-[#1b7a53]/25 bg-[#f4f8f5]/70 p-3 dark:border-[#1b7a53]/35 dark:bg-[#0b1410]/60 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={imageProcessing}
                aria-label="Upload profile photo"
                className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#1b7a53]/25 bg-white text-[#1b7a53] transition hover:border-[#1b7a53] dark:border-[#1b7a53]/40 dark:bg-[#111e18] dark:text-emerald-400"
              >
                {imageProcessing ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : profileImage ? (
                  <img
                    src={profileImage}
                    alt="Profile preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ImagePlus className="h-6 w-6" />
                )}
              </button>

              <div className="min-w-0 flex-1 space-y-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleImageFileChange}
                  className="hidden"
                />

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={imageProcessing}
                    onClick={() => fileInputRef.current?.click()}
                    className="h-8 border-[#1b7a53]/25 bg-white text-xs hover:bg-[#ebf3ee] dark:border-[#1b7a53]/35 dark:bg-[#111e18] dark:hover:bg-[#16261f]"
                  >
                    {imageProcessing
                      ? "Processing..."
                      : profileImage
                        ? "Change photo"
                        : "Upload photo"}
                  </Button>

                  {profileImage && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleRemoveImage}
                      className="h-8 px-2 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="mr-1 h-3.5 w-3.5" />
                      Remove
                    </Button>
                  )}

                  {isDataUrlImage && (
                    <span className="text-[11px] font-medium text-[#1b7a53] dark:text-emerald-400">
                      Photo ready
                    </span>
                  )}
                </div>

                <input
                  id="profileImage"
                  type="url"
                  placeholder="Or paste an image URL (https://...)"
                  aria-label="Profile photo URL"
                  value={isDataUrlImage ? "" : profileImage}
                  onChange={(e) =>
                    setValue("profileImage", e.target.value, {
                      shouldValidate: true,
                    })
                  }
                  className="h-8 w-full rounded-lg border border-[#1b7a53]/20 bg-white/80 px-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#1b7a53] dark:border-[#1b7a53]/30 dark:bg-[#0b1410]"
                />
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  PNG, JPG, WebP, or GIF (max 2 MB, auto-resized to 256×256).
                </p>
              </div>
            </div>
            {errors.profileImage && (
              <p className="text-xs text-rose-600 dark:text-rose-400">
                {errors.profileImage.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="name" className="text-sm font-medium">
              Full Name
            </label>
            <input
              id="name"
              type="text"
              placeholder="Ayman Rahman"
              {...register("name")}
              className="h-10 w-full rounded-lg border border-[#1b7a53]/20 bg-white/80 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#1b7a53] dark:border-[#1b7a53]/30 dark:bg-[#0b1410]"
            />
            {errors.name && (
              <p className="text-xs text-rose-600 dark:text-rose-400">
                {errors.name.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="email" className="text-sm font-medium">
              Email
            </label>
            <input
              id="email"
              type="email"
              placeholder="you@example.com"
              {...register("email")}
              className="h-10 w-full rounded-lg border border-[#1b7a53]/20 bg-white/80 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#1b7a53] dark:border-[#1b7a53]/30 dark:bg-[#0b1410]"
            />
            {errors.email && (
              <p className="text-xs text-rose-600 dark:text-rose-400">
                {errors.email.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="password" className="text-sm font-medium">
              Password
            </label>
            <input
              id="password"
              type="password"
              placeholder="Min 6 chars, 1 uppercase & 1 lowercase"
              {...register("password")}
              className="h-10 w-full rounded-lg border border-[#1b7a53]/20 bg-white/80 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#1b7a53] dark:border-[#1b7a53]/30 dark:bg-[#0b1410]"
            />
            {errors.password && (
              <p className="text-xs text-rose-600 dark:text-rose-400">
                {errors.password.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="phone" className="text-sm font-medium">
                Phone
              </label>
              <input
                id="phone"
                type="tel"
                placeholder="01712-345678"
                {...register("phone")}
                className="h-10 w-full rounded-lg border border-[#1b7a53]/20 bg-white/80 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#1b7a53] dark:border-[#1b7a53]/30 dark:bg-[#0b1410]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="location" className="text-sm font-medium">
                Location
              </label>
              <select
                id="location"
                {...register("location")}
                className="h-10 w-full rounded-lg border border-[#1b7a53]/20 bg-white/80 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#1b7a53] dark:border-[#1b7a53]/30 dark:bg-[#0b1410]"
              >
                {BANGLADESH_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {selectedIntent === "sell" && (
            <div className="space-y-3 rounded-xl border border-[#1b7a53]/20 bg-[#f4f8f5]/80 p-4 dark:border-[#1b7a53]/30 dark:bg-[#0b1410]/70">
              <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                Optional Seller Verification Details (submit now or later in your dashboard)
              </p>
              <div className="space-y-1.5">
                <label htmlFor="businessName" className="text-sm font-medium">
                  Store / Business Name
                </label>
                <input
                  id="businessName"
                  type="text"
                  placeholder="Dhaka Tech Vault"
                  {...register("businessName")}
                  className="h-10 w-full rounded-lg border border-[#1b7a53]/20 bg-white/80 px-3 text-sm dark:border-[#1b7a53]/30 dark:bg-[#111e18]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="businessDescription"
                  className="text-sm font-medium"
                >
                  What will you sell?
                </label>
                <textarea
                  id="businessDescription"
                  rows={2}
                  placeholder="Describe the pre-owned goods you plan to list on Bodlo..."
                  {...register("businessDescription")}
                  className="w-full rounded-lg border border-[#1b7a53]/20 bg-white/80 p-3 text-sm dark:border-[#1b7a53]/30 dark:bg-[#111e18]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="nidNumber" className="text-sm font-medium">
                  NID Number or Document URL
                </label>
                <input
                  id="nidNumber"
                  type="text"
                  placeholder="NID-1234567890"
                  {...register("nidNumber")}
                  className="h-10 w-full rounded-lg border border-[#1b7a53]/20 bg-white/80 px-3 text-sm dark:border-[#1b7a53]/30 dark:bg-[#111e18]"
                />
              </div>
            </div>
          )}

          <Button
            type="submit"
            className="w-full bg-[#1b7a53] text-white hover:bg-[#145e40]"
            disabled={isSubmitting || imageProcessing}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Creating account...
              </>
            ) : selectedIntent === "sell" ? (
              "Create Account & Apply to Sell"
            ) : (
              "Create Buyer Account"
            )}
          </Button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#1b7a53]/15 dark:bg-[#1b7a53]/25" />
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            or continue with
          </span>
          <div className="h-px flex-1 bg-[#1b7a53]/15 dark:bg-[#1b7a53]/25" />
        </div>

        <Button
          type="button"
          variant="outline"
          className="w-full border-[#1b7a53]/25 bg-transparent hover:bg-[#ebf3ee]/70 dark:border-[#1b7a53]/35 dark:hover:bg-[#16261f]"
          disabled={googleLoading}
          onClick={handleGoogleRegister}
        >
          {googleLoading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.18v2.92h5.27c-.23 1.48-1.73 4.35-5.27 4.35-3.17 0-5.76-2.63-5.76-5.87s2.59-5.87 5.76-5.87c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.79 4.1 14.69 3.2 12.17 3.2 7.21 3.2 3.2 7.21 3.2 12.17s4.01 8.97 8.97 8.97c5.18 0 8.62-3.64 8.62-8.77 0-.59-.06-1.04-.14-1.27z"
              />
            </svg>
          )}
          Continue with Google
        </Button>

        <p className="mt-6 text-center text-sm text-zinc-600 dark:text-zinc-400">
          Already have a Bodlo account?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#1b7a53] underline underline-offset-4 hover:text-[#145e40] dark:text-emerald-400"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
