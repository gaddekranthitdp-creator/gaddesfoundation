import { PublicShell } from "@/components/public/PublicShell";
import type { Metadata } from "next";
import { getSite } from "@/lib/site";
import { SafeImage } from "@/components/public/SafeImage";

const site = getSite();

export const metadata: Metadata = {
  title: "About Us",
  description: site.about.mission,
};

export default function AboutPage() {
  return (
    <PublicShell>
      <div className="py-14 md:py-20 space-y-16">
      <section id="story" className="container-page max-w-4xl space-y-5">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
          {site.brand.name}
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-bold text-ink">
          {site.about.title}
        </h1>
        <h2 className="pt-4 font-serif text-2xl font-bold text-ink">
          {site.about.storyHeading}
        </h2>
        {site.about.story.map((p, i) => (
          <p key={i} className="text-base text-muted leading-relaxed">
            {p}
          </p>
        ))}
      </section>

      <section id="mission" className="bg-surface border-y border-border py-14">
        <div className="container-page grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="rounded-card border border-border bg-white p-8 space-y-3">
            <h2 className="font-serif text-2xl font-bold text-accent">
              Our Mission
            </h2>
            <p className="text-sm sm:text-base text-muted leading-relaxed">
              {site.about.mission}
            </p>
          </div>
          <div className="rounded-card border border-border bg-white p-8 space-y-3">
            <h2 className="font-serif text-2xl font-bold text-accent">
              Our Vision
            </h2>
            <p className="text-sm sm:text-base text-muted leading-relaxed">
              {site.about.vision}
            </p>
          </div>
        </div>
      </section>

      <section
        id="founder"
        className="container-page grid grid-cols-1 md:grid-cols-12 gap-10 items-center"
      >
        <div className="md:col-span-5">
          <div className="relative aspect-[4/5] w-full overflow-hidden rounded-card border border-border">
            <SafeImage
              src={site.founder.photo}
              alt={site.founder.photoAlt}
              sizes="(max-width: 768px) 100vw, 40vw"
            />
          </div>
        </div>
        <div className="md:col-span-7 space-y-4">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
            {site.founder.eyebrow}
          </p>
          <blockquote className="font-serif text-2xl font-medium text-ink">
            &ldquo;{site.founder.quote}&rdquo;
          </blockquote>
          <p className="text-sm sm:text-base text-muted leading-relaxed">
            {site.founder.fullMessage}
          </p>
          <div className="pt-2">
            <p className="font-semibold text-ink">{site.founder.name}</p>
            <p className="text-sm text-muted">{site.founder.designation}</p>
          </div>
        </div>
      </section>

      {site.about.team.length > 0 && (
        <section id="team" className="container-page space-y-8">
          <h2 className="font-serif text-3xl font-bold text-ink">Our Team</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {site.about.team.map((member) => (
              <div
                key={member.name}
                className="rounded-card border border-border bg-white p-6 space-y-1"
              >
                <p className="font-serif text-xl font-bold text-ink">
                  {member.name}
                </p>
                <p className="text-sm text-muted">{member.role}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  
    </PublicShell>
  );
}

