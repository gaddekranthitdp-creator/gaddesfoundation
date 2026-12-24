import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getSite } from "@/lib/site";
import { SafeImage } from "@/components/public/SafeImage";
import { PublicShell } from "@/components/public/PublicShell";

const site = getSite();

export function generateStaticParams() {
  return site.updates.map((u) => ({ slug: u.slug }));
}

export function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Metadata {
  const item = site.updates.find((u) => u.slug === params.slug);
  if (!item) return { title: "Update Not Found" };
  return {
    title: item.title,
    description: item.summary,
  };
}

export default function UpdateDetailPage({
  params,
}: {
  params: { slug: string };
}) {
  const item = site.updates.find((u) => u.slug === params.slug);
  if (!item) notFound();

  return (
    <PublicShell>
    <article className="container-page py-12 md:py-20 space-y-8 max-w-3xl">
      <Link
        href="/updates"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Updates
      </Link>

      <div className="space-y-3">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
          {item.date} • {item.category}
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-bold text-ink">
          {item.title}
        </h1>
        <p className="text-lg text-muted">{item.summary}</p>
      </div>

      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-card border border-border">
        <SafeImage src={item.image} alt={item.alt} priority sizes="100vw" />
      </div>

      <div className="space-y-4 text-base text-muted leading-relaxed">
        {item.body.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
    </article>
    </PublicShell>
  );
}
