import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { CurrencyProvider } from "@/components/currency-provider";
import { VisitorCountryProvider } from "@/components/visitor-country-provider";
import { SiteHeader } from "@/components/site-header";
import { MobileBottomNav } from "@/components/mobile-bottom-nav";
import { SiteFooter } from "@/components/site-footer";
import { getSyncSettings } from "@/db/repository";
import { getCurrentSession } from "@/lib/auth";
import { formatRelativeMinutes } from "@/lib/currency";
import { detectVisitorCountryFromServer } from "@/lib/geo";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://nichot.vercel.app";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0F2A4A",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Nichot | Emplois Internationaux, Programmes d'Immigration & CV ATS",
    template: "%s | Nichot",
  },
  description:
    "Trouvez des offres d'emploi locales et internationales avec visa, suivez étape par étape les procédures officielles d'immigration (Canada, Lituanie, France, Chine, Russie) et créez un CV adapté à chaque pays.",
  keywords: [
    "offres emploi international visa",
    "immigrer au canada entrée express",
    "travailler en lituanie permis migris",
    "passeport talent france",
    "travailler en chine visa z",
    "permis hqs russie",
    "générateur cv format canada",
    "emploi cameroun",
  ],
  openGraph: {
    type: "website",
    locale: "fr_FR",
    siteName: "Nichot",
    title: "Nichot | Emplois Internationaux, Programmes d'Immigration & CV ATS",
    description:
      "Votre boussole claire pour travailler à l'étranger ou localement, suivre vos démarches visa sans intermédiaire et générer un CV sur-mesure.",
  },
  alternates: {
    canonical: SITE_URL,
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [syncSettings, session, detectedVisitor] = await Promise.all([
    getSyncSettings().catch(() => ({
      intervalMinutes: 15,
      lastSyncAt: new Date().toISOString(),
    })),
    getCurrentSession().catch(() => null),
    detectVisitorCountryFromServer().catch(() => ({
      slug: "gabon",
      source: "default" as const,
    })),
  ]);

  const lastSyncLabel = formatRelativeMinutes(syncSettings.lastSyncAt);

  return (
    <html lang="fr" className={`${inter.variable} ${jakarta.variable}`}>
      <body className="min-h-screen overflow-x-hidden bg-[#FAF9F6] text-slate-900 antialiased">
        <CurrencyProvider>
          <VisitorCountryProvider initialCountrySlug={detectedVisitor.slug}>
            <SiteHeader
              syncIntervalMinutes={syncSettings.intervalMinutes}
              lastSyncLabel={lastSyncLabel}
              userRole={session?.role ?? null}
              userName={session?.fullName ?? null}
            />
            <main className="mx-auto min-h-[70vh] max-w-7xl px-3.5 py-6 sm:px-6 sm:py-8">
              {children}
            </main>
            <SiteFooter
              syncIntervalMinutes={syncSettings.intervalMinutes}
              lastSyncLabel={lastSyncLabel}
            />
            <MobileBottomNav />
          </VisitorCountryProvider>
        </CurrencyProvider>
      </body>
    </html>
  );
}
