import { PublicShell } from "@/components/public/PublicShell";
import type { Metadata } from "next";
import Link from "next/link";
import { getSite } from "@/lib/site";
import { SafeImage } from "@/components/public/SafeImage";

export const metadata: Metadata = {
  title: "Updates",
  description: "Latest news, camps, and community stories from Gaddes Foundation.",
};

export default function UpdatesPage() {
  const site = getSite();

  return (
    <PublicShell>
      <div className="container-page py-14 md:py-20 space-y-12">
      <div className="max-w-2xl space-y-3">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
          News &amp; Media
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-bold text-ink">
          Updates
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {site.updates.map((u) => (
          <Link
            key={u.slug}
            href={`/updates/${u.slug}`}
            className="group rounded-card border border-border bg-white overflow-hidden transition-shadow duration-200 hover:shadow-md"
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden">
              <SafeImage
                src={u.image}
                alt={u.alt}
                sizes="(max-width: 768px) 100vw, 50vw"
                className="transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </div>
            <div className="p-6 space-y-2">
              <p className="text-xs font-semibold text-accent">
                {u.date} â€¢ {u.category}
              </p>
              <h2 className="font-serif text-2xl font-bold text-ink group-hover:text-accent transition-colors">
                {u.title}
              </h2>
              <p className="text-sm text-muted leading-relaxed">{u.summary}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  
    </PublicShell>
  );
}

