"use client";

import { useEffect, useState } from "react";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import { getSite } from "@/lib/site";
import { SafeImage } from "./SafeImage";

export function GalleryGrid() {
  const photos = getSite().gallery;
  const [idx, setIdx] = useState<number | null>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (idx === null) return;
      if (e.key === "Escape") setIdx(null);
      if (e.key === "ArrowRight") setIdx((idx + 1) % photos.length);
      if (e.key === "ArrowLeft")
        setIdx((idx - 1 + photos.length) % photos.length);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [idx, photos.length]);

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {photos.map((photo, i) => (
          <button
            key={`${photo.src}-${i}`}
            type="button"
            onClick={() => setIdx(i)}
            className="group relative aspect-[4/3] overflow-hidden rounded-card border border-border bg-surface text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <SafeImage
              src={photo.src}
              alt={photo.alt}
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              className="transition-transform duration-300 group-hover:scale-[1.03]"
            />
          </button>
        ))}
      </div>

      {idx !== null && photos[idx] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={photos[idx].alt}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setIdx(null)}
        >
          <div
            className="relative w-full max-w-4xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between text-white text-sm">
              <span>{photos[idx].caption}</span>
              <button
                type="button"
                aria-label="Close lightbox"
                onClick={() => setIdx(null)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-card bg-black">
              <SafeImage
                src={photos[idx].src}
                alt={photos[idx].alt}
                sizes="90vw"
              />
            </div>
            <div className="flex justify-between">
              <button
                type="button"
                aria-label="Previous photo"
                onClick={() =>
                  setIdx((idx - 1 + photos.length) % photos.length)
                }
                className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-ink"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Next photo"
                onClick={() => setIdx((idx + 1) % photos.length)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-ink"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

