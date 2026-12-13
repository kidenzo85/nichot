import type { Metadata } from "next";
import { getCountryBySlug } from "@/db/repository";
import { localizeCountry } from "@/lib/i18n/data-en";
import { buildLanguageAlternates } from "@/lib/i18n/routes";
import { resolveRequestSiteUrl } from "@/lib/i18n/server";
import { CountryDetailView } from "@/components/views/country-detail-view";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const rawCountry = await getCountryBySlug(slug);
  if (!rawCountry) return { title: "Country not found" };

  const country = localizeCountry(rawCountry, "en");
  return {
    title: country.seoTitle,
    description: country.seoDescription,
    alternates: buildLanguageAlternates(
      `/pays/${slug}`,
      `/en/countries/${slug}`,
      "en",
      await resolveRequestSiteUrl()
    ),
    openGraph: {
      type: "website",
      locale: "en_US",
      alternateLocale: ["fr_FR"],
      title: country.seoTitle,
      description: country.seoDescription,
    },
  };
}

export default async function EnglishCountryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <CountryDetailView locale="en" slug={slug} />;
}
