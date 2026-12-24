import { Header } from "./Header";
import { Footer } from "./Footer";
import { getSite } from "@/lib/site";

export function PublicShell({ children }: { children: React.ReactNode }) {
  const site = getSite();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NGO",
    name: site.brand.name,
    url: site.brand.siteUrl,
    description: site.brand.mission,
    email: site.contact.email,
    telephone: site.contact.phone,
    address: {
      "@type": "PostalAddress",
      streetAddress: site.contact.address,
    },
  };

  return (
    <div className="bg-bg text-ink min-h-screen flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Header />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <Footer />
    </div>
  );
}
