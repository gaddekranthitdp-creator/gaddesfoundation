"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronDown, Menu, X, Phone, Mail, ArrowRight } from "lucide-react";
import { getSite, getAdminLoginUrl } from "@/lib/site";
import { BrandLogo } from "./BrandLogo";

export function Header() {
  const site = getSite();
  const loginUrl = getAdminLoginUrl();
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileAccordion, setMobileAccordion] = useState<string | null>(null);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      {/* Subtle Top Bar */}
      <div className="hidden md:block border-b border-border bg-surface text-xs text-muted">
        <div className="container-page flex h-9 items-center justify-between">
          <div className="flex items-center gap-5">
            <a
              href={`mailto:${site.contact.email}`}
              className="inline-flex items-center gap-1.5 hover:text-ink"
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              {site.contact.email}
            </a>
            <a
              href={`tel:${site.contact.phone.replace(/\s+/g, "")}`}
              className="inline-flex items-center gap-1.5 hover:text-ink"
            >
              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
              {site.contact.phone}
            </a>
          </div>
          <span>{site.contact.hours}</span>
        </div>
      </div>

      {/* Sticky Header */}
      <header
        className="sticky top-0 z-40 border-b border-border bg-white/95 backdrop-blur"
        onMouseLeave={() => setOpenMenu(null)}
      >
        <div className="container-page flex h-16 md:h-20 items-center justify-between gap-4">
          <Link
            href="/"
            className="focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-lg"
          >
            <BrandLogo />
          </Link>

          {/* Desktop Nav */}
          <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-1">
            {site.nav.map((item) =>
              item.megaMenu ? (
                <div
                  key={item.label}
                  className="relative"
                  onMouseEnter={() => setOpenMenu(item.label)}
                >
                  <button
                    type="button"
                    aria-expanded={openMenu === item.label}
                    onClick={() =>
                      setOpenMenu(openMenu === item.label ? null : item.label)
                    }
                    className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-ink transition-colors hover:text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent min-h-[44px]"
                  >
                    {item.label}
                    <ChevronDown
                      className={`h-4 w-4 transition-transform duration-150 ${
                        openMenu === item.label ? "rotate-180" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </div>
              ) : (
                <Link
                  key={item.label}
                  href={item.href}
                  className="inline-flex items-center rounded-lg px-3 py-2 text-sm font-medium text-ink transition-colors hover:text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent min-h-[44px]"
                >
                  {item.label}
                </Link>
              )
            )}
          </nav>

          {/* Desktop Actions */}
          <div className="hidden lg:flex items-center gap-2.5">
            {site.brand.showDonateButton && (
              <Link href={site.brand.donateHref} className="btn-outline text-xs px-4 py-2.5">
                {site.brand.donateLabel}
              </Link>
            )}
            <a href={loginUrl} className="btn-site-accent text-xs px-4 py-2.5">
              Login
            </a>
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="lg:hidden inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border text-ink"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>

        {/* Desktop Mega Menu Panel */}
        {openMenu &&
          site.nav
            .filter((n) => n.label === openMenu && n.megaMenu)
            .map((item) => (
              <div
                key={item.label}
                className="hidden lg:block absolute inset-x-0 top-full border-b border-border bg-white shadow-lg"
              >
                <div className="container-page py-8 grid grid-cols-12 gap-8">
                  <div className="col-span-4 space-y-3 border-r border-border pr-6">
                    <h2 className="font-serif text-2xl font-bold text-ink">
                      {item.megaMenu!.title}
                    </h2>
                    <p className="text-sm text-muted leading-relaxed">
                      {item.megaMenu!.description}
                    </p>
                    <Link
                      href={item.megaMenu!.knowMoreHref}
                      onClick={() => setOpenMenu(null)}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
                    >
                      Know More <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                  <div className="col-span-8 grid grid-cols-2 gap-4">
                    {item.megaMenu!.links.map((sub) => (
                      <Link
                        key={sub.href}
                        href={sub.href}
                        onClick={() => setOpenMenu(null)}
                        className="rounded-xl border border-transparent p-3 transition-colors hover:border-border hover:bg-surface"
                      >
                        <p className="text-sm font-semibold text-ink">
                          {sub.label}
                        </p>
                        <p className="mt-0.5 text-xs text-muted">
                          {sub.description}
                        </p>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            ))}
      </header>

      {/* Mobile Full-Screen Drawer */}
      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile menu"
          className="fixed inset-0 z-50 bg-white flex flex-col lg:hidden overflow-y-auto"
        >
          <div className="flex h-16 items-center justify-between border-b border-border px-4">
            <BrandLogo />
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border text-ink"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="flex-1 px-4 py-6 space-y-1">
            {site.nav.map((item) =>
              item.megaMenu ? (
                <div key={item.label} className="border-b border-border py-1">
                  <button
                    type="button"
                    aria-expanded={mobileAccordion === item.label}
                    onClick={() =>
                      setMobileAccordion(
                        mobileAccordion === item.label ? null : item.label
                      )
                    }
                    className="flex w-full items-center justify-between py-3 text-base font-semibold text-ink min-h-[44px]"
                  >
                    <span>{item.label}</span>
                    <ChevronDown
                      className={`h-4 w-4 transition-transform ${
                        mobileAccordion === item.label ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {mobileAccordion === item.label && (
                    <div className="pb-3 pl-3 space-y-1">
                      {item.megaMenu.links.map((sub) => (
                        <Link
                          key={sub.href}
                          href={sub.href}
                          onClick={() => setMobileOpen(false)}
                          className="block rounded-lg px-3 py-2.5 text-sm text-muted hover:bg-surface hover:text-ink"
                        >
                          {sub.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="block border-b border-border py-4 text-base font-semibold text-ink"
                >
                  {item.label}
                </Link>
              )
            )}
          </nav>

          <div className="border-t border-border p-4 space-y-2.5">
            {site.brand.showDonateButton && (
              <Link
                href={site.brand.donateHref}
                onClick={() => setMobileOpen(false)}
                className="btn-outline w-full"
              >
                {site.brand.donateLabel}
              </Link>
            )}
            <a href={loginUrl} className="btn-site-accent w-full">
              Login
            </a>
          </div>
        </div>
      )}
    </>
  );
}

