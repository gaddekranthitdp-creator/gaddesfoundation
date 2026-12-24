"use client";

import Link from "next/link";
import { ArrowUp, Mail, Phone, MapPin } from "lucide-react";
import { getSite, getAdminLoginUrl } from "@/lib/site";
import { BrandLogo } from "./BrandLogo";

export function Footer() {
  const site = getSite();
  const loginUrl = getAdminLoginUrl();
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-border bg-surface text-ink">
      <div className="container-page py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
        {/* Brand & Contact */}
        <div className="space-y-4">
          <BrandLogo />
          <p className="text-sm text-muted leading-relaxed">
            {site.brand.mission}
          </p>
          <div className="space-y-2 text-xs text-muted">
            <p className="flex items-start gap-2">
              <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-accent" />
              <span>{site.contact.address}</span>
            </p>
            <p className="flex items-center gap-2">
              <Mail className="h-4 w-4 shrink-0 text-accent" />
              <a
                href={`mailto:${site.contact.email}`}
                className="hover:text-ink underline-offset-2 hover:underline"
              >
                {site.contact.email}
              </a>
            </p>
            <p className="flex items-center gap-2">
              <Phone className="h-4 w-4 shrink-0 text-accent" />
              <a
                href={`tel:${site.contact.phone.replace(/\s+/g, "")}`}
                className="hover:text-ink"
              >
                {site.contact.phone}
              </a>
            </p>
          </div>
        </div>

        {/* About & Quick Links */}
        <div className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-ink">
            Quick Links
          </h2>
          <ul className="space-y-2 text-sm text-muted">
            <li><Link href="/about" className="hover:text-accent">About Us</Link></li>
            <li><Link href="/what-we-do" className="hover:text-accent">What We Do</Link></li>
            <li><Link href="/updates" className="hover:text-accent">Updates</Link></li>
            <li><Link href="/gallery" className="hover:text-accent">Gallery</Link></li>
            <li><Link href="/contact" className="hover:text-accent">Contact</Link></li>
          </ul>
        </div>

        {/* Programs */}
        <div className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-ink">
            What We Do
          </h2>
          <ul className="space-y-2 text-sm text-muted">
            {site.focusAreas.map((area) => (
              <li key={area.slug}>
                <Link
                  href={`/what-we-do/${area.slug}`}
                  className="hover:text-accent"
                >
                  {area.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Social & Legal */}
        <div className="space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-ink">
            Connect
          </h2>
          {site.social.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {site.social.map((s) => (
                <a
                  key={s.name}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border border-border bg-white px-3 py-2 text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent"
                >
                  {s.name}
                </a>
              ))}
            </div>
          )}
          <div className="pt-2 space-y-2 text-sm text-muted">
            <div>
              <Link href="/privacy" className="hover:text-accent">
                Privacy Policy
              </Link>
            </div>
            <div>
              <Link href="/terms" className="hover:text-accent">
                Terms of Use
              </Link>
            </div>
            <div>
              <a
                href={loginUrl}
                className="font-semibold text-accent hover:underline"
              >
                Staff Login
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-border bg-white">
        <div className="container-page py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted">
          <p>
            Â© {year} {site.brand.name}. All rights reserved.
          </p>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium text-ink hover:border-accent hover:text-accent min-h-[38px]"
          >
            <ArrowUp className="h-3.5 w-3.5" />
            Back to top
          </button>
        </div>
      </div>
    </footer>
  );
}

