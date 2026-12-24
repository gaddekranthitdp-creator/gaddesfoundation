import { PublicShell } from "@/components/public/PublicShell";
import type { Metadata } from "next";
import { GalleryGrid } from "@/components/public/GalleryGrid";

export const metadata: Metadata = {
  title: "Gallery",
  description: "Photos from Gaddes Foundation programs, camps, and community drives.",
};

export default function GalleryPage() {
  return (
    <PublicShell>
      <div className="container-page py-14 md:py-20 space-y-10">
      <div className="max-w-2xl space-y-3">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
          Photos
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-bold text-ink">
          Gallery
        </h1>
      </div>

      <GalleryGrid />
    </div>
  
    </PublicShell>
  );
}

