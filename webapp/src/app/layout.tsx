import type { Metadata } from "next";
import Script from "next/script";
import { Geist, Geist_Mono } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { SplashLoader } from "@/components/ui/splash-loader";
import { NavigationProvider } from "@/components/ui/navigation-loader";
import { SmoothScroll } from "@/components/ui/smooth-scroll";
import { GoogleAnalytics } from "@/components/legal/google-analytics";
import { ConsentBanner } from "@/components/legal/consent-banner";
import { GranularConsentModal } from "@/components/legal/granular-consent-modal";
import { DeploymentAutoRefresh } from "@/components/deployment-auto-refresh";
import "./globals.css";

import { GlobalScrollProgress } from "@/components/ui/global-scroll-progress";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://quantumveda.in"),
  title: {
    default: "The Quantum Veda • Aerospace Research & Education",
    template: "%s • The Quantum Veda",
  },
  description:
    "A futuristic aerospace research platform for satellite missions, propulsion experiments, public science programs, and collaboration. Join The Quantum Veda.",
  keywords: [
    "Quantum Veda",
    "The Quantum Veda",
    "space technology",
    "aerospace research",
    "satellite research",
    "propulsion",
    "community science",
  ],
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.png", type: "image/png", sizes: "512x512" },
      { url: "/favicon.png", type: "image/png", sizes: "32x32" },
    ],
    shortcut: "/favicon.ico",
    apple: [
      { url: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  openGraph: {
    title: "The Quantum Veda • Aerospace Research & Education",
    description: "A futuristic aerospace research platform for satellite missions, propulsion experiments, and collaborative science.",
    url: "https://quantumveda.in",
    siteName: "The Quantum Veda",
    locale: "en_US",
    type: "website",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "The Quantum Veda • Aerospace Research & Education",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "The Quantum Veda • Aerospace Research & Education",
    description: "A futuristic aerospace research platform for satellite missions, propulsion experiments, and collaborative science.",
    images: ["/og-image.png"],
  },
  alternates: {
    canonical: "https://quantumveda.in",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://quantumveda.in/#organization",
      "name": "The Quantum Veda",
      "url": "https://quantumveda.in",
      "logo": "https://quantumveda.in/images/logo.png",
      "image": "https://quantumveda.in/og-image.png",
      "description": "A futuristic aerospace research platform for satellite missions, propulsion experiments, and collaborative science.",
      "email": "thequantumveda42@gmail.com",
      "address": {
        "@type": "PostalAddress",
        "addressLocality": "Quantum Veda Office",
        "addressRegion": "Uttar Pradesh",
        "addressCountry": "IN"
      },
      "sameAs": [
        "https://www.linkedin.com/company/the-quantum-veda"
      ]
    },
    {
      "@type": "WebSite",
      "@id": "https://quantumveda.in/#website",
      "url": "https://quantumveda.in",
      "name": "The Quantum Veda",
      "image": "https://quantumveda.in/og-image.png",
      "publisher": {
        "@id": "https://quantumveda.in/#organization"
      }
    }
  ]
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} antialiased dark overflow-x-hidden`}
    >
      <body className="min-h-screen flex flex-col bg-black text-white selection:bg-white selection:text-black overflow-x-hidden">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
          }}
        />
        <GoogleAnalytics />
        <DeploymentAutoRefresh />
        <NavigationProvider>
          <SmoothScroll>
            <GlobalScrollProgress />
            <SplashLoader />
            <SiteHeader />
            <main className="flex-1 w-full max-w-[1600px] mx-auto px-3 md:px-4 lg:px-5 flex flex-col">
              {children}
            </main>
            <SiteFooter />
            <ConsentBanner />
            <GranularConsentModal />
          </SmoothScroll>
        </NavigationProvider>
        <Script
          src="https://darpan.quzar.in/widget.js"
          data-bot-id="nmUVr0aoz2o1rADN1jI3"
          data-avatar-url="https://quantumveda.in/images/logo.png"
          crossOrigin="anonymous"
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}
