import type { Metadata, Viewport } from "next";
import {
  EB_Garamond,
  Cinzel,
} from "next/font/google";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import { Suspense, ViewTransition } from "react";
import NavigationSidebar from "@/components/layout/NavigationSidebar";
import CookieConsent from "@/components/consent/CookieConsent";
import NavReady from "@/components/layout/NavReady";
import { Providers } from "./providers";
import { HERO_SKIP_SCRIPT } from "@/lib/hero";

const ebGaramond = EB_Garamond({
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["normal", "italic"],
  display: "optional",
  variable: "--font-eb-garamond",
});

const cinzel = Cinzel({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "optional",
  variable: "--font-cinzel",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://thelivingmanuscript.com";

export const viewport: Viewport = {
  // The site starts in light mode for everyone; the in-app toggle switches to dark.
  // (Following the OS here made dark-OS users see a black flash and a dark browser bar
  // over the light page.) providers.tsx keeps theme-color in sync with the toggle.
  themeColor: "#FCFBF9",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    template: "%s | The Living Manuscript",
    default: "The Living Manuscript",
  },
  description:
    "A living map of Western philosophical thought — trace the lineage, ideas, and connections of history's greatest thinkers.",
  keywords: ["philosophy", "philosophers", "history of philosophy", "network", "lineage"],
  openGraph: {
    type: "website",
    siteName: "The Living Manuscript",
    title: "The Living Manuscript",
    description:
      "A living map of Western philosophical thought — trace the lineage, ideas, and connections of history's greatest thinkers.",
    url: siteUrl,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "The Living Manuscript",
    description:
      "A living map of Western philosophical thought — trace the lineage, ideas, and connections of history's greatest thinkers.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      // Lets Next turn smooth scrolling off during navigation (otherwise every page change visibly scrolls).
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${ebGaramond.variable} ${cinzel.variable}`}
    >
      <head>
        {/* Runs before the first paint: hides the home page's first-visit title screen for those who have left it. */}
        <script dangerouslySetInnerHTML={{ __html: HERO_SKIP_SCRIPT }} />
      </head>
      <body>
        <ClerkProvider telemetry={{ disabled: true }}>
          <Providers initialTheme="light">
            <Suspense fallback={<div className="fixed inset-y-0 left-0 w-20" />}>
              <NavigationSidebar />
            </Suspense>
            <main className="md:ml-20 pt-(--mobile-header-h) md:pt-0 pb-(--mobile-nav-h) md:pb-0 min-h-screen">
              <ViewTransition name="page-content">
                {children}
              </ViewTransition>
            </main>
            <CookieConsent />
            <NavReady />
          </Providers>
        </ClerkProvider>
      </body>
    </html>
  );
}
