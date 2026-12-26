"use client";

import { useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLocale } from "./locale-provider";
import { dispatchNavigationStart } from "./navigation-feedback";
import { localizedHref } from "@/lib/i18n/routes";
import { isAdminRole, type UserRole } from "@/lib/roles";

interface SiteFooterProps {
  syncIntervalMinutes: number;
  lastSyncLabel: string;
  userRole?: UserRole | null;
}

const DISCRETE_CLICK_THRESHOLD = 5;
const DISCRETE_CLICK_WINDOW_MS = 5000;

export function SiteFooter({
  syncIntervalMinutes,
  lastSyncLabel,
  userRole = null,
}: SiteFooterProps) {
  const router = useRouter();
  const pathname = usePathname() || "/";
  const { locale } = useLocale();
  const isEn = locale === "en";
  const clickTimestampsRef = useRef<number[]>([]);
  const unlockingRef = useRef(false);

  const normalizedPath = pathname.toLowerCase();
  const isAdminRoute =
    normalizedPath === "/admin" ||
    normalizedPath.startsWith("/admin/") ||
    normalizedPath === "/en/admin" ||
    normalizedPath.startsWith("/en/admin/");

  if (isAdminRoute) {
    return null;
  }

  const handleDiscreteDotClick = async () => {
    if (unlockingRef.current) return;
    const now = Date.now();
    const recent = clickTimestampsRef.current.filter(
      (ts) => now - ts <= DISCRETE_CLICK_WINDOW_MS
    );
    recent.push(now);
    clickTimestampsRef.current = recent;

    if (recent.length < DISCRETE_CLICK_THRESHOLD) {
      return;
    }

    clickTimestampsRef.current = [];
    unlockingRef.current = true;
    const adminPath = localizedHref("admin", locale);

    try {
      if (isAdminRole(userRole)) {
        dispatchNavigationStart();
        router.push(adminPath);
        router.refresh();
        return;
      }

      await fetch("/api/v1/admin/gate", { method: "POST" });
      dispatchNavigationStart();
      router.push(adminPath);
      router.refresh();
    } finally {
      unlockingRef.current = false;
    }
  };

  const scamGuideHref = localizedHref("blogDetail", locale, {
    slug: isEn
      ? "how-to-check-foreign-job-offer-legit-2026"
      : "verifier-contrat-travail-canada-eviter-arnaques-2026",
  });

  return (
    <footer className="no-print mt-20 border-t border-slate-200 bg-[#0F2A4A] pb-24 pt-14 text-slate-200 lg:pb-12">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <h2 className="font-display text-xl font-extrabold text-white">Nichot</h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            {isEn
              ? "Clear platform to find local or sponsored international jobs, follow verified government immigration checklists, and generate country-standard ATS resumes."
              : "Plateforme claire pour trouver un emploi local ou international, comprendre les programmes d'immigration officiels et créer un CV adapté à chaque pays."}
          </p>
          <p className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#1E3A5F] px-3 py-1.5 text-xs font-medium text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
            {isEn
              ? `Auto sync: every ${syncIntervalMinutes} min (${lastSyncLabel})`
              : `Synchro auto : toutes les ${syncIntervalMinutes} min (${lastSyncLabel})`}
          </p>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">
            {isEn ? "Top Destinations" : "Destinations populaires"}
          </h3>
          <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 text-sm text-slate-300">
            {[
              { slug: "canada", flag: "🇨🇦", fr: "Canada", en: "Canada" },
              { slug: "france", flag: "🇫🇷", fr: "France", en: "France" },
              { slug: "allemagne", flag: "🇩🇪", fr: "Allemagne", en: "Germany" },
              { slug: "royaume-uni", flag: "🇬🇧", fr: "Royaume-Uni", en: "United Kingdom" },
              { slug: "usa", flag: "🇺🇸", fr: "États-Unis", en: "United States" },
              { slug: "suisse", flag: "🇨🇭", fr: "Suisse", en: "Switzerland" },
              { slug: "belgique", flag: "🇧🇪", fr: "Belgique", en: "Belgium" },
              { slug: "luxembourg", flag: "🇱🇺", fr: "Luxembourg", en: "Luxembourg" },
              { slug: "espagne", flag: "🇪🇸", fr: "Espagne", en: "Spain" },
              { slug: "pays-bas", flag: "🇳🇱", fr: "Pays-Bas", en: "Netherlands" },
              { slug: "irlande", flag: "🇮🇪", fr: "Irlande", en: "Ireland" },
              { slug: "portugal", flag: "🇵🇹", fr: "Portugal", en: "Portugal" },
              { slug: "lituanie", flag: "🇱🇹", fr: "Lituanie", en: "Lithuania" },
              { slug: "australie", flag: "🇦🇺", fr: "Australie", en: "Australia" },
              { slug: "nouvelle-zelande", flag: "🇳🇿", fr: "Nouvelle-Zélande", en: "New Zealand" },
              { slug: "emirats", flag: "🇦🇪", fr: "Émirats / Dubaï", en: "UAE / Dubai" },
              { slug: "chine", flag: "🇨🇳", fr: "Chine", en: "China" },
              { slug: "russie", flag: "🇷🇺", fr: "Russie", en: "Russia" },
            ].map((dest) => (
              <li key={dest.slug}>
                <Link
                  href={localizedHref("countryDetail", locale, { slug: dest.slug })}
                  className="inline-flex items-center gap-1.5 hover:text-white hover:underline"
                >
                  <span aria-hidden="true">{dest.flag}</span>
                  <span>{isEn ? dest.en : dest.fr}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm">
            <Link
              href={localizedHref("countries", locale)}
              className="font-semibold text-emerald-300 hover:text-emerald-200 hover:underline"
            >
              {isEn ? "View all 22 covered countries ->" : "Voir les 22 pays couverts ->"}
            </Link>
          </p>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">
            {isEn ? "Free Tools & Services" : "Outils gratuits & Services"}
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
            <li>
              <Link href={localizedHref("procedures", locale)} className="hover:text-white hover:underline">
                {isEn ? "Step-by-step Visa Guides" : "Je suis ma procédure"}
              </Link>
            </li>
            <li>
              <Link href={localizedHref("opportunities", locale)} className="hover:text-white hover:underline">
                {isEn ? "Study, Grants, Visitor & Business" : "Études, Bourses, Visiteur & Affaires"}
              </Link>
            </li>
            <li>
              <Link href={localizedHref("simulator", locale)} className="hover:text-white hover:underline">
                {isEn ? "Immigration Cost Calculator" : "Simulateur de coûts"}
              </Link>
            </li>
            <li>
              <Link href={localizedHref("visaFree", locale)} className="hover:text-white hover:underline">
                {isEn ? "Visa-Free Countries List" : "Pays sans visa (par passeport)"}
              </Link>
            </li>
            <li>
              <Link href={localizedHref("multinationals", locale)} className="hover:text-white hover:underline">
                {isEn ? "Multinational Hiring Projects" : "Multinationales qui recrutent"}
              </Link>
            </li>
            <li>
              <Link href={localizedHref("jobs", locale)} className="hover:text-white hover:underline">
                {isEn ? "Sponsored & Local Jobs" : "Offres locales & internationales"}
              </Link>
            </li>
            <li>
              <Link href={localizedHref("cvStudio", locale)} className="hover:text-white hover:underline">
                {isEn ? "Multi-Country ATS Resume Studio" : "Générateur de CV multi-pays"}
              </Link>
            </li>
            <li>
              <Link href={localizedHref("pricing", locale)} className="hover:text-white hover:underline">
                {isEn ? "Packs & Resume Pro Credits" : "Packs procédures & Pass CV Pro"}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">
            {isEn ? "Resources & Transparency" : "Ressources & Transparence"}
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
            <li>
              <Link href={localizedHref("blog", locale)} className="hover:text-white hover:underline">
                {isEn ? "2026 Guides & Articles" : "Guides pratiques & Articles"}
              </Link>
            </li>
            <li>
              <Link href={scamGuideHref} className="hover:text-white hover:underline">
                {isEn ? "Verify a Foreign Job Offer" : "Vérifier une offre d'emploi"}
              </Link>
            </li>
            <li>
              <Link href={localizedHref("about", locale)} className="hover:text-white hover:underline">
                {isEn ? "About Nichot" : "À propos de Nichot"}
              </Link>
            </li>
            <li>
              <Link href={localizedHref("account", locale)} className="hover:text-white hover:underline">
                {isEn ? "My Applicant Account" : "Mon espace candidat"}
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="mx-auto mt-10 flex max-w-7xl flex-col items-start justify-between gap-4 border-t border-slate-700/80 px-4 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:px-6">
        <p suppressHydrationWarning>
          © {new Date().getFullYear()} Nichot.{" "}
          {isEn
            ? "Structured from official government immigration portals: we never sell visas or fake job contracts."
            : "Informations basées sur les portails officiels gouvernementaux : nous ne vendons jamais de visa ni de contrat fictif."}
        </p>
        <div className="flex items-center gap-0.5">
          <span>Nichot</span>
          <button
            type="button"
            data-testid="discrete-admin-dot"
            aria-label="."
            onClick={handleDiscreteDotClick}
            className="inline-flex h-6 w-6 cursor-default select-none items-center justify-center rounded-full text-slate-500 transition hover:text-slate-300 focus:outline-none"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
          </button>
          <span>
            {isEn
              ? "Global careers & official procedures"
              : "Mobilité professionnelle & procédures officielles"}
          </span>
        </div>
      </div>
    </footer>
  );
}
