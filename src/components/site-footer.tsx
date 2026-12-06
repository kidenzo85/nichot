import Link from "next/link";

interface SiteFooterProps {
  syncIntervalMinutes: number;
  lastSyncLabel: string;
}

export function SiteFooter({ syncIntervalMinutes, lastSyncLabel }: SiteFooterProps) {
  return (
    <footer className="no-print mt-20 border-t border-slate-200 bg-[#0F2A4A] pb-24 pt-14 text-slate-200 lg:pb-12">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <h2 className="font-display text-xl font-extrabold text-white">Nichot</h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            Plateforme claire pour trouver un emploi local ou international, comprendre les
            programmes d&apos;immigration officiels et créer un CV adapté à chaque pays.
          </p>
          <p className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#1E3A5F] px-3 py-1.5 text-xs font-medium text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
            Synchro auto : toutes les {syncIntervalMinutes} min ({lastSyncLabel})
          </p>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">
            Destinations populaires
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
            <li>
              <Link href="/pays/canada" className="hover:text-white hover:underline">
                🇨🇦 Travailler au Canada
              </Link>
            </li>
            <li>
              <Link href="/pays/lituanie" className="hover:text-white hover:underline">
                🇱🇹 Emploi &amp; Visa Lituanie
              </Link>
            </li>
            <li>
              <Link href="/pays/france" className="hover:text-white hover:underline">
                🇫🇷 Passeport Talent France
              </Link>
            </li>
            <li>
              <Link href="/pays/chine" className="hover:text-white hover:underline">
                🇨🇳 Travailler en Chine (Visa Z)
              </Link>
            </li>
            <li>
              <Link href="/pays/russie" className="hover:text-white hover:underline">
                🇷🇺 Permis HQS Russie
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">
            Outils gratuits &amp; Services
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
            <li>
              <Link href="/procedures" className="hover:text-white hover:underline">
                🧭 Je suis ma procédure
              </Link>
            </li>
            <li>
              <Link href="/simulateur" className="hover:text-white hover:underline">
                🧮 Simulateur de coûts
              </Link>
            </li>
            <li>
              <Link href="/sans-visa" className="hover:text-white hover:underline">
                ✈️ Pays sans visa (par passeport)
              </Link>
            </li>
            <li>
              <Link href="/implantations" className="hover:text-white hover:underline">
                🏢 Multinationales qui recrutent
              </Link>
            </li>
            <li>
              <Link href="/emplois" className="hover:text-white hover:underline">
                💼 Offres locales &amp; internationales
              </Link>
            </li>
            <li>
              <Link href="/cv-studio" className="hover:text-white hover:underline">
                📄 Générateur de CV multi-pays
              </Link>
            </li>
            <li>
              <Link href="/tarifs" className="hover:text-white hover:underline">
                ⭐ Packs procédures &amp; Pass CV Pro
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">
            Ressources &amp; Transparence
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
            <li>
              <Link href="/blog" className="hover:text-white hover:underline">
                📰 Guides pratiques &amp; Blog SEO
              </Link>
            </li>
            <li>
              <Link
                href="/blog/eviter-arnaques-offres-emploi-etranger-verifier-contrat"
                className="hover:text-white hover:underline"
              >
                🛡️ Vérifier une offre d&apos;emploi
              </Link>
            </li>
            <li>
              <Link href="/a-propos" className="hover:text-white hover:underline">
                ℹ️ À propos de Nichot
              </Link>
            </li>
            <li>
              <Link href="/mon-espace" className="hover:text-white hover:underline">
                👤 Mon espace candidat
              </Link>
            </li>
            <li>
              <Link href="/admin" className="hover:text-white hover:underline">
                ⚙️ Administration &amp; Synchro
              </Link>
            </li>
            <li>
              <Link href="/llms.txt" className="hover:text-white hover:underline">
                🤖 Index IA (/llms.txt)
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="mx-auto mt-10 flex max-w-7xl flex-col items-start justify-between gap-4 border-t border-slate-700/80 px-4 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:px-6">
        <p>
          © {new Date().getFullYear()} Nichot. Informations basées sur les portails officiels
          gouvernementaux — nous ne vendons jamais de visa ni de contrat fictif.
        </p>
        <p>Propulsé par Next.js · Vercel · Neon PostgreSQL</p>
      </div>
    </footer>
  );
}
