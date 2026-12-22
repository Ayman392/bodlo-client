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
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type SyntheticEvent } from "react";
import { toast } from "sonner";
import { useDashboardAnimations } from "@/components/dashboard/DashboardMotion";
import { ImageUploader } from "@/components/dashboard/ImageUploader";
import {
  recordToSpecsArray,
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
import type { Category, Listing, ListingCondition } from "@/types/marketplace";

const CONDITION_OPTIONS: Array<{
  value: ListingCondition;
  label: string;
  hint: string;
}> = [
  { value: "new", label: "New", hint: "Unused / sealed" },
  { value: "like-new", label: "Like New", hint: "Minimal use" },
  { value: "good", label: "Good", hint: "Light wear" },
  { value: "fair", label: "Fair", hint: "Visible wear" },
  { value: "used", label: "Used", hint: "Regular use" },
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
];

type FormErrors = Partial<
  Record<
    "images" | "title" | "categoryId" | "description" | "price" | "location",
    string
  >
>;

function EditListingContent() {
  const params = useParams<{ id: string }>();
  const listingId = params?.id ?? "";
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);

  const imagesSectionRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const categoryRef = useRef<HTMLSelectElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const priceRef = useRef<HTMLInputElement>(null);
  const locationRef = useRef<HTMLInputElement>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [originalListing, setOriginalListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  const [images, setImages] = useState<string[]>([]);
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [isNegotiable, setIsNegotiable] = useState(false);
  const [condition, setCondition] = useState<ListingCondition>("good");
  const [location, setLocation] = useState("");
  const [specs, setSpecs] = useState<SpecRow[]>([]);

  useDashboardAnimations(containerRef, [loading]);

  useEffect(() => {
    if (!listingId) return;
    let cancelled = false;
    setLoading(true);

    Promise.all([listingsApi.getById(listingId), categoriesApi.getAll()])
      .then(([listingRes, catRes]) => {
        if (cancelled) return;
        const item = listingRes.data;
        const cats = catRes.data ?? [];
        setCategories(cats);
        setOriginalListing(item);
        setImages(item.images ?? []);
        setTitle(item.title || "");
        const resolvedCatId =
          typeof item.categoryId === "object" && item.categoryId
            ? item.categoryId._id
            : String(item.categoryId || "");
        setCategoryId(resolvedCatId);
        setDescription(item.description || "");
        setPrice(String(item.price ?? ""));
        setIsNegotiable(Boolean(item.isNegotiable));
        setCondition((item.condition || "good") as ListingCondition);
        setLocation(item.location || "");
        setSpecs(recordToSpecsArray(item.specifications));
      })
      .catch((err) => {
        if (!cancelled) {
          toast.error(
            err instanceof Error ? err.message : "Failed to load listing"
          );
          setOriginalListing(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [listingId]);

  const numericPrice = Number(price);
  const hasValidPrice =
    price.trim() !== "" && Number.isFinite(numericPrice) && numericPrice > 0;

  const selectedCategoryName = useMemo(
    () => categories.find((c) => c._id === categoryId)?.name || "",
    [categories, categoryId]
  );

  const conditionLabel =
    CONDITION_OPTIONS.find((c) => c.value === condition)?.label || condition;

  const readiness = [
    { label: "At least 1 photo uploaded", done: images.length > 0 },
    { label: "Title (3+ characters)", done: title.trim().length >= 3 },
    { label: "Category selected", done: Boolean(categoryId) },
    {
      label: "Description (10+ characters)",
      done: description.trim().length >= 10,
    },
    { label: "Valid BDT price entered", done: hasValidPrice },
    { label: "Location added", done: location.trim().length >= 2 },
  ];

  const clearError = (field: keyof FormErrors) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!originalListing) return;

    const nextErrors: FormErrors = {};
    if (images.length === 0) {
      nextErrors.images = "Upload at least one photo for your listing.";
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
    if (!hasValidPrice) {
      nextErrors.price = "Enter a valid price greater than ৳0.";
    }
    if (location.trim().length < 2) {
      nextErrors.location = "Please enter the pickup or delivery area.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast.error("Please fix the highlighted fields before saving.");

      if (nextErrors.images) {
        imagesSectionRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      } else if (nextErrors.title) {
        titleRef.current?.focus();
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

    try {
      setSaving(true);
      await listingsApi.update(originalListing._id, {
        title: title.trim(),
        description: description.trim(),
        price: numericPrice,
        categoryId,
        category: categoryId,
        condition,
        location: location.trim(),
        isNegotiable,
        images,
        specifications: specsArrayToRecord(specs),
      });
      invalidateDashboardCache("seller:listings");
      invalidateDashboardCache("seller:analytics");
      invalidateDashboardCache("admin:listings");
      toast.success("Listing updated successfully.");
      router.push("/dashboard/seller/listings");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update listing"
      );
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center rounded-xl border border-border bg-card">
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!originalListing) {
    return (
      <div className="rounded-xl border border-border bg-card p-10 text-center">
        <h1 className="text-base font-semibold text-foreground">
          Listing not found
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          This listing could not be loaded or may have been deleted.
        </p>
        <Link href="/dashboard/seller/listings" className="mt-4 inline-block">
          <Button variant="outline" size="sm">
            Back to My Listings
          </Button>
        </Link>
      </div>
    );
  }

  if (originalListing.status === "sold") {
    return (
      <div className="rounded-xl border border-border bg-card p-10 text-center">
        <h1 className="text-base font-semibold text-foreground">
          Sold listings cannot be edited
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          This item has already been sold and its details are locked.
        </p>
        <Link href="/dashboard/seller/listings" className="mt-4 inline-block">
          <Button variant="outline" size="sm">
            Back to My Listings
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="space-y-5">
      <div data-animate-enter>
        <Link
          href="/dashboard/seller/listings"
          className="mb-1 inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Back to My Listings
        </Link>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Edit Listing
        </h1>
        <p className="text-xs text-muted-foreground">
          Lowering the price automatically triggers wishlist price-drop alerts.
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-5">
          {/* 1. Photos */}
          <section
            ref={imagesSectionRef}
            data-animate-enter
            className="space-y-4 rounded-xl border border-border bg-card p-5"
          >
            <div>
              <h2 className="text-sm font-semibold text-foreground">Photos</h2>
              <p className="text-xs text-muted-foreground">
                Upload up to 6 photos. The first photo is used as the cover.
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
            className="space-y-4 rounded-xl border border-border bg-card p-5"
          >
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Basic Details
              </h2>
              <p className="text-xs text-muted-foreground">
                Keep your title and description accurate for buyers.
              </p>
            </div>

            <div>
              <label
                htmlFor="edit-listing-title"
                className="mb-1.5 block text-xs font-medium text-foreground"
              >
                Title *
              </label>
              <input
                ref={titleRef}
                id="edit-listing-title"
                type="text"
                maxLength={150}
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (e.target.value.trim().length >= 3) clearError("title");
                }}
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
                htmlFor="edit-listing-category"
                className="mb-1.5 block text-xs font-medium text-foreground"
              >
                Category *
              </label>
              <select
                ref={categoryRef}
                id="edit-listing-category"
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value);
                  if (e.target.value) clearError("categoryId");
                }}
                className={cn(
                  "h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring/20",
                  errors.categoryId ? "border-rose-500" : "border-border focus:border-ring"
                )}
              >
                <option value="">Select a category...</option>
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
                  htmlFor="edit-listing-description"
                  className="text-xs font-medium text-foreground"
                >
                  Description *
                </label>
                <span className="text-[11px] tabular-nums text-muted-foreground">
                  {description.length}/2000
                </span>
              </div>
              <textarea
                ref={descriptionRef}
                id="edit-listing-description"
                rows={4}
                maxLength={2000}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (e.target.value.trim().length >= 10)
                    clearError("description");
                }}
                className={cn(
                  "w-full rounded-lg border bg-background p-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring/20",
                  errors.description ? "border-rose-500" : "border-border focus:border-ring"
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
            className="space-y-4 rounded-xl border border-border bg-card p-5"
          >
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Pricing, Condition &amp; Location
              </h2>
              <p className="text-xs text-muted-foreground">
                Set your asking price in BDT (৳) and item condition.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="edit-listing-price"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  Price (BDT) *
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-muted-foreground">
                    ৳
                  </span>
                  <input
                    ref={priceRef}
                    id="edit-listing-price"
                    type="number"
                    min={1}
                    step="1"
                    value={price}
                    onChange={(e) => {
                      setPrice(e.target.value);
                      if (Number(e.target.value) > 0) clearError("price");
                    }}
                    className={cn(
                      "h-10 w-full rounded-lg border bg-background pl-7 pr-3 text-sm tabular-nums text-foreground outline-none focus:ring-2 focus:ring-ring/20",
                      errors.price ? "border-rose-500" : "border-border focus:border-ring"
                    )}
                  />
                </div>
                {hasValidPrice && (
                  <p className="mt-1 text-[11px] tabular-nums text-muted-foreground">
                    Displays as {formatBDT(numericPrice)}
                  </p>
                )}
                {errors.price && (
                  <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                    {errors.price}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="edit-listing-location"
                  className="mb-1.5 block text-xs font-medium text-foreground"
                >
                  Location / Area *
                </label>
                <input
                  ref={locationRef}
                  id="edit-listing-location"
                  type="text"
                  list="edit-location-suggestions"
                  value={location}
                  onChange={(e) => {
                    setLocation(e.target.value);
                    if (e.target.value.trim().length >= 2)
                      clearError("location");
                  }}
                  className={cn(
                    "h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring/20",
                    errors.location ? "border-rose-500" : "border-border focus:border-ring"
                  )}
                />
                <datalist id="edit-location-suggestions">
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

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-foreground">
              <input
                type="checkbox"
                checked={isNegotiable}
                onChange={(e) => setIsNegotiable(e.target.checked)}
                className="size-4 rounded border-border accent-[#1b7a53]"
              />
              Price is negotiable
            </label>

            <div>
              <p className="mb-2 text-xs font-medium text-foreground">
                Condition *
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {CONDITION_OPTIONS.map((opt) => {
                  const selected = condition === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setCondition(opt.value)}
                      className={cn(
                        "rounded-lg border px-3 py-2 text-left transition-colors",
                        selected
                          ? "border-[#1b7a53] bg-[#e8f3ee] text-[#11241c] dark:bg-[#1b7a53]/20 dark:text-emerald-200"
                          : "border-border bg-background text-foreground hover:bg-muted/60"
                      )}
                    >
                      <p className="text-xs font-semibold">{opt.label}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {opt.hint}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 4. Specifications */}
          <section
            data-animate-enter
            className="space-y-4 rounded-xl border border-border bg-card p-5"
          >
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Specifications (Optional)
              </h2>
              <p className="text-xs text-muted-foreground">
                Add key details like brand, model, warranty, or color.
              </p>
            </div>
            <SpecificationsEditor rows={specs} onChange={setSpecs} />
          </section>

          <div className="flex items-center justify-end gap-2">
            <Link href="/dashboard/seller/listings">
              <Button type="button" variant="outline" disabled={saving}>
                Cancel
              </Button>
            </Link>
            <Button
              type="submit"
              disabled={saving}
              className="bg-[#1b7a53] text-white hover:bg-[#145e40]"
            >
              {saving ? (
                <>
                  <Loader2 className="mr-1.5 size-4 animate-spin" />
                  Saving Changes...
                </>
              ) : (
                "Save Changes"
              )}
            </Button>
          </div>
        </form>

        {/* Right Column: Sticky Live Preview */}
        <aside className="space-y-4 lg:sticky lg:top-6">
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <div className="border-b border-border px-4 py-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Live Preview
              </p>
            </div>
            <div className="aspect-[4/3] w-full bg-muted">
              {images[0] ? (
                <img
                  src={images[0]}
                  alt={title || "Listing preview"}
                  className="size-full object-cover"
                />
              ) : (
                <div className="flex size-full flex-col items-center justify-center gap-2 text-muted-foreground">
                  <ImageIcon className="size-8" />
                  <span className="text-xs">Cover photo preview</span>
                </div>
              )}
            </div>
            <div className="space-y-2 p-4">
              <div className="flex items-center gap-1.5 text-[10px] font-medium">
                <span className="rounded border border-border bg-muted/60 px-2 py-0.5 capitalize text-foreground">
                  {conditionLabel}
                </span>
                {selectedCategoryName && (
                  <span className="truncate rounded border border-border bg-background px-2 py-0.5 text-muted-foreground">
                    {selectedCategoryName}
                  </span>
                )}
              </div>
              <p className="line-clamp-2 text-sm font-semibold text-foreground">
                {title.trim() || "Listing title preview"}
              </p>
              <p className="text-lg font-bold tabular-nums text-[#1b7a53] dark:text-emerald-400">
                {hasValidPrice ? formatBDT(numericPrice) : "৳0"}
              </p>
              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                <MapPin className="size-3.5 shrink-0" />
                <span className="truncate">
                  {location.trim() || "Location preview"}
                </span>
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-4">
            <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Readiness Checklist
            </p>
            <ul className="space-y-1.5">
              {readiness.map((item) => (
                <li
                  key={item.label}
                  className="flex items-center gap-2 text-xs text-muted-foreground"
                >
                  {item.done ? (
                    <CheckCircle2 className="size-3.5 shrink-0 text-[#1b7a53] dark:text-emerald-400" />
                  ) : (
                    <Circle className="size-3.5 shrink-0 text-muted-foreground/50" />
                  )}
                  <span className={item.done ? "text-foreground" : ""}>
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

export default function EditListingPage() {
  return (
    <ProtectedRoute requireApprovedSeller>
      <EditListingContent />
    </ProtectedRoute>
  );
}
