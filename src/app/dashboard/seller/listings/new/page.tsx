"use client";

import { ArrowLeft, Loader2, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type SyntheticEvent } from "react";
import { toast } from "sonner";
import { CloudinaryUploader } from "@/components/dashboard/CloudinaryUploader";
import { ProtectedRoute } from "@/components/shared/RoleGuard";
import { Button } from "@/components/ui/button";
import { categoriesApi, listingsApi } from "@/lib/api";
import type { Category, ListingCondition } from "@/types/marketplace";

interface SpecRow {
  key: string;
  value: string;
}

function CreateListingContent() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [condition, setCondition] = useState<ListingCondition>("like-new");
  const [location, setLocation] = useState("Mirpur, Dhaka");
  const [isNegotiable, setIsNegotiable] = useState(false);
  const [images, setImages] = useState<string[]>([]);
  const [specs, setSpecs] = useState<SpecRow[]>([
    { key: "Brand", value: "" },
    { key: "Warranty", value: "" },
  ]);

  useEffect(() => {
    categoriesApi
      .getAll()
      .then((res) => {
        const cats = res.data ?? [];
        setCategories(cats);
        if (cats.length > 0) setCategoryId(cats[0]._id);
      })
      .catch(() => setCategories([]));
  }, []);

  const handleSpecChange = (
    index: number,
    field: "key" | "value",
    val: string
  ) => {
    setSpecs((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: val } : row))
    );
  };

  const handleAddSpec = () => {
    setSpecs((prev) => [...prev, { key: "", value: "" }]);
  };

  const handleRemoveSpec = (index: number) => {
    setSpecs((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (title.trim().length < 3) {
      toast.error("Title must be at least 3 characters.");
      return;
    }
    if (description.trim().length < 10) {
      toast.error("Description must be at least 10 characters.");
      return;
    }
    if (!categoryId) {
      toast.error("Please select a category.");
      return;
    }
    if (images.length === 0) {
      toast.error("Please upload or add at least one product image.");
      return;
    }
    const numericPrice = Number(price);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      toast.error("Please enter a valid price in BDT.");
      return;
    }

    const specifications: Record<string, string> = {};
    for (const row of specs) {
      const k = row.key.trim();
      const v = row.value.trim();
      if (k && v) specifications[k] = v;
    }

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
        specifications:
          Object.keys(specifications).length > 0 ? specifications : undefined,
      });
      toast.success("Listing submitted! It will go live after admin approval.");
      router.push("/dashboard/seller/listings");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to create listing"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <Link
            href="/dashboard/seller/listings"
            className="mb-1 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Back to My Listings
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Create Listing
          </h1>
          <p className="text-sm text-muted-foreground">
            New listings are reviewed by an admin before appearing publicly.
          </p>
        </div>
      </div>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="space-y-5 rounded-2xl border border-border bg-background p-6"
      >
        <div>
          <label
            htmlFor="listing-title"
            className="mb-1 block text-xs font-medium text-foreground"
          >
            Title *
          </label>
          <input
            id="listing-title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. MacBook Air M1 8GB / 256GB (Space Gray)"
            className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="listing-category"
              className="mb-1 block text-xs font-medium text-foreground"
            >
              Category *
            </label>
            <select
              id="listing-category"
              required
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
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
          </div>

          <div>
            <label
              htmlFor="listing-price"
              className="mb-1 block text-xs font-medium text-foreground"
            >
              Price (BDT ৳) *
            </label>
            <input
              id="listing-price"
              type="number"
              min={1}
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="e.g. 68000"
              className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="listing-condition"
              className="mb-1 block text-xs font-medium text-foreground"
            >
              Condition *
            </label>
            <select
              id="listing-condition"
              value={condition}
              onChange={(e) =>
                setCondition(e.target.value as ListingCondition)
              }
              className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="like-new">Like New</option>
              <option value="good">Good</option>
              <option value="fair">Fair</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="listing-location"
              className="mb-1 block text-xs font-medium text-foreground"
            >
              Location *
            </label>
            <input
              id="listing-location"
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Mirpur, Dhaka"
              className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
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

        <div>
          <label
            htmlFor="listing-description"
            className="mb-1 block text-xs font-medium text-foreground"
          >
            Description *
          </label>
          <textarea
            id="listing-description"
            required
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe usage history, defects (if any), included accessories, and reason for selling..."
            className="w-full rounded-xl border border-border bg-background p-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        {/* Images */}
        <div>
          <label className="mb-1.5 block text-xs font-medium text-foreground">
            Product Images *
          </label>
          <CloudinaryUploader images={images} onChange={setImages} />
        </div>

        {/* Dynamic Specifications */}
        <div className="space-y-2.5 border-t border-border pt-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wide text-foreground">
                Specifications (Optional)
              </h2>
              <p className="text-xs text-muted-foreground">
                Add key-value details like Storage, Battery Health, or Material.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddSpec}
            >
              <Plus className="mr-1 size-3.5" />
              Add Row
            </Button>
          </div>

          <div className="space-y-2">
            {specs.map((row, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={row.key}
                  onChange={(e) => handleSpecChange(idx, "key", e.target.value)}
                  placeholder="Key (e.g. Storage)"
                  className="h-9 flex-1 rounded-lg border border-border bg-background px-3 text-xs focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <input
                  type="text"
                  value={row.value}
                  onChange={(e) =>
                    handleSpecChange(idx, "value", e.target.value)
                  }
                  placeholder="Value (e.g. 256GB)"
                  className="h-9 flex-1 rounded-lg border border-border bg-background px-3 text-xs focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveSpec(idx)}
                  aria-label="Remove specification row"
                  className="grid size-9 shrink-0 place-items-center rounded-lg border border-border text-muted-foreground hover:bg-muted hover:text-destructive"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <Link href="/dashboard/seller/listings">
            <Button type="button" variant="ghost">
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
                Publishing...
              </>
            ) : (
              "Submit Listing for Approval"
            )}
          </Button>
        </div>
      </form>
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
