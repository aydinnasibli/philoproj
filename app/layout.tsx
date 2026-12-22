import type { Metadata, Viewport } from "next";
import {
  EB_Garamond,
  Cinzel,
} from "next/font/google";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import { Suspense } from "react";
import NavigationSidebar from "@/components/layout/NavigationSidebar";
import ReadingSync from "@/components/reader/ReadingSync";
import CookieConsent from "@/components/consent/CookieConsent";
import { Providers } from "./providers";
import { AuthModalProvider } from "@/components/auth/AuthModal";
import { SITE_URL as siteUrl } from "@/lib/site";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/seo";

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
    template: `%s | ${SITE_NAME}`,
    default: SITE_NAME,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME, url: siteUrl }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: "education",
  // Long snippets and large image previews let search and AI answers quote and show more of each page.
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-snippet": -1, "max-image-preview": "large", "max-video-preview": -1 },
  },
  formatDetection: { telephone: false, address: false, email: false },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    url: siteUrl,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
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
      <body>
        <ClerkProvider telemetry={{ disabled: true }} signInUrl="/#sign-in" signUpUrl="/#sign-up">
          <Providers initialTheme="light">
            <AuthModalProvider>
            <Suspense fallback={<div className="fixed inset-y-0 left-0 w-20" />}>
              <NavigationSidebar />
            </Suspense>
            <main className="md:ml-20 pt-(--mobile-header-h) md:pt-0 pb-(--mobile-nav-h) md:pb-0 min-h-screen">
              {children}
            </main>
            <CookieConsent />
            <ReadingSync />
            </AuthModalProvider>
          </Providers>
        </ClerkProvider>
      </body>
    </html>
  );
}
