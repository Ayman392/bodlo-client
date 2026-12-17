"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, ShoppingBag, Store } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { useAuth } from "@/components/providers/AuthProvider";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";
import { fetchBetterAuthJwt, signIn, signUp } from "@/lib/auth-client";

const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Full name must be at least 2 characters"),
    email: z.string().email("Enter a valid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    intent: z.enum(["buy", "sell"]),
    businessName: z.string().trim().optional(),
    businessDescription: z.string().trim().optional(),
    nidOrDocument: z.string().trim().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.intent === "sell") {
      if (!data.businessName || data.businessName.length < 2) {
        ctx.addIssue({
          code: "custom",
          path: ["businessName"],
          message: "Business name is required to apply as a seller",
        });
      }
      if (!data.businessDescription || data.businessDescription.length < 10) {
        ctx.addIssue({
          code: "custom",
          path: ["businessDescription"],
          message: "Business description must be at least 10 characters",
        });
      }
      if (!data.nidOrDocument || data.nidOrDocument.length < 3) {
        ctx.addIssue({
          code: "custom",
          path: ["nidOrDocument"],
          message: "NID or verification document ID/URL is required",
        });
      }
    }
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();
  const [googleLoading, setGoogleLoading] = useState(false);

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
    },
  });

  const selectedIntent = watch("intent");

  const onSubmit = async (values: RegisterFormValues) => {
    try {
      const result = await signUp.email({
        name: values.name,
        email: values.email,
        password: values.password,
      });

      if (result.error) {
        toast.error(result.error.message || "Registration failed");
        return;
      }

      await fetchBetterAuthJwt(true);

      if (values.intent === "sell") {
        try {
          await apiFetch("/api/seller-applications", {
            method: "POST",
            auth: true,
            body: {
              businessName: values.businessName,
              businessDescription: values.businessDescription,
              nidOrDocument: values.nidOrDocument,
            },
          });
          toast.success(
            "Account created & seller application submitted for admin review!"
          );
        } catch (appError) {
          toast.warning(
            appError instanceof Error
              ? `Account created, but seller application failed: ${appError.message}`
              : "Account created! You can submit your seller application from your dashboard."
          );
        }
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
      const callbackURL =
        typeof window !== "undefined"
          ? `${window.location.origin}${selectedIntent === "sell" ? "/dashboard/user?tab=become-seller" : "/dashboard/user"}`
          : "/dashboard/user";

      const result = await signIn.social({
        provider: "google",
        callbackURL,
      });

      if (result?.error) {
        toast.error(result.error.message || "Google sign-up failed");
        setGoogleLoading(false);
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Google sign-up failed"
      );
      setGoogleLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[80vh] max-w-lg flex-col justify-center px-4 py-12">
      <div className="rounded-2xl border bg-card p-6 sm:p-8 shadow-sm">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold tracking-tight">Join Bodlo</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Choose whether you want to buy pre-owned items or apply to sell.
          </p>
        </div>

        {/* Buy / Sell Role Selection */}
        <div className="mb-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setValue("intent", "buy")}
            className={`flex flex-col items-center gap-1.5 rounded-xl border p-3.5 text-sm transition-all ${
              selectedIntent === "buy"
                ? "border-foreground bg-foreground/5 font-semibold"
                : "hover:bg-muted/60 text-muted-foreground"
            }`}
          >
            <ShoppingBag className="h-5 w-5" />
            <span>I want to Buy</span>
            <span className="text-[11px] font-normal text-muted-foreground">
              Browse, chat &amp; shop
            </span>
          </button>

          <button
            type="button"
            onClick={() => setValue("intent", "sell")}
            className={`flex flex-col items-center gap-1.5 rounded-xl border p-3.5 text-sm transition-all ${
              selectedIntent === "sell"
                ? "border-foreground bg-foreground/5 font-semibold"
                : "hover:bg-muted/60 text-muted-foreground"
            }`}
          >
            <Store className="h-5 w-5" />
            <span>I want to Sell</span>
            <span className="text-[11px] font-normal text-muted-foreground">
              Apply for seller approval
            </span>
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="name" className="text-sm font-medium">
              Full Name
            </label>
            <input
              id="name"
              type="text"
              placeholder="Ayman Rahman"
              {...register("name")}
              className="h-10 w-full rounded-lg border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
            {errors.name && (
              <p className="text-xs text-destructive">{errors.name.message}</p>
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
              className="h-10 w-full rounded-lg border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
            {errors.email && (
              <p className="text-xs text-destructive">{errors.email.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="password" className="text-sm font-medium">
              Password
            </label>
            <input
              id="password"
              type="password"
              placeholder="At least 8 characters"
              {...register("password")}
              className="h-10 w-full rounded-lg border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
            {errors.password && (
              <p className="text-xs text-destructive">
                {errors.password.message}
              </p>
            )}
          </div>

          {selectedIntent === "sell" && (
            <div className="space-y-3 rounded-xl border bg-muted/30 p-4">
              <p className="text-xs font-medium text-muted-foreground">
                Seller Verification Details (reviewed by Bodlo Admin)
              </p>
              <div className="space-y-1.5">
                <label htmlFor="businessName" className="text-sm font-medium">
                  Store / Business Name
                </label>
                <input
                  id="businessName"
                  type="text"
                  placeholder="Dhaka Vintage Tech"
                  {...register("businessName")}
                  className="h-10 w-full rounded-lg border bg-background px-3 text-sm"
                />
                {errors.businessName && (
                  <p className="text-xs text-destructive">
                    {errors.businessName.message}
                  </p>
                )}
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
                  className="w-full rounded-lg border bg-background p-3 text-sm"
                />
                {errors.businessDescription && (
                  <p className="text-xs text-destructive">
                    {errors.businessDescription.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="nidOrDocument" className="text-sm font-medium">
                  NID Number or Document URL
                </label>
                <input
                  id="nidOrDocument"
                  type="text"
                  placeholder="NID-1234567890 or verification doc link"
                  {...register("nidOrDocument")}
                  className="h-10 w-full rounded-lg border bg-background px-3 text-sm"
                />
                {errors.nidOrDocument && (
                  <p className="text-xs text-destructive">
                    {errors.nidOrDocument.message}
                  </p>
                )}
              </div>
            </div>
          )}

          <Button type="submit" className="w-full" disabled={isSubmitting}>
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
          <div className="h-px flex-1 bg-border" />
          <span className="text-xs text-muted-foreground">or continue with</span>
          <div className="h-px flex-1 bg-border" />
        </div>

        <Button
          type="button"
          variant="outline"
          className="w-full"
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

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Already have a Bodlo account?{" "}
          <Link href="/login" className="font-medium text-foreground underline underline-offset-4">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
