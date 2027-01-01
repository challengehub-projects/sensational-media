import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { RealtimeSync } from "@/components/site/realtime-sync";
import { PushPrompt } from "@/components/site/push-prompt";
import { siteLinks } from "@/lib/site-links";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = siteLinks.site.url;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "DE SENSATIONAL MEDIA | News, Entertainment and Campus Reporting",
    template: "%s | DE SENSATIONAL MEDIA",
  },
  description: siteLinks.site.description,
  verification: {
    google: "FV2fky_pLLCyegbl9wjXOFYQlEZsu3XKmAQtkEWes3M",
  },
  // app/icon.jpg and app/apple-icon.jpg are detected automatically by Next.js.
  // Declaring them here as well caused duplicate preload warnings.
  openGraph: {
    title: "DE SENSATIONAL MEDIA | News, Entertainment and Campus Reporting",
    description: siteLinks.site.description,
    url: siteUrl,
    siteName: "DE SENSATIONAL MEDIA",
    locale: "en_NG",
    type: "website",
    images: [
      {
        url: "/icon.jpg",
        type: "image/jpeg",
        width: 1010,
        height: 720,
        alt: "DE SENSATIONAL MEDIA",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "DE SENSATIONAL MEDIA | News, Entertainment and Campus Reporting",
    description: siteLinks.site.description,
    images: ["/icon.jpg"],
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
        <RealtimeSync />
        <Header />
        <div className="flex-1">{children}</div>
        <Footer />
        <PushPrompt />
      </body>
    </html>
  );
}
