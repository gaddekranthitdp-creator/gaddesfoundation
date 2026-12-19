import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { PwaRegister } from "@/components/PwaRegister";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Gaddes Foundation — Beneficiary & Welfare Tracker",
  description:
    "Beneficiary distribution, inventory, referral letters, and TTD darshan tracking for Gaddes Foundation.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Gaddes Foundation",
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
    <html lang="en" className={inter.variable}>
      <body className="font-sans bg-[#FFFBF2] text-[#1F1410] min-h-screen">
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
