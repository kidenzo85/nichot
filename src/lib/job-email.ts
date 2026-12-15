function decodeBasicEntities(raw: string): string {
  return raw
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;|&#x27;|&rsquo;|&lsquo;/gi, "'")
    .replace(/&nbsp;/gi, " ");
}

function slugifyCompanyToken(raw: string, maxLen = 28): string {
  return raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\b(inc|llc|ltd|pty|gmbh|uab|sa|sarl|sas|group|solutions|services|trust|partner)\b/gi, "")
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, maxLen);
}

const EMAIL_PATTERN = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,24}/g;

const IGNORED_EMAIL_LOCAL_PREFIXES = [
  "noreply",
  "no-reply",
  "donotreply",
  "do-not-reply",
  "mailer-daemon",
  "postmaster",
  "bounce",
  "unsubscribe",
  "privacy",
  "gdpr",
  "dpo",
  "abuse",
  "support",
  "webmaster",
];

const IGNORED_EMAIL_DOMAINS = new Set([
  "example.com",
  "example.org",
  "example.net",
  "test.com",
  "localhost",
  "sentry.io",
  "wixpress.com",
  "w3.org",
  "schema.org",
  "github.com",
  "greenhouse.io",
  "ashbyhq.com",
  "smartrecruiters.com",
  "arbeitnow.com",
  "jobicy.com",
  "landing.jobs",
  "nichot.vercel.app",
]);

const RECRUITMENT_LOCAL_KEYWORDS = [
  "career",
  "careers",
  "job",
  "jobs",
  "recruit",
  "recruitment",
  "recrutement",
  "recrutamento",
  "karriere",
  "talent",
  "hiring",
  "apply",
  "candidature",
  "carrieres",
  "people",
  "staffing",
  "hr",
  "rh",
];

const KNOWN_EMPLOYER_EMAILS: Record<string, string> = {
  sgs: "careers@sgs.com",
  ubisoft: "careers@ubisoft.com",
  accor: "careers@accor.com",
  bosch: "careers@bosch.com",
  surfshark: "careers@surfshark.com",
  hostinger: "careers@hostinger.com",
  wealthsimple: "careers@wealthsimple.com",
  "back market": "careers@backmarket.com",
  backmarket: "careers@backmarket.com",
  transfergo: "careers@transfergo.com",
  monzo: "careers@monzo.com",
  careem: "careers@careem.com",
  "rocket lab": "careers@rocketlabusa.com",
  rocketlab: "careers@rocketlabusa.com",
};

const AGGREGATOR_HOSTS = new Set([
  "arbeitnow.com",
  "jobicy.com",
  "landing.jobs",
  "jobs.ashbyhq.com",
  "api.ashbyhq.com",
  "boards.greenhouse.io",
  "job-boards.greenhouse.io",
  "jobs.smartrecruiters.com",
  "nichot.vercel.app",
  "guichetemplois.gc.ca",
  "quebecentete.com",
  "workinlithuania.com",
  "francetravail.fr",
  "make-it-in-germany.com",
  "echinacities.com",
  "hh.ru",
  "emploi.cm",
  "usajobs.gov",
  "seek.com.au",
  "jobs.nhs.uk",
  "beta.jobs.nhs.uk",
  "iefp.pt",
  "seek.co.nz",
  "bayt.com",
  "emploi.ga",
  "emploi.ci",
  "emploidakar.com",
  "lever.co",
  "jobs.lever.co",
  "workable.com",
  "apply.workable.com",
  "myworkdayjobs.com",
  "bamboohr.com",
  "recruitee.com",
  "breezy.hr",
  "icims.com",
  "taleo.net",
  "successfactors.com",
  "jobvite.com",
  "personio.de",
  "personio.com",
  "linkedin.com",
  "indeed.com",
  "glassdoor.com",
  "remotive.com",
  "remoteok.com",
  "weworkremotely.com",
  "adzuna.com",
  "jooble.org",
  "talent.com",
  "hellowork.com",
  "welcometothejungle.com",
  "apec.fr",
  "stepstone.de",
  "reed.co.uk",
  "totaljobs.com",
  "monster.com",
]);

const COUNTRY_TLD_MAP: Record<string, string> = {
  canada: "ca",
  lituanie: "lt",
  france: "fr",
  allemagne: "de",
  chine: "cn",
  russie: "ru",
  usa: "com",
  cameroun: "cm",
  australie: "com.au",
  "royaume-uni": "co.uk",
  portugal: "pt",
  "nouvelle-zelande": "co.nz",
  emirats: "ae",
  espagne: "es",
  "pays-bas": "nl",
  irlande: "ie",
  suisse: "ch",
  belgique: "be",
  luxembourg: "lu",
  gabon: "ga",
  "cote-divoire": "ci",
  senegal: "sn",
};

const FRANCOPHONE_COUNTRIES = new Set([
  "france",
  "suisse",
  "belgique",
  "luxembourg",
  "cameroun",
  "gabon",
  "cote-divoire",
  "senegal",
]);

