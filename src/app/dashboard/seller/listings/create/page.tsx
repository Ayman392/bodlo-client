"use client";

import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Image as ImageIcon,
  Loader2,
  MapPin,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type SyntheticEvent } from "react";
import { toast } from "sonner";
import { useDashboardAnimations } from "@/components/dashboard/DashboardMotion";
import { ImageUploader } from "@/components/dashboard/ImageUploader";
import {
  SpecificationsEditor,
  specsArrayToRecord,
  type SpecRow,
} from "@/components/dashboard/SpecificationsEditor";
import { ProtectedRoute } from "@/components/shared/RoleGuard";
import { Button } from "@/components/ui/button";
import { categoriesApi, listingsApi } from "@/lib/api";
import { invalidateDashboardCache } from "@/lib/dashboardCache";
import { formatBDT } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Category, ListingCondition } from "@/types/marketplace";

const CONDITION_OPTIONS: Array<{
  value: ListingCondition;
  label: string;
  hint: string;
}> = [
  { value: "new", label: "New", hint: "Unused / sealed" },
  { value: "like-new", label: "Like New", hint: "Minimal use" },
  { value: "good", label: "Good", hint: "Light wear" },
  { value: "fair", label: "Fair", hint: "Visible wear" },
  { value: "used", label: "Used", hint: "Pre-owned" },
  { value: "refurbished", label: "Refurbished", hint: "Restored" },
];

const LOCATION_SUGGESTIONS = [
  "Mirpur, Dhaka",
  "Dhanmondi, Dhaka",
  "Uttara, Dhaka",
  "Banani, Dhaka",
  "Gulshan, Dhaka",
  "Mohammadpur, Dhaka",
  "Chattogram",
  "Sylhet",
  "Rajshahi",
] as const;

type FormErrors = Partial<
  Record<
    "images" | "title" | "categoryId" | "description" | "price" | "condition" | "location",
    string
  >
>;

const DESCRIPTION_MAX = 2000;

