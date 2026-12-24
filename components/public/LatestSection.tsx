"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Play, X } from "lucide-react";
import { getSite } from "@/lib/site";
import { SafeImage } from "./SafeImage";

export function LatestSection() {
  const items = getSite().latest;
  const [videoId, setVideoId] = useState<string | null>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setVideoId(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <section className="py-16 md:py-20">
      <div className="container-page space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
              Latest
            </p>
            <h2 className="mt-1 font-serif text-3xl sm:text-4xl font-bold text-ink">
              Stories &amp; Highlights
            </h2>
          </div>
          <Link
            href="/updates"
            className="text-sm font-semibold text-accent hover:underline"
          >
            View all updates
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {items.map((item) => {
            const inner = (
              <article className="group h-full rounded-card border border-border bg-white overflow-hidden transition-shadow duration-200 hover:shadow-md">
                <div className="relative aspect-[3/2] w-full overflow-hidden">
                  <SafeImage
                    src={item.thumbnail}
                    alt={item.alt}
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  {item.type === "video" && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                      <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-white text-accent shadow-lg">
                        <Play className="h-6 w-6 fill-current ml-0.5" />
                      </span>
                    </div>
                  )}
                </div>
                <div className="p-5 space-y-2">
                  <p className="text-xs font-medium text-muted">{item.date}</p>
                  <h3 className="font-serif text-xl font-bold text-ink group-hover:text-accent transition-colors">
                    {item.title}
                  </h3>
                </div>
              </article>
            );

            if (item.type === "video" && item.youtubeId) {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setVideoId(item.youtubeId!)}
                  className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-card"
                >
                  {inner}
                </button>
              );
            }

            return (
              <Link
                key={item.id}
                href={item.href || "/updates"}
                className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-card"
              >
                {inner}
              </Link>
            );
          })}
        </div>
      </div>

      {videoId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Video player"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setVideoId(null)}
        >
          <div
            className="w-full max-w-3xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-end">
              <button
                type="button"
                aria-label="Close video"
                onClick={() => setVideoId(null)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="relative aspect-video w-full overflow-hidden rounded-card bg-black">
              <iframe
                src={`https://www.youtube.com/embed/${encodeURIComponent(videoId)}?autoplay=1`}
                title="Gaddes Foundation video"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

