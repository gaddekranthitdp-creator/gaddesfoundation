import { PublicShell } from "@/components/public/PublicShell";
import Link from "next/link";
import { ArrowRight, MapPin, Calendar } from "lucide-react";
import { getSite } from "@/lib/site";
import { HeroSlider } from "@/components/public/HeroSlider";
import { LatestSection } from "@/components/public/LatestSection";
import { ImpactNumbers } from "@/components/public/ImpactNumbers";
import { SubscribeSection } from "@/components/public/SubscribeSection";
import { SafeImage } from "@/components/public/SafeImage";
import { Reveal } from "@/components/public/Reveal";

export default function HomePage() {
  const site = getSite();

  return (
    <PublicShell>
      <>
      {/* 2. Hero Slider */}
      <HeroSlider />

      {/* 3. Founder / Chairperson Message */}
      <section className="py-16 md:py-24">
        <Reveal className="container-page grid grid-cols-1 md:grid-cols-12 gap-10 items-center">
          <div className="md:col-span-5">
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-card border border-border">
              <SafeImage
                src={site.founder.photo}
                alt={site.founder.photoAlt}
                sizes="(max-width: 768px) 100vw, 40vw"
              />
            </div>
          </div>
          <div className="md:col-span-7 space-y-6">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
              {site.founder.eyebrow}
            </p>
            <blockquote className="font-serif text-2xl sm:text-3xl lg:text-4xl font-medium leading-snug text-ink">
              &ldquo;{site.founder.quote}&rdquo;
            </blockquote>
            <div>
              <p className="text-base font-semibold text-ink">
                {site.founder.name}
              </p>
              <p className="text-sm text-muted">{site.founder.designation}</p>
            </div>
            <div>
              <Link href={site.founder.ctaHref} className="btn-outline">
                {site.founder.ctaLabel}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </Reveal>
      </section>

      {/* 4. Latest (articles + lazy YouTube video modal) */}
      <LatestSection />

      {/* 5. Impact Numbers */}
      <ImpactNumbers />

      {/* 6. What We Do */}
      <section className="py-16 md:py-20">
        <Reveal className="container-page space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
                Our Programs
              </p>
              <h2 className="mt-1 font-serif text-3xl sm:text-4xl font-bold text-ink">
                What We Do
              </h2>
            </div>
            <Link
              href="/what-we-do"
              className="text-sm font-semibold text-accent hover:underline"
            >
              Explore all programs
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {site.focusAreas.map((area) => (
              <Link
                key={area.slug}
                href={`/what-we-do/${area.slug}`}
                className="group rounded-card border border-border bg-white overflow-hidden transition-shadow duration-200 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden">
                  <SafeImage
                    src={area.image}
                    alt={area.alt}
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-5 space-y-2">
                  <h3 className="font-serif text-xl font-bold text-ink group-hover:text-accent transition-colors">
                    {area.title}
                  </h3>
                  <p className="text-sm text-muted leading-relaxed">
                    {area.short}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </Reveal>
      </section>

      {/* 7. What's New */}
      <section className="py-16 md:py-20 bg-surface border-y border-border">
        <Reveal className="container-page space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
                News &amp; Media
              </p>
              <h2 className="mt-1 font-serif text-3xl sm:text-4xl font-bold text-ink">
                What&apos;s New
              </h2>
            </div>
            <Link
              href="/updates"
              className="text-sm font-semibold text-accent hover:underline"
            >
              See all news
            </Link>
          </div>

          <div className="divide-y divide-border rounded-card border border-border bg-white">
            {site.updates.slice(0, 4).map((u) => (
              <Link
                key={u.slug}
                href={`/updates/${u.slug}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 transition-colors hover:bg-surface"
              >
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-accent">
                    {u.date} â€¢ {u.category}
                  </p>
                  <h3 className="font-serif text-xl font-bold text-ink">
                    {u.title}
                  </h3>
                  <p className="text-sm text-muted">{u.summary}</p>
                </div>
                <ArrowRight className="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </Reveal>
      </section>

      {/* 8. Featured Story Banner */}
      <section className="py-16 md:py-20">
        <Reveal className="container-page">
          <div className="relative overflow-hidden rounded-card bg-[#1f1410] text-white min-h-[340px] flex items-center">
            <SafeImage
              src={site.featuredStory.image}
              alt={site.featuredStory.alt}
              sizes="100vw"
            />
            <div
              className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/55 to-black/25"
              aria-hidden="true"
            />
            <div className="relative z-10 p-8 sm:p-12 lg:p-16 max-w-2xl space-y-4">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/85">
                {site.featuredStory.eyebrow}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold leading-tight">
                {site.featuredStory.title}
              </h2>
              <p className="text-sm sm:text-base text-white/90">
                {site.featuredStory.subtitle}
              </p>
              <div className="pt-2">
                <Link href={site.featuredStory.ctaHref} className="btn-site-accent">
                  {site.featuredStory.ctaLabel}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* 9. Events */}
      <section className="py-12 md:py-16">
        <Reveal className="container-page space-y-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
              Calendar
            </p>
            <h2 className="mt-1 font-serif text-3xl sm:text-4xl font-bold text-ink">
              Events
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {site.events.map((ev) => (
              <div
                key={ev.id}
                className="rounded-card border border-border bg-white p-6 space-y-3"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-accent">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    {ev.date}
                  </span>
                  <span className="rounded-md bg-surface border border-border px-2 py-0.5 text-[11px] font-medium text-muted">
                    {ev.status}
                  </span>
                </div>
                <h3 className="font-serif text-xl font-bold text-ink">
                  {ev.title}
                </h3>
                <p className="flex items-start gap-1.5 text-sm text-muted">
                  <MapPin className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{ev.place}</span>
                </p>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      {/* 10. Join Us / Volunteer Card */}
      <section className="py-16 md:py-20">
        <Reveal className="container-page">
          <div className="grid grid-cols-1 md:grid-cols-2 overflow-hidden rounded-card border border-border bg-white">
            <div className="relative aspect-[4/3] md:aspect-auto min-h-[280px]">
              <SafeImage
                src={site.joinCard.image}
                alt={site.joinCard.alt}
                sizes="(max-width: 768px) 100vw, 50vw"
              />
            </div>
            <div className="p-8 sm:p-12 flex flex-col justify-center space-y-5">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
                {site.joinCard.eyebrow}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink">
                {site.joinCard.title}
              </h2>
              <p className="text-sm sm:text-base text-muted leading-relaxed">
                {site.joinCard.text}
              </p>
              <div>
                <Link href={site.joinCard.ctaHref} className="btn-site-accent">
                  {site.joinCard.ctaLabel}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* 11. Subscribe */}
      <SubscribeSection />
    </>
  
    </PublicShell>
  );
}

