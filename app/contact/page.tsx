import { PublicShell } from "@/components/public/PublicShell";
import type { Metadata } from "next";
import { MapPin, Phone, Mail, MessageCircle, ExternalLink, Clock } from "lucide-react";
import { getSite } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description: "Reach Gaddes Foundation by phone, email, WhatsApp, or visit our office.",
};

export default function ContactPage() {
  const { contact, brand } = getSite();
  const waHref = `https://wa.me/${contact.whatsappNumber}?text=${encodeURIComponent(
    `Hello ${brand.name}, I would like to get in touch.`
  )}`;

  return (
    <PublicShell>
      <div className="container-page py-14 md:py-20 space-y-12 max-w-4xl">
      <div className="space-y-3">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
          Reach Us
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-bold text-ink">
          Contact
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-card border border-border bg-white p-7 space-y-5">
          <div className="flex items-start gap-3">
            <MapPin className="h-5 w-5 text-accent shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-ink">Address</h2>
              <p className="mt-1 text-sm text-muted leading-relaxed">
                {contact.address}
              </p>
              <a
                href={contact.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
              >
                Open in Google Maps <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Clock className="h-5 w-5 text-accent shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-ink">Office Hours</h2>
              <p className="mt-1 text-sm text-muted">{contact.hours}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Phone className="h-5 w-5 text-accent shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-ink">Phone</h2>
              <a
                href={`tel:${contact.phone.replace(/\s+/g, "")}`}
                className="mt-1 block text-sm text-muted hover:text-accent"
              >
                {contact.phone}
              </a>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Mail className="h-5 w-5 text-accent shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-ink">Email</h2>
              <a
                href={`mailto:${contact.email}`}
                className="mt-1 block text-sm text-muted hover:text-accent"
              >
                {contact.email}
              </a>
            </div>
          </div>
        </div>

        <div className="rounded-card border border-border bg-surface p-7 flex flex-col justify-center space-y-5">
          <h2 className="font-serif text-2xl font-bold text-ink">
            Write or Message Us
          </h2>
          <p className="text-sm text-muted leading-relaxed">
            For program inquiries, volunteering, or support requests, reach out directly using email or WhatsApp.
          </p>
          <div className="space-y-3">
            <a href={`mailto:${contact.email}`} className="btn-site-accent w-full">
              <Mail className="h-4 w-4" />
              Send Email
            </a>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-outline w-full"
            >
              <MessageCircle className="h-4 w-4 text-accent" />
              Chat on WhatsApp
            </a>
          </div>
        </div>
      </div>
    </div>
  
    </PublicShell>
  );
}

