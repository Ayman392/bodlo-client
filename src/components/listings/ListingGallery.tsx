"use client";

import { useState } from "react";

interface ListingGalleryProps {
  images: string[];
  title: string;
}

export function ListingGallery({ images, title }: ListingGalleryProps) {
  const [selected, setSelected] = useState(images[0] ?? "");
  const activeImage = selected || images[0] || "";

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-2xl border bg-muted aspect-[4/3]">
        {activeImage ? (
          <img
            src={activeImage}
            alt={title}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            No image available
          </div>
        )}
      </div>

      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {images.map((img, i) => (
            <button
              key={`${img}-${i}`}
              type="button"
              onClick={() => setSelected(img)}
              className={`h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 ${
                activeImage === img
                  ? "border-foreground"
                  : "border-transparent opacity-70 hover:opacity-100"
              }`}
            >
              <img
                src={img}
                alt={`${title} ${i + 1}`}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default ListingGallery;
