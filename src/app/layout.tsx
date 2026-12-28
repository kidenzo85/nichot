import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { CurrencyProvider } from "@/components/currency-provider";
import { LocaleProvider } from "@/components/locale-provider";
import { AnalyticsTracker } from "@/components/analytics-tracker";
import { NavigationFeedback } from "@/components/navigation-feedback";
import { VisitorCountryProvider } from "@/components/visitor-country-provider";
import { SiteHeader } from "@/components/site-header";
import { MobileBottomNav } from "@/components/mobile-bottom-nav";
import { SiteFooter } from "@/components/site-footer";
import { WhatsAppSupportWidget } from "@/components/whatsapp-support-widget";
import {
  getPlatformPricingConfig,
  getSupportSettings,
  getSyncSettings,
  getUserById,
} from "@/db/repository";
import { getCurrentSession } from "@/lib/auth";
import { formatRelativeMinutes } from "@/lib/currency";
import { DEFAULT_PLATFORM_PRICING } from "@/lib/pricing-defaults";
import { cloneDefaultSupportSettings } from "@/lib/support-config";
import { detectVisitorCountryFromServer, getVisitorCountryOption } from "@/lib/geo";
import { SEO_KEYWORDS_BY_LOCALE } from "@/lib/i18n/keywords";
import { buildLanguageAlternates } from "@/lib/i18n/routes";
import { getRequestLocale, resolveRequestSiteUrl } from "@/lib/i18n/server";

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

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0F2A4A",
};

export async function generateMetadata(): Promise<Metadata> {
  const [locale, siteUrl] = await Promise.all([
    getRequestLocale(),
    resolveRequestSiteUrl(),
  ]);
  const homeSeo = SEO_KEYWORDS_BY_LOCALE[locale].home;
  const isEn = locale === "en";
  const googleVerification =
    process.env.GOOGLE_SITE_VERIFICATION?.trim() ||
    process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim();

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: homeSeo.metaTitle,
      template: "%s | Nichot",
    },
    description: homeSeo.metaDescription,
    keywords: [homeSeo.primary, ...homeSeo.longTail],
    ...(googleVerification
      ? {
          verification: {
            google: googleVerification,
          },
        }
      : {}),
    openGraph: {
      type: "website",
      locale: isEn ? "en_US" : "fr_FR",
      alternateLocale: isEn ? ["fr_FR"] : ["en_US"],
      siteName: "Nichot",
      title: homeSeo.metaTitle,
      description: homeSeo.metaDescription,
    },
    alternates: buildLanguageAlternates("/", "/en", locale, siteUrl),
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [
    locale,
    syncSettings,
    pricingConfig,
    supportSettings,
    sessionResult,
    detectedVisitor,
  ] = await Promise.all([
    getRequestLocale(),
    getSyncSettings().catch(() => ({
      intervalMinutes: 15,
      lastSyncAt: new Date().toISOString(),
    })),
    getPlatformPricingConfig().catch(() => DEFAULT_PLATFORM_PRICING),
    getSupportSettings().catch(() => cloneDefaultSupportSettings()),
    getCurrentSession()
      .then(async (session) => {
        if (!session) return { session: null, sessionUser: null };
        const sessionUser = await getUserById(session.userId).catch(() => null);
        return { session, sessionUser };
      })
      .catch(() => ({ session: null, sessionUser: null })),
    detectVisitorCountryFromServer().catch(() => ({
      slug: "gabon",
      source: "default" as const,
    })),
  ]);

  const { session, sessionUser } = sessionResult;
  const effectiveRole = sessionUser?.role ?? null;
  const effectiveName = sessionUser?.fullName ?? session?.fullName ?? null;
  const lastSyncLabel = formatRelativeMinutes(syncSettings.lastSyncAt, locale);
  const visitorOption = getVisitorCountryOption(detectedVisitor.slug);

  return (
    <html lang={locale} className={`${inter.variable} ${jakarta.variable}`}>
      <body className="min-h-screen overflow-x-hidden bg-[#FAF9F6] text-slate-900 antialiased">
        <LocaleProvider locale={locale}>
          <AnalyticsTracker />
          <NavigationFeedback />
          <VisitorCountryProvider
            initialCountrySlug={detectedVisitor.slug}
            initialSource={detectedVisitor.source}
          >
            <CurrencyProvider
              initialRates={pricingConfig.exchangeRates}
              defaultCurrency={visitorOption.defaultCurrency}
            >
              <SiteHeader
                syncIntervalMinutes={syncSettings.intervalMinutes}
                lastSyncLabel={lastSyncLabel}
                userRole={effectiveRole}
                userName={effectiveName}
              />
              <main className="mx-auto min-h-[70vh] w-full min-w-0 max-w-7xl px-3.5 py-6 sm:px-6 sm:py-8">
                {children}
              </main>
              <SiteFooter
                syncIntervalMinutes={syncSettings.intervalMinutes}
                lastSyncLabel={lastSyncLabel}
                userRole={effectiveRole}
              />
              <WhatsAppSupportWidget config={supportSettings} />
              <MobileBottomNav />
            </CurrencyProvider>
          </VisitorCountryProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
