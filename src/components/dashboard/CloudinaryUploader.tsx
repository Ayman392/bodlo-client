"use client";

import { ImagePlus, Link2, Loader2, Trash2 } from "lucide-react";
import { useRef, useState, type ChangeEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

interface CloudinaryUploaderProps {
  images: string[];
  onChange: (urls: string[]) => void;
  maxImages?: number;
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

export function CloudinaryUploader({
  images,
  onChange,
  maxImages = 8,
}: CloudinaryUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [manualUrl, setManualUrl] = useState("");

  const remaining = Math.max(0, maxImages - images.length);

  const handleFilesSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList).slice(0, remaining);
    if (files.length === 0) {
      toast.error(`Maximum of ${maxImages} images allowed.`);
      return;
    }

    setUploading(true);
    const uploadedUrls: string[] = [];

    try {
      for (const file of files) {
        if (!file.type.startsWith("image/")) {
          toast.error(`Skipped "${file.name}" (not an image file).`);
          continue;
        }
        try {
          const url = await uploadToCloudinary(file);
          uploadedUrls.push(url);
        } catch (err) {
          if (
            err instanceof Error &&
            err.message === "CLOUDINARY_NOT_CONFIGURED"
          ) {
            const fallbackUrl = await uploadToImgBBFallback(file);
            uploadedUrls.push(fallbackUrl);
          } else {
            throw err;
          }
        }
      }

      if (uploadedUrls.length > 0) {
        onChange([...images, ...uploadedUrls]);
        toast.success(
          `Uploaded ${uploadedUrls.length} image${uploadedUrls.length > 1 ? "s" : ""}.`
        );
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to upload images."
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleAddUrl = () => {
    const trimmed = manualUrl.trim();
    if (!trimmed) return;
    if (remaining <= 0) {
      toast.error(`Maximum of ${maxImages} images allowed.`);
      return;
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        throw new Error("Invalid protocol");
      }
    } catch {
      toast.error("Please enter a valid http(s) image URL.");
      return;
    }

    if (images.includes(trimmed)) {
      toast.info("This image URL is already added.");
      return;
    }

    onChange([...images, trimmed]);
    setManualUrl("");
  };

  const handleRemove = (index: number) => {
    onChange(images.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      {/* File Upload Dropzone */}
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 p-5 text-center">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => void handleFilesSelected(e)}
          className="hidden"
        />
        <ImagePlus className="size-7 text-muted-foreground" />
        <p className="mt-2 text-sm font-medium text-foreground">
          Upload product photos
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Cloudinary unsigned upload (up to {maxImages} images, {remaining}{" "}
          remaining)
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={uploading || remaining <= 0}
          onClick={() => fileInputRef.current?.click()}
          className="mt-3"
        >
          {uploading ? (
            <>
              <Loader2 className="mr-1.5 size-3.5 animate-spin" />
              Uploading...
            </>
          ) : (
            "Choose Images"
          )}
        </Button>
      </div>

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
            className="h-9 w-full rounded-lg border border-border bg-background pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleAddUrl}
          disabled={!manualUrl.trim() || remaining <= 0}
        >
          Add URL
        </Button>
      </div>

      {/* Previews */}
      {images.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {images.map((url, idx) => (
            <div
              key={`${url}-${idx}`}
              className="group relative aspect-square overflow-hidden rounded-xl border border-border bg-muted"
            >
              <img
                src={url}
                alt={`Listing preview ${idx + 1}`}
                className="h-full w-full object-cover"
              />
              {idx === 0 && (
                <span className="absolute left-1.5 top-1.5 rounded bg-foreground/85 px-1.5 py-0.5 text-[10px] font-medium text-background">
                  Primary
                </span>
              )}
              <button
                type="button"
                onClick={() => handleRemove(idx)}
                aria-label={`Remove image ${idx + 1}`}
                className="absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-full bg-background/90 text-foreground opacity-90 shadow-sm transition hover:bg-destructive hover:text-destructive-foreground"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
