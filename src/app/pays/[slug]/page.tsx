import type { Metadata } from "next";
import { getCountryBySlug } from "@/db/repository";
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
  const country = await getCountryBySlug(slug);
  if (!country) return { title: "Pays introuvable" };

  return {
    title: country.seoTitle,
    description: country.seoDescription,
    alternates: buildLanguageAlternates(
      `/pays/${slug}`,
      `/en/countries/${slug}`,
      "fr",
      await resolveRequestSiteUrl()
    ),
    openGraph: {
      type: "website",
      locale: "fr_FR",
      alternateLocale: ["en_US"],
      title: country.seoTitle,
      description: country.seoDescription,
    },
  };
}

export default async function CountryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <CountryDetailView locale="fr" slug={slug} />;
}
