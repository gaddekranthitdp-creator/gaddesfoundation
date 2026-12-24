"use client";

import { useState } from "react";
import { Mail, MessageCircle } from "lucide-react";
import { getSite } from "@/lib/site";

export function SubscribeSection() {
  const { subscribe, contact, brand } = getSite();
  const [email, setEmail] = useState("");

  const mailHref = `mailto:${contact.email}?subject=${encodeURIComponent(
    `Subscribe to ${brand.name} updates`
  )}&body=${encodeURIComponent(
    `Hello ${brand.name},\n\nPlease add my email (${email || "your-email@example.com"}) to your updates list.`
  )}`;

  const waHref = `https://wa.me/${contact.whatsappNumber}?text=${encodeURIComponent(
    `Hello ${brand.name}, I would like to receive updates.${email ? ` My email: ${email}` : ""}`
  )}`;

  return (
    <section className="py-16 md:py-20 bg-surface border-t border-border">
      <div className="container-page max-w-2xl text-center space-y-5">
        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink">
          {subscribe.title}
        </h2>
        <p className="text-sm sm:text-base text-muted">{subscribe.text}</p>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={subscribe.placeholder}
            aria-label="Email address"
            className="flex-1 rounded-xl border border-border bg-white px-4 py-3 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent min-h-[44px]"
          />
          <a href={mailHref} className="btn-site-accent shrink-0">
            <Mail className="h-4 w-4" aria-hidden="true" />
            {subscribe.buttonLabel}
          </a>
        </div>

        <div className="pt-1">
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            {subscribe.whatsappLabel}
          </a>
        </div>
      </div>
    </section>
  );
}

