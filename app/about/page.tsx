import { PublicShell } from "@/components/public/PublicShell";
import type { Metadata } from "next";
import { getSite } from "@/lib/site";

const site = getSite();

export const metadata: Metadata = {
  title: "About Us",
  description: site.about.mission,
};

export default function AboutPage() {
  const { about } = site;

  return (
    <PublicShell>
      <div className="py-14 md:py-20 space-y-16">
        <section id="story" className="container-page max-w-4xl space-y-5">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
            {about.title}
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-bold text-ink">
            {about.subtitle}
          </h1>
          <p className="font-serif text-xl sm:text-2xl text-accent">
            {about.tagline}
          </p>
          <div className="pt-3 space-y-4">
            {about.story.map((p, i) => (
              <p key={i} className="text-base text-muted leading-relaxed">
                {p}
              </p>
            ))}
          </div>
        </section>

        <section id="founder" className="container-page space-y-12">
          <div className="max-w-4xl">
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink">
              {about.inspirationHeading}
            </h2>
          </div>

          <div className="space-y-10">
            {about.leaders.map((leader) => (
              <article
                key={leader.id}
                className="rounded-card border border-border bg-white p-6 sm:p-8 md:p-10 space-y-6"
              >
                <div className="space-y-1.5 border-b border-border pb-4">
                  <h3 className="font-serif text-2xl sm:text-3xl font-bold text-ink">
                    {leader.name}
                  </h3>
                  <p className="text-sm font-semibold text-accent">
                    {leader.roles}
                  </p>
                </div>

                <div className="space-y-4 max-w-4xl">
                  <h4 className="font-serif text-xl font-bold text-ink">
                    {leader.heading}
                  </h4>
                  {leader.intro.map((p, i) => (
                    <p key={i} className="text-sm sm:text-base text-muted leading-relaxed">
                      {p}
                    </p>
                  ))}
                </div>

                {leader.timeline.length > 0 && (
                  <div className="space-y-3 pt-2">
                    <h4 className="font-serif text-xl font-bold text-ink">
                      {leader.tableHeading}
                    </h4>
                    <div className="overflow-x-auto rounded-xl border border-border">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-surface text-ink">
                          <tr>
                            <th className="px-4 py-3 font-semibold border-b border-border whitespace-nowrap">
                              Period
                            </th>
                            <th className="px-4 py-3 font-semibold border-b border-border">
                              Position
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {leader.timeline.map((row) => (
                            <tr key={row.period} className="border-b last:border-b-0 border-border">
                              <td className="px-4 py-3 font-medium text-ink whitespace-nowrap">
                                {row.period}
                              </td>
                              <td className="px-4 py-3 text-muted">
                                {row.position}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {leader.outro.length > 0 && (
                  <div className="space-y-4 max-w-4xl">
                    {leader.outro.map((p, i) => (
                      <p key={i} className="text-sm sm:text-base text-muted leading-relaxed">
                        {p}
                      </p>
                    ))}
                  </div>
                )}

                {leader.list.length > 0 && (
                  <div className="space-y-3 max-w-4xl">
                    <p className="text-sm sm:text-base font-semibold text-ink">
                      {leader.listHeading}
                    </p>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm sm:text-base text-muted">
                      {leader.list.map((item) => (
                        <li key={item} className="flex items-start gap-2.5">
                          <span
                            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>

        <section className="bg-surface border-y border-border py-14">
          <div className="container-page max-w-4xl space-y-4">
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink">
              {about.sharedVisionHeading}
            </h2>
            {about.sharedVision.map((p, i) => (
              <p key={i} className="text-base text-muted leading-relaxed">
                {p}
              </p>
            ))}
          </div>
        </section>

        <section id="mission" className="container-page grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="rounded-card border border-border bg-white p-8 space-y-3">
            <h2 className="font-serif text-2xl font-bold text-accent">
              Our Vision
            </h2>
            <p className="text-sm sm:text-base text-muted leading-relaxed">
              {about.vision}
            </p>
          </div>
          <div className="rounded-card border border-border bg-white p-8 space-y-3">
            <h2 className="font-serif text-2xl font-bold text-accent">
              Our Mission
            </h2>
            <p className="text-sm sm:text-base text-muted leading-relaxed">
              {about.mission}
            </p>
          </div>
        </section>

        <section id="initiatives" className="bg-surface border-y border-border py-14">
          <div className="container-page space-y-8">
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink">
              {about.initiativesHeading}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {about.initiatives.map((init) => (
                <div
                  key={init.number}
                  className="rounded-card border border-border bg-white p-6 sm:p-8 space-y-3"
                >
                  <p className="text-xs font-bold tracking-[0.16em] text-accent">
                    {init.number}
                  </p>
                  <h3 className="font-serif text-xl sm:text-2xl font-bold text-ink">
                    {init.title}
                  </h3>
                  <p className="text-sm sm:text-base text-muted leading-relaxed">
                    {init.description}
                  </p>
                  {init.items.length > 0 && (
                    <ul className="pt-1 space-y-1.5 text-sm text-muted">
                      {init.items.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <span
                            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="values" className="container-page space-y-8">
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink">
            {about.valuesHeading}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {about.values.map((v) => (
              <div
                key={v.title}
                className="rounded-card border border-border bg-white p-6 space-y-1.5"
              >
                <h3 className="font-serif text-xl font-bold text-accent">
                  {v.title}
                </h3>
                <p className="text-sm text-muted leading-relaxed">
                  {v.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="container-page">
          <div className="rounded-card bg-accent px-6 py-12 sm:px-10 text-center text-white space-y-4">
            <p className="mx-auto max-w-3xl font-serif text-xl sm:text-2xl leading-relaxed">
              {about.closingQuote}
            </p>
            <div className="pt-2 space-y-1">
              <p className="text-xs font-bold tracking-[0.2em] uppercase">
                {about.closingBrand}
              </p>
              <p className="text-sm text-white/90">{about.closingTagline}</p>
            </div>
          </div>
        </section>
      </div>
    </PublicShell>
  );
}
