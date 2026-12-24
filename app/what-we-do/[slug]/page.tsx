import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { getSite } from "@/lib/site";
import { SafeImage } from "@/components/public/SafeImage";
import { PublicShell } from "@/components/public/PublicShell";

const site = getSite();

export function generateStaticParams() {
  return site.focusAreas.map((area) => ({ slug: area.slug }));
}

export function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Metadata {
  const area = site.focusAreas.find((a) => a.slug === params.slug);
  if (!area) return { title: "Program Not Found" };
  return {
    title: area.title,
    description: area.short,
  };
}

export default function FocusAreaDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const area = site.focusAreas.find((a) => a.slug === params.slug);
  if (!area) notFound();

  return (
    <PublicShell>
    <div className="container-page py-12 md:py-20 space-y-8 max-w-4xl">
      <Link
        href="/what-we-do"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to What We Do
      </Link>

      <div className="space-y-4">
        <h1 className="font-serif text-4xl sm:text-5xl font-bold text-ink">
          {area.title}
        </h1>
        <p className="text-lg text-muted">{area.short}</p>
      </div>

      <div className="relative aspect-[16/9] w-full overflow-hidden rounded-card border border-border">
        <SafeImage src={area.image} alt={area.alt} priority sizes="100vw" />
      </div>

      <div className="space-y-4 text-base text-muted leading-relaxed">
        {area.body.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>

      {area.highlights.length > 0 && (
        <div className="rounded-card border border-border bg-surface p-6 space-y-3">
          <h2 className="font-serif text-xl font-bold text-ink">Highlights</h2>
          <ul className="space-y-2">
            {area.highlights.map((h) => (
              <li
                key={h}
                className="flex items-center gap-2 text-sm font-medium text-ink"
              >
                <CheckCircle2 className="h-4 w-4 text-accent shrink-0" />
                {h}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <Link href="/contact" className="btn-site-accent">
          Contact Us About This Program
        </Link>
      </div>
    </div>
    </PublicShell>
  );
}
