export interface ImgBBUploadResult {
  url: string;
  displayUrl: string;
  deleteUrl?: string;
}

/**
 * Uploads an image File to ImgBB using NEXT_PUBLIC_IMGBB_API_KEY
 * and returns the hosted image URL.
 */
export async function uploadImageToImgBB(file: File): Promise<ImgBBUploadResult> {
  const apiKey = process.env.NEXT_PUBLIC_IMGBB_API_KEY;
  if (!apiKey) {
    throw new Error(
      "NEXT_PUBLIC_IMGBB_API_KEY is not configured. Add it to .env.local or paste an image URL."
    );
  }

  if (!file.type.startsWith("image/")) {
    throw new Error("Please select a valid image file.");
  }

  const maxBytes = 10 * 1024 * 1024; // 10MB
  if (file.size > maxBytes) {
    throw new Error("Image file size must be under 10MB.");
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
    success?: boolean;
    data?: {
      url: string;
      display_url: string;
      delete_url?: string;
    };
    error?: { message?: string };
  };

  if (!response.ok || !payload.success || !payload.data?.display_url) {
    throw new Error(
      payload.error?.message || "Failed to upload image to ImgBB"
    );
  }

  return {
    url: payload.data.url,
    displayUrl: payload.data.display_url,
    deleteUrl: payload.data.delete_url,
  };
}