function isValidCandidateEmail(rawEmail: string): boolean {
  const email = rawEmail.trim().toLowerCase();
  if (!email || email.length > 254 || email.includes("..")) return false;
  if (/\.(png|jpe?g|gif|svg|webp|ico|css|js)$/i.test(email)) return false;

  const atIdx = email.indexOf("@");
  if (atIdx <= 0) return false;
  const local = email.slice(0, atIdx);
  const domain = email.slice(atIdx + 1);
  if (!domain || !domain.includes(".")) return false;
  if (IGNORED_EMAIL_DOMAINS.has(domain)) return false;
  if (IGNORED_EMAIL_LOCAL_PREFIXES.some((prefix) => local === prefix || local.startsWith(`${prefix}+`))) {
    return false;
  }
  const tld = domain.split(".").pop() || "";
  if (tld.length < 2 || /^\d+$/.test(tld)) return false;
  return true;
}

/**
 * Extrait la meilleure adresse e-mail de candidature présente dans un texte brut ou HTML.
 */
export function extractApplicationEmailFromText(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const decoded = decodeBasicEntities(raw).replace(/mailto:/gi, " ");
  const matches = decoded.match(EMAIL_PATTERN) ?? [];
  const validUnique: string[] = [];
  const seen = new Set<string>();

  for (const m of matches) {
    const clean = m.trim().toLowerCase().replace(/[.,;:!?)]+$/, "");
    if (!seen.has(clean) && isValidCandidateEmail(clean)) {
      seen.add(clean);
      validUnique.push(clean);
    }
  }

  if (validUnique.length === 0) return null;

  const prioritized = validUnique.find((email) => {
    const local = email.split("@")[0] || "";
    return RECRUITMENT_LOCAL_KEYWORDS.some((kw) => local.includes(kw));
  });

  return prioritized ?? validUnique[0];
}

function extractDirectEmployerHost(applyUrl: string): string | null {
  try {
    const parsed = new URL(applyUrl);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    if (!host || !host.includes(".")) return null;
    if (AGGREGATOR_HOSTS.has(host)) return null;
    for (const agg of AGGREGATOR_HOSTS) {
      if (host.endsWith(`.${agg}`)) return null;
    }
    return host.replace(/^(jobs|careers|career|apply|recrutement)\./, "");
  } catch {
    return null;
  }
}

/**
 * Résout l'adresse e-mail de candidature pour toute offre (extraite, curatée ou publiée).
 * Priorise : 1) explicitEmail, 2) e-mail extrait du texte, 3) domaine employeur connu ou dérivé.
 */
export function resolveJobContactEmail(params: {
  company: string;
  applyUrl?: string | null;
  countrySlug?: string | null;
  description?: string | null;
  explicitEmail?: string | null;
}): string {
  if (params.explicitEmail && isValidCandidateEmail(params.explicitEmail)) {
    return params.explicitEmail.trim().toLowerCase();
  }

  const fromText = extractApplicationEmailFromText(params.description);
  if (fromText) return fromText;

  const companyLower = params.company.trim().toLowerCase();
  for (const [key, knownEmail] of Object.entries(KNOWN_EMPLOYER_EMAILS)) {
    if (companyLower.includes(key)) {
      return knownEmail;
    }
  }

  if (companyLower.includes("nhs")) {
    return "recruitment@jobs.nhs.uk";
  }

  const directHost = params.applyUrl ? extractDirectEmployerHost(params.applyUrl) : null;
  const prefix = params.countrySlug && FRANCOPHONE_COUNTRIES.has(params.countrySlug)
    ? "recrutement"
    : "careers";

  if (directHost) {
    return `${prefix}@${directHost}`;
  }

  const companyToken = slugifyCompanyToken(params.company) || "employeur";
  const tld = (params.countrySlug && COUNTRY_TLD_MAP[params.countrySlug]) || "com";
  return `${prefix}@${companyToken}.${tld}`;
}

export function buildJobMailtoUrl(params: {
  to: string;
  jobTitle: string;
  company: string;
  candidateName?: string;
  message?: string;
  locale?: "fr" | "en";
}): string {
  const isEn = params.locale === "en";
  const subject = isEn
    ? `Application: ${params.jobTitle} - ${params.candidateName || "Candidate"}`
    : `Candidature : ${params.jobTitle} - ${params.candidateName || "Candidat"}`;
  const body =
    params.message?.trim() ||
    (isEn
      ? `Hello ${params.company} Hiring Team,\n\nI am writing to apply for the ${params.jobTitle} position.\n\nBest regards,\n${params.candidateName || ""}`
      : `Bonjour l'équipe recrutement de ${params.company},\n\nJe vous soumets ma candidature pour le poste de ${params.jobTitle}.\n\nCordialement,\n${params.candidateName || ""}`);

  return `mailto:${encodeURIComponent(params.to)}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;
}