function CreateListingContent() {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);

  const imagesSectionRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const categoryRef = useRef<HTMLSelectElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const priceRef = useRef<HTMLInputElement>(null);
  const locationRef = useRef<HTMLInputElement>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  const [images, setImages] = useState<string[]>([]);
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [condition, setCondition] = useState<ListingCondition>("like-new");
  const [location, setLocation] = useState("Mirpur, Dhaka");
  const [isNegotiable, setIsNegotiable] = useState(false);
  const [specs, setSpecs] = useState<SpecRow[]>([
    { key: "Brand", value: "" },
    { key: "Warranty", value: "" },
  ]);

  useDashboardAnimations(containerRef, []);

  useEffect(() => {
    categoriesApi
      .getAll()
      .then((res) => {
        const cats = res.data ?? [];
        setCategories(cats);
        if (cats.length > 0) {
          setCategoryId((prev) => prev || cats[0]._id);
        }
      })
      .catch(() => setCategories([]));
  }, []);

  const selectedCategoryName = useMemo(() => {
    return categories.find((c) => c._id === categoryId)?.name || "Category";
  }, [categories, categoryId]);

  const numericPrice = useMemo(() => {
    const parsed = Number(price);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }, [price]);

  const clearError = (field: keyof FormErrors) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const readiness = [
    { label: "At least 1 photo added", done: images.length > 0 },
    {
      label: "Title & description complete",
      done: title.trim().length >= 3 && description.trim().length >= 10,
    },
    { label: "Price & condition set", done: numericPrice > 0 && Boolean(condition) },
    { label: "Location specified", done: location.trim().length >= 2 },
  ];

  const handleSubmit = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;

    const nextErrors: FormErrors = {};
    if (images.length === 0) {
      nextErrors.images = "Upload or add at least one product photo.";
    }
    if (title.trim().length < 3) {
      nextErrors.title = "Title must be at least 3 characters.";
    }
    if (!categoryId) {
      nextErrors.categoryId = "Please select a category.";
    }
    if (description.trim().length < 10) {
      nextErrors.description = "Description must be at least 10 characters.";
    }
    if (numericPrice <= 0) {
      nextErrors.price = "Enter a valid price greater than ৳0.";
    }
    if (!condition) {
      nextErrors.condition = "Please select an item condition.";
    }
    if (location.trim().length < 2) {
      nextErrors.location = "Location is required.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      if (nextErrors.images) {
        imagesSectionRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      } else if (nextErrors.title) {
        titleRef.current?.focus();
        titleRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      } else if (nextErrors.categoryId) {
        categoryRef.current?.focus();
      } else if (nextErrors.description) {
        descriptionRef.current?.focus();
      } else if (nextErrors.price) {
        priceRef.current?.focus();
      } else if (nextErrors.location) {
        locationRef.current?.focus();
      }
      return;
    }

    const specifications = specsArrayToRecord(specs);

    try {
      setSubmitting(true);
      await listingsApi.create({
        title: title.trim(),
        description: description.trim(),
        price: numericPrice,
        categoryId,
        category: categoryId,
        condition,
        location: location.trim(),
        isNegotiable,
        images,
        specifications,
      });
      invalidateDashboardCache("seller:listings");
      invalidateDashboardCache("seller:analytics");
      invalidateDashboardCache("admin:listings");
      toast.success("Listing submitted! It will go live after admin approval.");
      router.push("/dashboard/seller/listings");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to create listing"
      );
      setSubmitting(false);
    }
  };

  return (
    <div ref={containerRef} className="space-y-5">
      {/* Page Header */}
      <div data-animate-enter>
        <Link
          href="/dashboard/seller/listings"
          className="mb-1 inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Back to My Listings
        </Link>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Create Listing
        </h1>
        <p className="text-xs text-muted-foreground">
          New listings are reviewed by an admin before appearing publicly on
          Bodlo.
        </p>
      </div>

      {/* Two-column layout: Form + Sticky Live Preview */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Left Column: Form Cards */}
        <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-5">
          {/* 1. Photos */}
          <section
            ref={imagesSectionRef}
            data-animate-enter
            className="space-y-4 rounded-xl border bg-card p-5"
          >
            <div>
              <h2 className="text-sm font-semibold text-foreground">Photos</h2>
              <p className="text-xs text-muted-foreground">
                Add clear, well-lit photos of your item. Up to 6 images.
              </p>
            </div>
            <ImageUploader
              images={images}
              onChange={(urls) => {
                setImages(urls);
                if (urls.length > 0) clearError("images");
              }}
              maxImages={6}
              error={errors.images}
            />
          </section>

          {/* 2. Basic Details */}
          <section
            data-animate-enter
            className="space-y-4 rounded-xl border bg-card p-5"
          >
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Basic Details
              </h2>
              <p className="text-xs text-muted-foreground">
                Write a clear title and honest description to attract serious
                buyers.
              </p>
            </div>

            <div>
              <label
                htmlFor="listing-title"
                className="mb-1.5 block text-xs font-medium text-foreground"
              >
                Title *
              </label>
              <input
                ref={titleRef}
                id="listing-title"
                type="text"
                maxLength={150}
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (e.target.value.trim().length >= 3) clearError("title");
                }}
                placeholder="e.g. MacBook Air M1 8GB / 256GB (Space Gray)"
                className={cn(
                  "h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring/20",
                  errors.title ? "border-rose-500" : "border-border focus:border-ring"
                )}
              />
              {errors.title && (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.title}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="listing-category"
                className="mb-1.5 block text-xs font-medium text-foreground"
              >
                Category *
              </label>
              <select
                ref={categoryRef}
                id="listing-category"
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value);
                  if (e.target.value) clearError("categoryId");
                }}
                className={cn(
                  "h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring/20",
                  errors.categoryId
                    ? "border-rose-500"
                    : "border-border focus:border-ring"
                )}
              >
                {categories.length === 0 && (
                  <option value="">No active categories</option>
                )}
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              {errors.categoryId && (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.categoryId}
                </p>
              )}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="listing-description"
                  className="text-xs font-medium text-foreground"
                >
                  Description *
                </label>
                <span className="text-[11px] tabular-nums text-muted-foreground">
                  {description.length} / {DESCRIPTION_MAX}
                </span>
              </div>
              <textarea
                ref={descriptionRef}
                id="listing-description"
                maxLength={DESCRIPTION_MAX}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (e.target.value.trim().length >= 10) {
                    clearError("description");
                  }
                }}
                placeholder="Describe usage history, defects (if any), included accessories, and reason for selling..."
                className={cn(
                  "min-h-[120px] w-full resize-y rounded-lg border bg-background p-3 text-sm leading-relaxed text-foreground outline-none focus:ring-2 focus:ring-ring/20",
                  errors.description
                    ? "border-rose-500"
                    : "border-border focus:border-ring"
                )}
              />
              {errors.description && (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.description}
                </p>
              )}
            </div>
          </section>

          {/* 3. Pricing, Condition & Location */}
          <section
            data-animate-enter
            className="space-y-4 rounded-xl border bg-card p-5"
          >
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Pricing, Condition & Location
              </h2>
              <p className="text-xs text-muted-foreground">
                Set a fair price in Bangladeshi Taka (৳) and describe the
                item&apos;s condition.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="listing-price"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  Price (BDT) *
                </label>
                <div className="relative flex items-center">
                  <span className="pointer-events-none absolute left-3 text-sm font-semibold text-muted-foreground">
                    ৳
                  </span>
                  <input
                    ref={priceRef}
                    id="listing-price"
                    type="number"
                    min={1}
                    step="1"
                    inputMode="numeric"
                    value={price}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === "" || Number(val) >= 0) {
                        setPrice(val);
                        if (Number(val) > 0) clearError("price");
                      }
                    }}
                    placeholder="45000"
                    className={cn(
                      "h-10 w-full rounded-lg border bg-background pl-8 pr-12 text-sm tabular-nums text-foreground outline-none focus:ring-2 focus:ring-ring/20",
                      errors.price
                        ? "border-rose-500"
                        : "border-border focus:border-ring"
                    )}
                  />
                  <span className="pointer-events-none absolute right-3 text-[11px] font-medium text-muted-foreground">
                    BDT
                  </span>
                </div>
                {errors.price ? (
                  <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                    {errors.price}
                  </p>
                ) : (
                  <p className="mt-1 text-[11px] tabular-nums text-muted-foreground">
                    Formatted: {formatBDT(numericPrice)}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="listing-location"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  Location / Area *
                </label>
                <input
                  ref={locationRef}
                  id="listing-location"
                  type="text"
                  list="bodlo-seller-locations"
                  value={location}
                  onChange={(e) => {
                    setLocation(e.target.value);
                    if (e.target.value.trim().length >= 2) {
                      clearError("location");
                    }
                  }}
                  placeholder="e.g. Mirpur, Dhaka"
                  className={cn(
                    "h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring/20",
                    errors.location
                      ? "border-rose-500"
                      : "border-border focus:border-ring"
                  )}
                />
                <datalist id="bodlo-seller-locations">
                  {LOCATION_SUGGESTIONS.map((loc) => (
                    <option key={loc} value={loc} />
                  ))}
                </datalist>
                {errors.location && (
                  <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                    {errors.location}
                  </p>
                )}
              </div>
            </div>

            {/* Condition Selector */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-foreground">
                Condition *
              </label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {CONDITION_OPTIONS.map((opt) => {
                  const active = condition === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setCondition(opt.value);
                        clearError("condition");
                      }}
                      className={cn(
                        "rounded-lg border px-3 py-2 text-left transition-all",
                        active
                          ? "border-emerald-600 bg-emerald-500/10 ring-1 ring-emerald-600/40 dark:border-emerald-500 dark:bg-emerald-500/15"
                          : "border-border bg-background hover:bg-muted/60"
                      )}
                    >
                      <span
                        className={cn(
                          "block text-sm font-medium",
                          active
                            ? "text-emerald-800 dark:text-emerald-300"
                            : "text-foreground"
                        )}
                      >
                        {opt.label}
                      </span>
                      <span className="block text-[10px] text-muted-foreground">
                        {opt.hint}
                      </span>
                    </button>
                  );
                })}
              </div>
              {errors.condition && (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {errors.condition}
                </p>
              )}
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
              <input
                type="checkbox"
                checked={isNegotiable}
                onChange={(e) => setIsNegotiable(e.target.checked)}
                className="size-4 accent-[#1b7a53]"
              />
              Price is negotiable
            </label>
          </section>

          {/* 4. Specifications (Optional) */}
          <section
            data-animate-enter
            className="space-y-4 rounded-xl border bg-card p-5"
          >
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Specifications (Optional)
              </h2>
              <p className="text-xs text-muted-foreground">
                Add key details like Brand, Model, Warranty, or Usage Duration.
              </p>
            </div>
            <SpecificationsEditor rows={specs} onChange={setSpecs} />
          </section>

          {/* Submit Footer */}
          <div
            data-animate-enter
            className="flex flex-wrap items-center justify-end gap-2 pt-1"
          >
            <Link href="/dashboard/seller/listings">
              <Button type="button" variant="ghost" disabled={submitting}>
                Cancel
              </Button>
            </Link>
            <Button
              type="submit"
              disabled={submitting}
              className="bg-[#1b7a53] text-white hover:bg-[#145e40]"
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-1.5 size-4 animate-spin" />
                  Publishing Listing...
                </>
              ) : (
                "Submit Listing for Approval"
              )}
            </Button>
          </div>
        </form>

        {/* Right Column: Sticky Live Preview + Readiness Checklist */}
        <aside
          data-animate-enter
          className="space-y-4 lg:sticky lg:top-6"
        >
          <div className="overflow-hidden rounded-xl border bg-card">
            <div className="border-b bg-muted/40 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Live Preview
            </div>

            <div className="p-3.5">
              {/* Marketplace Card Mirror */}
              <div className="overflow-hidden rounded-xl border border-[#1b7a53]/15 bg-[#fbfdfb] dark:border-[#1b7a53]/25 dark:bg-[#111e18]">
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
                  {images[0] ? (
                    <img
                      src={images[0]}
                      alt="Cover preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center text-muted-foreground">
                      <ImageIcon className="size-8 opacity-40" />
                      <span className="mt-1.5 text-[11px]">
                        Cover photo preview
                      </span>
                    </div>
                  )}

                  <span className="absolute left-2.5 top-2.5 rounded-full bg-[#fbfdfb]/95 px-2.5 py-0.5 text-[10px] font-medium capitalize text-zinc-800 shadow-xs backdrop-blur dark:bg-[#111e18]/90 dark:text-zinc-100">
                    {condition}
                  </span>

                  {isNegotiable && (
                    <span className="absolute bottom-2.5 left-2.5 rounded-full bg-emerald-600/90 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                      Negotiable
                    </span>
                  )}
                </div>

                <div className="space-y-1.5 p-3.5">
                  <span className="block text-[10px] font-semibold uppercase tracking-wide text-[#1b7a53] dark:text-emerald-400">
                    {selectedCategoryName}
                  </span>
                  <h3 className="line-clamp-2 text-sm font-semibold text-zinc-900 dark:text-white">
                    {title.trim() || "Listing title preview"}
                  </h3>
                  <div className="flex items-center justify-between border-t border-[#1b7a53]/10 pt-2.5 dark:border-[#1b7a53]/20">
                    <span className="text-base font-bold tabular-nums text-zinc-900 dark:text-white">
                      {formatBDT(numericPrice)}
                    </span>
                    <span className="inline-flex max-w-[130px] items-center gap-1 truncate text-[11px] text-muted-foreground">
                      <MapPin className="size-3 shrink-0 text-[#1b7a53] dark:text-emerald-400" />
                      <span className="truncate">
                        {location.trim() || "Location"}
                      </span>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Readiness Checklist */}
          <div className="rounded-xl border bg-card p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Readiness Checklist
            </h3>
            <ul className="mt-3 space-y-2">
              {readiness.map((item) => (
                <li
                  key={item.label}
                  className="flex items-center gap-2 text-xs"
                >
                  {item.done ? (
                    <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Circle className="size-4 shrink-0 text-muted-foreground/50" />
                  )}
                  <span
                    className={
                      item.done ? "font-medium text-foreground" : "text-muted-foreground"
                    }
                  >
                    {item.label}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function CreateListingPage() {
  return (
    <ProtectedRoute requireApprovedSeller>
      <CreateListingContent />
    </ProtectedRoute>
  );
}
