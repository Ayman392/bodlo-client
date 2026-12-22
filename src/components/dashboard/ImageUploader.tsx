"use client";

import { AlertCircle, ImagePlus, Link2, Loader2, Star, X } from "lucide-react";
import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

interface ImageUploaderProps {
  images: string[];
  onChange: (urls: string[]) => void;
  maxImages?: number;
  error?: string;
}

async function uploadToCloudinary(file: File): Promise<string> {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

  if (!cloudName || !uploadPreset) {
    throw new Error("CLOUDINARY_NOT_CONFIGURED");
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", uploadPreset);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
    {
      method: "POST",
      body: formData,
    }
  );

  const payload = (await response.json()) as {
    secure_url?: string;
    error?: { message?: string };
  };

  if (!response.ok || !payload.secure_url) {
    throw new Error(
      payload.error?.message || "Cloudinary upload failed. Please try again."
    );
  }

  return payload.secure_url;
}

async function uploadToImgBBFallback(file: File): Promise<string> {
  const apiKey = process.env.NEXT_PUBLIC_IMGBB_API_KEY;
  if (!apiKey) {
    throw new Error(
      "Image upload keys are not configured. Use the direct image URL input below."
    );
  }

  const formData = new FormData();
  formData.append("image", file);

  const response = await fetch(
    `https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      body: formData,
    }
  );

  const payload = (await response.json()) as {
    data?: { url?: string; display_url?: string };
    error?: { message?: string };
  };

  const url = payload.data?.display_url || payload.data?.url;
  if (!response.ok || !url) {
    throw new Error(payload.error?.message || "ImgBB upload failed.");
  }

  return url;
}

export function ImageUploader({
  images,
  onChange,
  maxImages = 6,
  error,
}: ImageUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploadingCount, setUploadingCount] = useState(0);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [manualUrl, setManualUrl] = useState("");

  const remaining = Math.max(0, maxImages - images.length - uploadingCount);

  const processFiles = async (rawFiles: File[]) => {
    if (rawFiles.length === 0) return;

    const errors: string[] = [];
    const accepted: File[] = [];
    const availableSlots = Math.max(0, maxImages - images.length - uploadingCount);

    for (const file of rawFiles) {
      if (!file.type.startsWith("image/")) {
        errors.push(`"${file.name}" skipped — only image files are allowed.`);
        continue;
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        errors.push(`"${file.name}" exceeds the 5MB limit.`);
        continue;
      }
      if (accepted.length >= availableSlots) {
        errors.push(
          `Maximum of ${maxImages} photos reached — "${file.name}" was skipped.`
        );
        continue;
      }
      accepted.push(file);
    }

    setValidationErrors(errors);

    if (accepted.length === 0) return;

    setUploadingCount((c) => c + accepted.length);
    const uploadedUrls: string[] = [];
    const uploadErrors: string[] = [];

    await Promise.all(
      accepted.map(async (file) => {
        try {
          let url: string;
          try {
            url = await uploadToCloudinary(file);
          } catch (err) {
            if (
              err instanceof Error &&
              err.message === "CLOUDINARY_NOT_CONFIGURED"
            ) {
              url = await uploadToImgBBFallback(file);
            } else {
              throw err;
            }
          }
          uploadedUrls.push(url);
        } catch (err) {
          uploadErrors.push(
            err instanceof Error
              ? err.message
              : `Failed to upload "${file.name}".`
          );
        } finally {
          setUploadingCount((c) => Math.max(0, c - 1));
        }
      })
    );

    if (uploadedUrls.length > 0) {
      onChange([...images, ...uploadedUrls]);
      toast.success(
        `Uploaded ${uploadedUrls.length} photo${uploadedUrls.length > 1 ? "s" : ""}.`
      );
    }

    if (uploadErrors.length > 0) {
      setValidationErrors((prev) => [...prev, ...uploadErrors]);
    }
  };

  const handleFilesSelected = (e: ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    void processFiles(Array.from(fileList));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (remaining > 0) setDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    const files = Array.from(e.dataTransfer.files || []);
    void processFiles(files);
  };

  const handleAddUrl = () => {
    const trimmed = manualUrl.trim();
    if (!trimmed) return;
    if (images.length >= maxImages) {
      setValidationErrors([`Maximum of ${maxImages} photos allowed.`]);
      return;
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        throw new Error("Invalid protocol");
      }
    } catch {
      setValidationErrors(["Please enter a valid http(s) image URL."]);
      return;
    }
    if (images.includes(trimmed)) {
      setValidationErrors(["This image URL has already been added."]);
      return;
    }
    setValidationErrors([]);
    onChange([...images, trimmed]);
    setManualUrl("");
  };

  const handleSetCover = (index: number) => {
    if (index <= 0 || index >= images.length) return;
    const selected = images[index];
    const next = [selected, ...images.filter((_, i) => i !== index)];
    onChange(next);
  };

  const handleRemove = (index: number) => {
    onChange(images.filter((_, i) => i !== index));
    setValidationErrors([]);
  };

  return (
    <div className="space-y-3">
      {/* Counter & Helper */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-medium tabular-nums text-foreground">
          {images.length} / {maxImages} photos uploaded
        </span>
        <span className="text-muted-foreground">
          First image is used as the listing cover
        </span>
      </div>

      {/* Drag-and-Drop Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => {
          if (remaining > 0) fileInputRef.current?.click();
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && remaining > 0) {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={cn(
          "flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-colors",
          remaining <= 0
            ? "cursor-not-allowed border-border bg-muted/20 opacity-70"
            : dragging
              ? "cursor-copy border-emerald-600 bg-emerald-500/5"
              : error
                ? "cursor-pointer border-rose-500/60 bg-rose-500/5 hover:border-rose-500"
                : "cursor-pointer border-border bg-muted/20 hover:border-emerald-600/60 hover:bg-emerald-500/[0.03]"
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          disabled={remaining <= 0}
          onChange={handleFilesSelected}
          className="hidden"
        />
        <div className="grid size-10 place-items-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
          <ImagePlus className="size-5" />
        </div>
        <p className="mt-2.5 text-sm font-medium text-foreground">
          {dragging
            ? "Drop photos here to upload"
            : remaining <= 0
              ? `Maximum of ${maxImages} photos reached`
              : "Drag & drop photos here, or click to browse"}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          PNG, JPG, WebP up to 5MB each • {remaining} slot
          {remaining === 1 ? "" : "s"} left
        </p>
      </div>

      {/* Inline Validation Errors */}
      {(validationErrors.length > 0 || error) && (
        <div
          role="alert"
          className="space-y-1 rounded-lg border border-rose-500/30 bg-rose-500/5 p-3 text-xs text-rose-700 dark:text-rose-300"
        >
          {error && (
            <p className="flex items-start gap-1.5 font-medium">
              <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
              <span>{error}</span>
            </p>
          )}
          {validationErrors.map((msg, idx) => (
            <p key={idx} className="flex items-start gap-1.5">
              <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
              <span>{msg}</span>
            </p>
          ))}
        </div>
      )}

      {/* Direct URL Fallback */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Link2 className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="url"
            value={manualUrl}
            onChange={(e) => setManualUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddUrl();
              }
            }}
            placeholder="Or paste a direct image URL (https://...)"
            disabled={images.length >= maxImages}
            className="h-9 w-full rounded-lg border border-border bg-background pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20 disabled:opacity-60"
          />
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleAddUrl}
          disabled={!manualUrl.trim() || images.length >= maxImages}
          className="h-9 text-xs"
        >
          Add URL
        </Button>
      </div>

      {/* Uploaded Grid + Uploading Skeleton Tiles */}
      {(images.length > 0 || uploadingCount > 0) && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {images.map((url, idx) => (
            <div
              key={`${url}-${idx}`}
              className={cn(
                "group relative aspect-square overflow-hidden rounded-xl border bg-muted",
                idx === 0
                  ? "border-emerald-600 ring-1 ring-emerald-600/30"
                  : "border-border"
              )}
            >
              <img
                src={url}
                alt={`Listing photo ${idx + 1}`}
                className="h-full w-full object-cover"
              />

              {/* Top-left Cover Badge */}
              {idx === 0 && (
                <span className="absolute left-2 top-2 rounded-md bg-emerald-600 px-2 py-0.5 text-[10px] font-semibold text-white shadow-xs">
                  Cover
                </span>
              )}

              {/* Top-right Remove Button */}
              <button
                type="button"
                onClick={() => handleRemove(idx)}
                aria-label={`Remove photo ${idx + 1}`}
                className="absolute right-2 top-2 grid size-6 place-items-center rounded-full bg-background/90 text-foreground shadow-sm transition hover:bg-rose-600 hover:text-white"
              >
                <X className="size-3.5" />
              </button>

              {/* Set Cover Button for non-cover images */}
              {idx > 0 && (
                <button
                  type="button"
                  onClick={() => handleSetCover(idx)}
                  className="absolute inset-x-2 bottom-2 inline-flex items-center justify-center gap-1 rounded-lg bg-background/90 px-2 py-1 text-[11px] font-medium text-foreground shadow-sm backdrop-blur transition hover:bg-emerald-600 hover:text-white sm:opacity-0 sm:group-hover:opacity-100"
                >
                  <Star className="size-3" />
                  Set Cover
                </button>
              )}
            </div>
          ))}

          {/* Uploading Placeholder Tiles */}
          {Array.from({ length: uploadingCount }).map((_, idx) => (
            <div
              key={`uploading-${idx}`}
              className="flex aspect-square flex-col items-center justify-center rounded-xl border border-dashed border-emerald-600/40 bg-emerald-500/5"
            >
              <Loader2 className="size-5 animate-spin text-emerald-600" />
              <span className="mt-1.5 text-[10px] font-medium text-muted-foreground">
                Uploading...
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
