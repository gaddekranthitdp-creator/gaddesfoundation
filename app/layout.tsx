import type { Metadata, Viewport } from "next";
import { Inter, Fraunces } from "next/font/google";
import "./globals.css";
import { PwaRegister } from "@/components/PwaRegister";
import { getSite } from "@/lib/site";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const site = getSite();

export const metadata: Metadata = {
  title: {
    default: `${site.brand.name} — ${site.brand.tagline}`,
    template: `%s | ${site.brand.name}`,
  },
  description: site.brand.mission,
  manifest: "/manifest.json",
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/icon-192.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "GaddesFoundation",
  },
};

export const viewport: Viewport = {
  themeColor: "#B3261E",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${fraunces.variable}`}>
      <body className="font-sans bg-[#FFFBF2] text-[#1F1410] min-h-screen">
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
