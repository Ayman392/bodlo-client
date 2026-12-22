"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronDown, KeyRound, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const DEMO_ACCOUNTS = [
  { label: "Admin", email: "admin@bodlo.app", role: "Full Moderation" },
  { label: "Approved Seller", email: "rafiq.seller@bodlo.app", role: "Dhaka Tech Vault" },
  { label: "Pending Seller", email: "mehedi.pending@bodlo.app", role: "Awaiting Approval" },
  { label: "Buyer", email: "tanvir.buyer@bodlo.app", role: "Regular User" },
];

const DEMO_PASSWORD = "Password123!";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isLoading, login, loginWithGoogle } = useAuth();
  const [googleLoading, setGoogleLoading] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const callbackUrl = searchParams.get("callbackUrl") || searchParams.get("next");

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  useEffect(() => {
    if (!isLoading && user) {
      const target =
        callbackUrl ||
        (user.role === "admin"
          ? "/dashboard/admin"
          : user.role === "seller"
            ? "/dashboard/seller"
            : "/dashboard/user");
      router.replace(target);
    }
  }, [isLoading, user, callbackUrl, router]);

  const onSubmit = async (values: LoginFormValues) => {
    setFormError(null);
    try {
      const loggedInUser = await login(values.email, values.password);
      toast.success(`Welcome back to Bodlo, ${loggedInUser.name}!`);
      const target =
        callbackUrl ||
        (loggedInUser.role === "admin"
          ? "/dashboard/admin"
          : loggedInUser.role === "seller"
            ? "/dashboard/seller"
            : "/dashboard/user");
      router.replace(target);
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Invalid email or password";
      setFormError(msg);
      toast.error(msg);
    }
  };

  const handleGoogleLogin = async () => {
    setFormError(null);
    try {
      setGoogleLoading(true);
      await loginWithGoogle(callbackUrl || "/");
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Google sign-in failed";
      setFormError(msg);
      toast.error(msg);
      setGoogleLoading(false);
    }
  };

  const fillDemoAccount = (email: string) => {
    setValue("email", email, { shouldValidate: true });
    setValue("password", DEMO_PASSWORD, { shouldValidate: true });
    setFormError(null);
  };

  return (
    <div className="mx-auto flex min-h-[78vh] max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-2xl border border-[#1b7a53]/15 bg-[#fbfdfb] p-6 shadow-sm dark:border-[#1b7a53]/25 dark:bg-[#111e18] sm:p-8">
        <div className="mb-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1b7a53] dark:text-emerald-400">
            Bodlo Marketplace
          </p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#11241c] dark:text-[#edf3ef]">
            Sign in to your account
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Access your orders, wishlist, chat, and dashboard.
          </p>
        </div>

        {formError && (
          <div className="mb-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300">
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="email" className="text-sm font-medium">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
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
              autoComplete="current-password"
              placeholder="••••••••"
              {...register("password")}
              className="h-10 w-full rounded-lg border border-[#1b7a53]/20 bg-white/80 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#1b7a53] dark:border-[#1b7a53]/30 dark:bg-[#0b1410]"
            />
            {errors.password && (
              <p className="text-xs text-rose-600 dark:text-rose-400">
                {errors.password.message}
              </p>
            )}
          </div>

          <Button
            type="submit"
            className="w-full bg-[#1b7a53] text-white hover:bg-[#145e40]"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : (
              "Sign In"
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
          onClick={handleGoogleLogin}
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

        {/* Collapsible Quick Demo Credentials Helper */}
        <div className="mt-5 rounded-xl border border-[#1b7a53]/15 bg-[#f4f8f5]/80 dark:border-[#1b7a53]/25 dark:bg-[#0b1410]/70">
          <button
            type="button"
            onClick={() => setDemoOpen((prev) => !prev)}
            className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs font-semibold text-[#11241c] dark:text-[#edf3ef]"
          >
            <span className="inline-flex items-center gap-1.5">
              <KeyRound className="h-3.5 w-3.5 text-[#1b7a53] dark:text-emerald-400" />
              Quick Demo Credentials
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${demoOpen ? "rotate-180" : ""}`}
            />
          </button>

          {demoOpen && (
            <div className="space-y-2 border-t border-[#1b7a53]/15 px-3.5 py-3 dark:border-[#1b7a53]/25">
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Click any seeded account below to autofill (password:{" "}
                <code className="rounded bg-white/80 px-1 py-0.5 font-mono text-[10px] dark:bg-zinc-900">
                  {DEMO_PASSWORD}
                </code>
                ):
              </p>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {DEMO_ACCOUNTS.map((acct) => (
                  <button
                    key={acct.email}
                    type="button"
                    onClick={() => fillDemoAccount(acct.email)}
                    className="rounded-lg border border-[#1b7a53]/15 bg-[#fbfdfb] px-2.5 py-2 text-left transition-colors hover:border-[#1b7a53]/40 hover:bg-[#e8f3ee]/60 dark:border-[#1b7a53]/25 dark:bg-[#111e18] dark:hover:bg-[#16261f]"
                  >
                    <p className="text-xs font-semibold text-[#11241c] dark:text-[#edf3ef]">
                      {acct.label}
                    </p>
                    <p className="truncate text-[10px] text-zinc-500 dark:text-zinc-400">
                      {acct.role}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <p className="mt-6 text-center text-sm text-zinc-600 dark:text-zinc-400">
          New to Bodlo?{" "}
          <Link
            href="/register"
            className="font-semibold text-[#1b7a53] underline underline-offset-4 hover:text-[#145e40] dark:text-emerald-400"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#1b7a53]" />
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
