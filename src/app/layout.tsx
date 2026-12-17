import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { siteLinks } from "@/lib/site-links";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Sensational Media | FUTO Gist, As E Hot.",
    template: "%s | Sensational Media",
  },
  description:
    "Sensational Media is the fast, mobile-friendly home for FUTO gist, Naija entertainment, news, and sports.",
  openGraph: {
    title: "Sensational Media | FUTO Gist, As E Hot.",
    description:
      "Hot FUTO gist, Naija entertainment, news, and sports — fast on mobile and easy to share on WhatsApp.",
    url: siteUrl,
    siteName: "Sensational Media",
    locale: "en_NG",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Sensational Media | FUTO Gist, As E Hot.",
    description:
      "Hot FUTO gist, Naija entertainment, news, and sports — fast on mobile and easy to share on WhatsApp.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-[#FCFCFC] text-zinc-900">
        <Header />
        <div className="flex-1">{children}</div>
        <Footer />
      </body>
    </html>
  );
}
