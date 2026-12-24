import { PublicShell } from "@/components/public/PublicShell";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getSite } from "@/lib/site";
import { SafeImage } from "@/components/public/SafeImage";

export default function HomePage() {
  const site = getSite();
  const hero = site.heroSlides[0];

  return (
    <PublicShell>
      {/* Simple centered text hero */}
      <section className="bg-[#FAF8F5] border-b border-border py-14 md:py-24">
        <div className="container-page text-center max-w-3xl space-y-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9F231B]">
            GADDES FOUNDATION
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl font-semibold tracking-tight text-[#1A1A1A] leading-[1.12]">
            {hero.title}
          </h1>
          <p className="mx-auto max-w-xl text-base sm:text-lg text-[#5F5B57] leading-relaxed">
            {hero.subtitle}
          </p>
          <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
            <Link href="/about" className="btn-site-accent">
              About Us
            </Link>
            <Link href="/contact" className="btn-outline">
              Contact
            </Link>
          </div>
        </div>
      </section>

      {/* Inspiration overview */}
      <section className="bg-white border-b border-border py-14 md:py-24">
        <div className="container-page max-w-3xl text-center space-y-5">
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#1A1A1A] leading-tight">
            The Inspiration Behind Our Foundation
          </h2>
          <p className="text-base text-[#5F5B57] leading-relaxed">
            {site.founder.fullMessage}
          </p>
          <div className="pt-2">
            <Link
              href="/about"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#9F231B] hover:underline underline-offset-4"
            >
              Read About Us
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* What We Do */}
      <section className="bg-[#FAF8F5] border-b border-border py-14 md:py-24">
        <div className="container-page space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9F231B]">
                Our Core Initiatives
              </p>
              <h2 className="mt-1.5 font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#1A1A1A]">
                What We Do
              </h2>
            </div>
            <Link
              href="/what-we-do"
              className="text-sm font-semibold text-[#9F231B] hover:underline underline-offset-4"
            >
              View all initiatives
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {site.focusAreas.map((area) => (
              <Link
                key={area.slug}
                href={`/what-we-do/${area.slug}`}
                className="group rounded-xl border border-border bg-white overflow-hidden transition-colors duration-200 hover:border-[#9F231B]/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9F231B]"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#FAF8F5]">
                  <SafeImage
                    src={area.image}
                    alt={area.alt}
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </div>
                <div className="p-6 space-y-2">
                  <h3 className="font-serif text-lg sm:text-xl font-semibold text-[#1A1A1A] group-hover:text-[#9F231B] transition-colors leading-snug">
                    {area.title}
                  </h3>
                  <p className="text-sm text-[#5F5B57] leading-relaxed">
                    {area.short}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Vision & Mission */}
      <section className="bg-white py-14 md:py-24">
        <div className="container-page grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-xl border border-border bg-[#FAF8F5] p-8 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9F231B]">
              Our Vision
            </p>
            <p className="text-sm sm:text-base text-[#5F5B57] leading-relaxed">
              {site.about.vision}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-[#FAF8F5] p-8 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9F231B]">
              Our Mission
            </p>
            <p className="text-sm sm:text-base text-[#5F5B57] leading-relaxed">
              {site.about.mission}
            </p>
          </div>
        </div>
      </section>

      {/* Contact CTA */}
      <section className="bg-[#FAF8F5] border-t border-border py-14 md:py-24">
        <div className="container-page text-center max-w-2xl space-y-4">
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1A1A1A]">
            Need Assistance or Want to Connect?
          </h2>
          <p className="text-sm sm:text-base text-[#5F5B57] leading-relaxed">
            {site.about.closingTagline}
          </p>
          <div className="pt-2">
            <Link href="/contact" className="btn-site-accent">
              Contact Us
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
