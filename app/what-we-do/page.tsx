import { PublicShell } from "@/components/public/PublicShell";
import type { Metadata } from "next";
import Link from "next/link";
import { getSite } from "@/lib/site";
import { SafeImage } from "@/components/public/SafeImage";

const site = getSite();

export const metadata: Metadata = {
  title: "What We Do",
  description: site.brand.mission,
};

export default function WhatWeDoPage() {
  return (
    <PublicShell>
      <div className="container-page py-14 md:py-20 space-y-12">
      <div className="max-w-2xl space-y-3">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
          Our Programs
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-bold text-ink">
          What We Do
        </h1>
        <p className="text-base text-muted">{site.brand.mission}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {site.focusAreas.map((area) => (
          <Link
            key={area.slug}
            href={`/what-we-do/${area.slug}`}
            className="group rounded-card border border-border bg-white overflow-hidden transition-shadow duration-200 hover:shadow-md"
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden">
              <SafeImage
                src={area.image}
                alt={area.alt}
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </div>
            <div className="p-6 space-y-2">
              <h2 className="font-serif text-xl font-bold text-ink group-hover:text-accent transition-colors">
                {area.title}
              </h2>
              <p className="text-sm text-muted leading-relaxed">{area.short}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  
    </PublicShell>
  );
}

