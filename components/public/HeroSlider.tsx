"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import { getSite } from "@/lib/site";
import { SafeImage } from "./SafeImage";

export function HeroSlider() {
  const slides = getSite().heroSlides.slice(0, 3);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const timer = setInterval(() => {
      setActive((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [slides.length, paused]);

  const current = slides[active];
  if (!current) return null;

  return (
    <section
      aria-label="Featured highlights"
      className="relative overflow-hidden bg-[#1f1410] text-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="relative h-[500px] sm:h-[560px] lg:h-[620px] w-full">
        <SafeImage
          src={current.image}
          alt={current.alt}
          priority
          sizes="100vw"
          className="transition-opacity duration-500"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/40 to-black/20"
          aria-hidden="true"
        />

        <div className="absolute inset-0 flex items-end sm:items-center">
          <div className="container-page pb-16 sm:pb-0 max-w-3xl space-y-5">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/85">
              {current.eyebrow}
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight tracking-tight">
              {current.title}
            </h1>
            <p className="text-base sm:text-lg text-white/90 leading-relaxed max-w-2xl">
              {current.subtitle}
            </p>
            <div className="pt-2">
              <Link href={current.ctaHref} className="btn-site-accent">
                {current.ctaLabel}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>

        {slides.length > 1 && (
          <div className="absolute bottom-5 inset-x-0">
            <div className="container-page flex items-center justify-between">
              <div className="flex items-center gap-2" role="tablist" aria-label="Slide selector">
                {slides.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={idx === active}
                    aria-label={`Show slide ${idx + 1}: ${s.title}`}
                    onClick={() => setActive(idx)}
                    className={`h-2.5 rounded-full transition-all duration-200 ${
                      idx === active
                        ? "w-8 bg-white"
                        : "w-2.5 bg-white/50 hover:bg-white/80"
                    }`}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Previous slide"
                  onClick={() =>
                    setActive((active - 1 + slides.length) % slides.length)
                  }
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/40 bg-black/30 text-white hover:bg-black/50"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  aria-label="Next slide"
                  onClick={() => setActive((active + 1) % slides.length)}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/40 bg-black/30 text-white hover:bg-black/50"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

