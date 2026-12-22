"use client";

import { Upload, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { uploadImageToImgBB } from "@/lib/imgbb";
import type { CategoryItem, ListingCondition } from "@/types/marketplace";

export interface SellerListingFormValues {
  title: string;
  description: string;
  price: number;
  categoryId: string;
  condition: ListingCondition;
  location: string;
  images: string[];
  featuredRequest: boolean;
}

interface SellerListingFormProps {
  categories: CategoryItem[];
  initialValues?: Partial<SellerListingFormValues>;
  isEditing?: boolean;
  submitting?: boolean;
  onSubmit: (values: SellerListingFormValues) => Promise<void> | void;
  onCancelEdit?: () => void;
}

export function SellerListingForm({
  categories,
  initialValues,
  isEditing = false,
  submitting = false,
  onSubmit,
  onCancelEdit,
}: SellerListingFormProps) {
  const [title, setTitle] = useState(initialValues?.title ?? "");
  const [description, setDescription] = useState(
    initialValues?.description ?? ""
  );
  const [price, setPrice] = useState(
    initialValues?.price !== undefined ? String(initialValues.price) : ""
  );
  const [categoryId, setCategoryId] = useState(
    initialValues?.categoryId ?? ""
  );
  const [condition, setCondition] = useState<ListingCondition>(
    initialValues?.condition ?? "like-new"
  );
  const [location, setLocation] = useState(initialValues?.location ?? "");
  const [images, setImages] = useState<string[]>(initialValues?.images ?? []);
  const [manualImageUrl, setManualImageUrl] = useState("");
  const [featuredRequest, setFeaturedRequest] = useState(
    Boolean(initialValues?.featuredRequest)
  );
  const [uploadingImage, setUploadingImage] = useState(false);

  const handleUploadImages = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    try {
      setUploadingImage(true);
      const uploadedUrls: string[] = [];
      for (const file of Array.from(files)) {
        const res = await uploadImageToImgBB(file);
        uploadedUrls.push(res.displayUrl);
      }
      setImages((prev) => [...prev, ...uploadedUrls].slice(0, 10));
      toast.success(`Uploaded ${uploadedUrls.length} image(s) via ImgBB!`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to upload image"
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (images.length === 0) {
      toast.error("Please upload or add at least one image URL.");
      return;
    }
    await onSubmit({
      title: title.trim(),
      description: description.trim(),
      price: Number(price),
      categoryId,
      condition,
      location: location.trim(),
      images,
      featuredRequest,
    });
  };

  return (
    <form
      onSubmit={handleFormSubmit}
      className="rounded-xl border bg-card p-6 space-y-4"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">
          {isEditing ? "Edit Listing" : "Create New Listing"}
        </h2>
        {isEditing && onCancelEdit && (
          <Button type="button" variant="ghost" size="sm" onClick={onCancelEdit}>
            Cancel Edit
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label className="text-sm font-medium">Title</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Sony WH-1000XM5 Headphones"
            className="h-10 w-full rounded-lg border bg-background px-3 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Price (BDT ৳)</label>
          <input
            type="number"
            min={0}
            step="0.01"
            required
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="15500"
            className="h-10 w-full rounded-lg border bg-background px-3 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label className="text-sm font-medium">Category</label>
          <select
            required
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="h-10 w-full rounded-lg border bg-background px-3 text-sm"
          >
            <option value="">Select category</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat._id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Condition</label>
          <select
            value={condition}
            onChange={(e) => setCondition(e.target.value as ListingCondition)}
            className="h-10 w-full rounded-lg border bg-background px-3 text-sm capitalize"
          >
            <option value="new">New</option>
            <option value="like-new">Like-New</option>
            <option value="used">Used</option>
            <option value="refurbished">Refurbished</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Location</label>
          <input
            type="text"
            required
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Dhaka, Dhanmondi"
            className="h-10 w-full rounded-lg border bg-background px-3 text-sm"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-sm font-medium">Description</label>
        <textarea
          rows={4}
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe item condition, included accessories, and pickup/shipping details..."
          className="w-full rounded-lg border bg-background p-3 text-sm"
        />
      </div>

      <div className="space-y-2 rounded-xl border bg-muted/20 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium">
            Listing Images (ImgBB Upload or URL)
          </span>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border bg-background px-3 py-1.5 text-xs font-medium hover:bg-muted">
            <Upload className="h-3.5 w-3.5" />
            {uploadingImage ? "Uploading..." : "Upload via ImgBB"}
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => void handleUploadImages(e.target.files)}
            />
          </label>
        </div>

        <div className="flex gap-2">
          <input
            type="url"
            value={manualImageUrl}
            onChange={(e) => setManualImageUrl(e.target.value)}
            placeholder="Or paste an image URL (https://...)"
            className="h-9 flex-1 rounded-lg border bg-background px-3 text-xs"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              const trimmed = manualImageUrl.trim();
              if (!trimmed) return;
              setImages((prev) => [...prev, trimmed].slice(0, 10));
              setManualImageUrl("");
            }}
          >
            Add URL
          </Button>
        </div>

        {images.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-2">
            {images.map((url, idx) => (
              <div
                key={`${url}-${idx}`}
                className="relative h-20 w-24 overflow-hidden rounded-lg border"
              >
                <img
                  src={url}
                  alt={`Preview ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() =>
                    setImages((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="absolute right-1 top-1 rounded-full bg-background/90 p-0.5 hover:bg-destructive hover:text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <label className="flex items-center justify-between rounded-xl border p-3.5 cursor-pointer">
        <div>
          <span className="text-sm font-medium">Request Featured Placement</span>
          <p className="text-xs text-muted-foreground">
            Bodlo admins review featured placement during listing approval.
          </p>
        </div>
        <input
          type="checkbox"
          checked={featuredRequest}
          onChange={(e) => setFeaturedRequest(e.target.checked)}
          className="h-4 w-4"
        />
      </label>

      <Button type="submit" disabled={submitting || uploadingImage}>
        {submitting
          ? "Saving..."
          : isEditing
            ? "Save Changes"
            : "Submit Listing for Approval"}
      </Button>
    </form>
  );
}

export default SellerListingForm;
