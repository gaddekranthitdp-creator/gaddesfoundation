import { PublicShell } from "@/components/public/PublicShell";
import type { Metadata } from "next";
import { getSite } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
};

export default function PrivacyPage() {
  const { legal, brand } = getSite();

  return (
    <PublicShell>
      <div className="container-page py-14 md:py-20 space-y-8 max-w-3xl">
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
          {brand.name}
        </p>
        <h1 className="font-serif text-4xl font-bold text-ink">
          Privacy Policy
        </h1>
        <p className="text-xs text-muted">Last updated: {legal.privacyUpdated}</p>
      </div>

      <div className="space-y-6">
        {legal.privacySections.map((s) => (
          <section key={s.heading} className="space-y-2">
            <h2 className="font-serif text-2xl font-bold text-ink">
              {s.heading}
            </h2>
            <p className="text-sm sm:text-base text-muted leading-relaxed">
              {s.body}
            </p>
          </section>
        ))}
      </div>
    </div>
  
    </PublicShell>
  );
}

