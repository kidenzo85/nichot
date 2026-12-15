import type { JobRecord } from "@/types/domain";
import {
  extractApplicationEmailFromText,
  resolveJobContactEmail,
} from "@/lib/job-email";
import {
  inferEligibleProgramSlugs,
  isJobExpired,
  resolveJobExpiresAt,
} from "@/lib/job-program-matcher";

export interface MultiFeedFetchResult {
  jobs: JobRecord[];
  sourceBreakdown: Record<string, number>;
  countryBreakdown: Record<string, number>;
  errors: string[];
}

function finalizeJobRecord(
  job: Omit<JobRecord, "expiresAt" | "programSlugs"> & {
    expiresAt?: string | null;
    programSlugs?: string[];
  },
  defaultValidityDays = 21
): JobRecord | null {
  const expiresAt = resolveJobExpiresAt(
    job.publishedAt,
    job.expiresAt,
    defaultValidityDays
  );
  if (isJobExpired(expiresAt)) {
    return null;
  }
  const programSlugs =
    job.programSlugs && job.programSlugs.length > 0
      ? job.programSlugs
      : inferEligibleProgramSlugs(job);
  return {
    ...job,
    expiresAt,
    programSlugs,
  };
}

const REQUEST_TIMEOUT_MS = 7000;
const FEED_USER_AGENT = "NichotJobSync/1.0 (+https://nichot.vercel.app)";

const ISO_TO_COUNTRY_SLUG: Record<string, string> = {
  ca: "canada",
  fr: "france",
  lt: "lituanie",
  gb: "royaume-uni",
  uk: "royaume-uni",
  de: "allemagne",
  pt: "portugal",
  au: "australie",
  nz: "nouvelle-zelande",
  es: "espagne",
  nl: "pays-bas",
  ie: "irlande",
  ch: "suisse",
  be: "belgique",
  lu: "luxembourg",
  ae: "emirats",
  us: "usa",
  cn: "chine",
  ru: "russie",
  cm: "cameroun",
  ga: "gabon",
  ci: "cote-divoire",
  sn: "senegal",
};

const LOCATION_PATTERNS: Array<{ slug: string; pattern: RegExp }> = [
  {
    slug: "canada",
    pattern:
      /\b(canada|toronto|montreal|montréal|quebec|québec|vancouver|ottawa|calgary|edmonton|winnipeg|halifax|moncton|trois[- ]rivi[eè]res|waterloo|mississauga|ontario|british columbia|alberta|manitoba|nova scotia|new brunswick)\b/i,
  },
  {
    slug: "lituanie",
    pattern: /\b(lithuania|lituanie|lietuva|vilnius|kaunas|klaip[eė]da|[sš]iauliai)\b/i,
  },
  {
    slug: "france",
    pattern:
      /\b(france|paris|lyon|marseille|toulouse|bordeaux|lille|nantes|annecy|montpellier|nice|strasbourg|rennes|grenoble|clichy|orsay|saint-denis|[iî]le-de-france|occitanie|nouvelle-aquitaine)\b/i,
  },
  {
    slug: "royaume-uni",
    pattern:
      /\b(united kingdom|royaume-uni|uk|england|scotland|wales|northern ireland|london|londres|manchester|birmingham|leeds|edinburgh|glasgow|bristol|cardiff|liverpool|cambridge|oxford|redhill|belfast)\b/i,
  },
  {
    slug: "portugal",
    pattern:
      /\b(portugal|lisbon|lisboa|lisbonne|porto|braga|coimbra|aveiro|faro|santar[eé]m)\b/i,
  },
  {
    slug: "allemagne",
    pattern:
      /\b(germany|allemagne|deutschland|berlin|munich|m[uü]nchen|hamburg|frankfurt|cologne|k[oö]ln|stuttgart|d[uü]sseldorf|leipzig|dresden|hannover|nuremberg|n[uü]rnberg|essen|bremen|dortmund|karlsruhe|g[oö]ttingen|leverkusen|mannheim|m[uü]nster|oldenburg|reutlingen|g[uü]tersloh|osnabr[uü]ck|halle)\b/i,
  },
  {
    slug: "espagne",
    pattern:
      /\b(spain|espagne|espa[nñ]a|madrid|barcelona|barcelone|valencia|valence|sevilla|seville|m[aá]laga|bilbao)\b/i,
  },
  {
    slug: "pays-bas",
    pattern:
      /\b(netherlands|the netherlands|pays-bas|nederland|holland|amsterdam|rotterdam|eindhoven|utrecht|the hague|la haye|delft|haarlem|leiden|groningen)\b/i,
  },
  {
    slug: "irlande",
    pattern:
      /\b(ireland|irlande|[eé]ire|dublin|cork|galway|limerick|waterford)\b/i,
  },
  {
    slug: "suisse",
    pattern:
      /\b(switzerland|suisse|schweiz|svizzera|geneva|gen[eè]ve|zurich|z[uü]rich|lausanne|basel|b[aâ]le|bern|berne|zug|neuch[aâ]tel)\b/i,
  },
  {
    slug: "belgique",
    pattern:
      /\b(belgium|belgique|belgi[eë]|brussels|bruxelles|antwerp|anvers|ghent|gand|li[eè]ge|leuven|louvain|namur|charleroi)\b/i,
  },
  {
    slug: "luxembourg",
    pattern:
      /\b(luxembourg|luxembourg-ville|luxembourg city|esch-sur-alzette)\b/i,
  },
  {
    slug: "australie",
    pattern:
      /\b(australia|australie|sydney|melbourne|brisbane|perth|adelaide|canberra|hobart|darwin|gold coast|western australia|new south wales|queensland)\b/i,
  },
  {
    slug: "nouvelle-zelande",
    pattern:
      /\b(new zealand|nouvelle-z[eé]lande|auckland|wellington|christchurch|hamilton|tauranga|dunedin)\b/i,
  },
  {
    slug: "emirats",
    pattern:
      /\b(united arab emirates|uae|[eé]mirats|dubai|duba[iï]|abu dhabi|abou dabi|sharjah)\b/i,
  },
  {
    slug: "usa",
    pattern:
      /\b(united states|usa|[eé]tats-unis|u\.s\.a?\.|new york|san francisco|austin|seattle|boston|chicago|denver|atlanta|los angeles|long beach|washington|miami|dallas|houston|california|texas|massachusetts|virginia|colorado|maryland)\b/i,
  },
  {
    slug: "chine",
    pattern:
      /\b(china|chine|shanghai|shenzhen|beijing|p[eé]kin|guangzhou|suzhou|hangzhou|chengdu|wuhan|nanjing|chongqing)\b/i,
  },
  {
    slug: "russie",
    pattern: /\b(russia|russie|moscow|moscou|saint[- ]petersburg|saint-p[eé]tersbourg)\b/i,
  },
  {
    slug: "cameroun",
    pattern: /\b(cameroon|cameroun|douala|yaound[eé]|kribi|bafoussam|garoua|bamenda|buea|bertoua|ngaound[eé]r[eé]|limbe|maroua)\b/i,
  },
  {
    slug: "gabon",
    pattern: /\b(gabon|libreville|owendo|port-gentil|franceville|moanda|lambar[eé]n[eé])\b/i,
  },
  {
    slug: "cote-divoire",
    pattern: /\b(c[oô]te d'ivoire|cote d'ivoire|ivory coast|abidjan|bouak[eé]|yamoussoukro|san-p[eé]dro|korhogo)\b/i,
  },
  {
    slug: "senegal",
    pattern: /\b(senegal|s[eé]n[eé]gal|dakar|diamniadio|thi[eè]s|saint-louis|mbour|ziguinchor|kaolack)\b/i,
  },
];

const JOBICY_COUNTRY_PRIORITY = [
  "lituanie",
  "portugal",
  "espagne",
  "pays-bas",
  "irlande",
  "suisse",
  "belgique",
  "france",
  "canada",
  "nouvelle-zelande",
  "australie",
  "emirats",
  "royaume-uni",
  "chine",
  "allemagne",
  "usa",
];

const EXCLUDED_TITLE_PATTERN =
  /(?:\b(?:werkstudent(?:in|:in)?|ausbildung|duales studium|praktikum|pflichtpraktikum|ehrenamt|minijob|sch[uü]ler|ferienjob|alternance|apprenti|apprenticeship|apprentice|stagiaire|internship|intern|co-op|graduate program|uae national|emiratisation|apply for the future|talent pool|spontaneous application)\b|(?:^|\(|\[|\s-\s)stage\b)/i;

export function slugify(raw: string, maxLen = 60): string {
  return raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, maxLen)
    .replace(/-$/, "");
}

function decodeHtmlEntities(raw: string): string {
  return raw
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;|&#x27;|&rsquo;|&lsquo;/gi, "'")
    .replace(/&nbsp;/gi, " ")
    .replace(/&ndash;|&#8211;/gi, "-")
    .replace(/&mdash;|&#8212;/gi, "-")
    .replace(/&hellip;|&#8230;/gi, "...")
    .replace(/&#(\d+);/g, (_, code) => {
      const n = Number(code);
      return Number.isFinite(n) ? String.fromCharCode(n) : " ";
    });
}

export function stripHtmlTags(raw: string, maxLen = 420): string {
  // Décode une première fois pour gérer les flux HTML doublement échappés (ex: Greenhouse)
  const decoded = decodeHtmlEntities(raw);
  const withoutTags = decoded.replace(/<[^>]+>/g, " ");
  return decodeHtmlEntities(withoutTags).replace(/\s+/g, " ").trim().slice(0, maxLen);
}

export function isExcludedEarlyCareerOrRestrictedTitle(title: string): boolean {
  return EXCLUDED_TITLE_PATTERN.test(title);
}

export function mapIsoCodeToCountrySlug(iso?: string | null): string | null {
  if (!iso) return null;
  return ISO_TO_COUNTRY_SLUG[iso.trim().toLowerCase()] ?? null;
}

export function mapLocationToCountrySlug(location: string): string | null {
  const clean = location.trim();
  if (!clean) return null;
  for (const entry of LOCATION_PATTERNS) {
    if (entry.pattern.test(clean)) {
      return entry.slug;
    }
  }
  return null;
}

export function detectJobLanguages(
  title: string,
  description: string,
  countrySlug: string
): string[] {
  const sample = `${title} ${description}`.toLowerCase();
  const hasFrench =
    /\b(responsable|ing[eé]nieur|d[eé]veloppeur|d[eé]veloppeuse|conducteur|technicien|comptable|gestionnaire|conseiller|coordinateur|coordonnateur|coordonnatrice|administratif|administrative|r[eé]ceptionniste|charg[eé]e?|chef de|h\/f|f\/h|bilingue|francophone|fran[cç]ais|soci[eé]t[eé]|nous recherchons|votre profil)\b|exp[eé]rience\s+(?:de|en|dans|requise|souhait[eé]e)|ma[iî]trise\s+(?:de|du|des)|[eé]quipe/i.test(
      sample
    ) && !/\b(m\/w\/d|w\/m\/d|mitarbeiter|kenntnisse)\b/i.test(sample);
  const hasGerman =
    /\b(m\/w\/d|w\/m\/d|mitarbeiter|entwickler|berater|f[uü]hrung|aufgaben|kenntnisse|deutsch|vertrieb|kundenbetreuung)\b/i.test(
      sample
    );

  const langs = new Set<string>();
  if (hasFrench) langs.add("Français");
  if (hasGerman) langs.add("Allemand");
  if (
    !hasGerman ||
    /\b(english|anglais|b2|c1|fluent in english)\b/i.test(sample) ||
    countrySlug === "canada" ||
    countrySlug === "royaume-uni" ||
    countrySlug === "usa" ||
    countrySlug === "australie" ||
    countrySlug === "nouvelle-zelande" ||
    countrySlug === "lituanie" ||
    countrySlug === "emirats"
  ) {
    langs.add("Anglais");
  }
  if (langs.size === 0) {
    langs.add(countrySlug === "france" ? "Français" : "Anglais");
  }
  return Array.from(langs);
}

function hasVisaOrRelocationSignal(
  text: string,
  tags: string[] = [],
  explicitFlag = false
): boolean {
  if (explicitFlag) return true;
  const haystack = `${text} ${tags.join(" ")}`.toLowerCase();
  return /\b(visa sponsor|visa sponsorship|sponsorship available|relocation|work permit|blue card|carte bleue|passeport talent|migris|h-1b|skilled worker|health\s*&\s*care|eimt|lmia)\b/i.test(
    haystack
  );
}

function normalizeSector(raw?: string | null, title = ""): string {
  const hay = `${raw ?? ""} ${title}`.toLowerCase();
  if (/\b(nurse|care|health|medical|hospital|pharmac|clinic|sant[eé]|doctor|therap|midwife)\b/.test(hay)) {
    return "Santé & Soins";
  }
  if (/\b(hospitality|hotel|cuisine|culinary|restaurant|reception|r[eé]ception|touris|chef de rang|gouvernant)\b/.test(hay)) {
    return "Hôtellerie & Tourisme";
  }
  if (/\b(finance|fintech|bank|account|audit|tax|comptab|actuary|risk|aml|kyc|payroll)\b/.test(hay)) {
    return "Finance & Digital";
  }
  if (/\b(supply|logistic|transport|freight|warehouse|procurement|sourcing|achats)\b/.test(hay)) {
    return "Logistique & Transport";
  }
  if (/\b(engineer|ing[eé]nieur|manufactur|industrial|mechanic|electric|energy|mining|quality|qualit[eé]|lab|chemical|aerospace|propulsion)\b/.test(hay)) {
    return "Industrie & Ingénierie";
  }
  if (/\b(software|developer|devops|cloud|data|cyber|security|frontend|backend|fullstack|product|ux|design|qa|sre|ai|ml|it)\b/.test(hay)) {
    return "Informatique & Tech";
  }
  if (/\b(sales|marketing|growth|business development|customer success|support|commercial)\b/.test(hay)) {
    return "Commerce & Support";
  }
  return "Mobilité & Services";
}

function normalizeContractType(raw?: string | null): string {
  const lower = (raw ?? "").toLowerCase();
  if (!lower) return "CDI / Temps plein";
  if (lower.includes("full") || lower.includes("permanent") || lower.includes("cdi")) {
    return "CDI / Temps plein";
  }
  if (lower.includes("fixed") || lower.includes("cdd")) return "CDD / Contrat";
  if (lower.includes("contract") || lower.includes("freelance")) return "Contrat / Mission";
  if (lower.includes("part")) return "Temps partiel";
  return raw!;
}

async function fetchJsonWithTimeout<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: {
        Accept: "application/json",
        "User-Agent": FEED_USER_AGENT,
      },
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

async function fetchTextWithTimeout(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: {
        Accept: "application/xml, text/xml, */*",
        "User-Agent": FEED_USER_AGENT,
      },
      cache: "no-store",
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// 1. Arbeitnow (Allemagne & Europe filtré)
// ---------------------------------------------------------------------------
interface ArbeitnowApiJob {
  slug?: string;
  company_name?: string;
  title?: string;
  description?: string;
  remote?: boolean;
  url?: string;
  tags?: string[];
  job_types?: string[];
  location?: string;
  created_at?: number;
}

export async function fetchArbeitnowJobs(limit = 30): Promise<JobRecord[]> {
  const payload = await fetchJsonWithTimeout<{ data?: ArbeitnowApiJob[] }>(
    "https://www.arbeitnow.com/api/job-board-api"
  );
  const items = payload?.data ?? [];
  const nowIso = new Date().toISOString();
  const perCountryCount = new Map<string, number>();
  const results: JobRecord[] = [];

  for (let idx = 0; idx < items.length && results.length < limit; idx += 1) {
    const item = items[idx];
    const title = (item.title ?? "").trim();
    if (!title || isExcludedEarlyCareerOrRestrictedTitle(title)) continue;

    const location = (item.location ?? "").trim();
    const countrySlug = mapLocationToCountrySlug(location);
    if (!countrySlug) continue;

    const countryCount = perCountryCount.get(countrySlug) ?? 0;
    if (countryCount >= 6) continue;

    const slugBase = slugify(item.slug || `${title}-${idx}`, 68) || `arbeitnow-${idx}`;
    const tags = (item.tags ?? []).slice(0, 5);
    const rawDescription = item.description || "";
    const descriptionText = stripHtmlTags(rawDescription);
    const languages = detectJobLanguages(title, descriptionText, countrySlug);
    const companyName = item.company_name || "Entreprise Partenaire Europe";
    const applyUrl = item.url || "https://www.arbeitnow.com/";
    const contactEmail = resolveJobContactEmail({
      company: companyName,
      applyUrl,
      countrySlug,
      description: rawDescription,
    });

    const job = finalizeJobRecord(
      {
        id: `ext-an-${slugBase}`,
        slug: `ext-${slugBase}`,
        externalId: `arbeitnow:${item.slug || idx}`,
        title,
        company: companyName,
        countrySlug,
        city: location,
        jobScope: "international",
        visaSponsorship: hasVisaOrRelocationSignal(`${title} ${descriptionText}`, tags),
        remoteAllowed: Boolean(item.remote),
        sector: normalizeSector(tags[0], title),
        contractType: normalizeContractType(item.job_types?.[0]),
        salaryLabel: "Selon profil et barème local",
        experienceLevel: "2+ ans",
        languages,
        description:
          descriptionText ||
          "Opportunité internationale synchronisée automatiquement via flux partenaire.",
        requirements: tags.length > 0 ? tags : ["Expérience confirmée", "Langue professionnelle"],
        keywords: tags.length > 0 ? tags : ["International", "Europe"],
        applyUrl,
        contactEmail,
        sourceName: "Arbeitnow Live Feed",
        isFeatured: false,
        isActive: true,
        publishedAt: item.created_at
          ? new Date(item.created_at * 1000).toISOString()
          : nowIso,
        syncedAt: nowIso,
      },
      21
    );

    if (job) {
      perCountryCount.set(countrySlug, countryCount + 1);
      results.push(job);
    }
  }

  return results;
}

// ---------------------------------------------------------------------------
// 2. Jobicy (15 pays occidentaux : CA, FR, UK, AU, NZ, PT, LT, US, DE, ES, NL, IE, CH, BE)
// ---------------------------------------------------------------------------
interface JobicyApiJob {
  id: number | string;
  url?: string;
  jobTitle?: string;
  companyName?: string;
  jobIndustry?: string[];
  jobType?: string[];
  jobGeo?: string;
  jobLevel?: string;
  jobExcerpt?: string;
  jobDescription?: string;
  pubDate?: string;
  salaryMin?: number | null;
  salaryMax?: number | null;
  salaryCurrency?: string | null;
  salaryPeriod?: string | null;
}

function resolveJobicyCountrySlug(
  jobGeo: string | undefined,
  preferredSlugs: string[]
): string | null {
  if (!jobGeo) return null;
  const tokens = jobGeo
    .split(",")
    .map((t) => t.trim())
    .filter((t) => t && !/^(anywhere|emea|europe|apac|latam)$/i.test(t));

  const matched = new Set<string>();
  for (const token of tokens) {
    const slug = mapLocationToCountrySlug(token);
    if (slug) matched.add(slug);
  }
  if (matched.size === 0) return null;

  for (const pref of preferredSlugs) {
    if (matched.has(pref)) return pref;
  }
  for (const prio of JOBICY_COUNTRY_PRIORITY) {
    if (matched.has(prio)) return prio;
  }
  return Array.from(matched)[0] ?? null;
}

function formatJobicySalary(item: JobicyApiJob): string {
  const min = typeof item.salaryMin === "number" && item.salaryMin > 0 ? item.salaryMin : null;
  const max = typeof item.salaryMax === "number" && item.salaryMax > 0 ? item.salaryMax : null;
  const currency = item.salaryCurrency?.trim() || "USD";
  const period =
    item.salaryPeriod === "hourly"
      ? "/ heure"
      : item.salaryPeriod === "monthly"
        ? "/ mois"
        : "/ an";

  if (min && max) {
    return `${min.toLocaleString("fr-FR")} - ${max.toLocaleString("fr-FR")} ${currency} ${period}`;
  }
  if (min) return `À partir de ${min.toLocaleString("fr-FR")} ${currency} ${period}`;
  if (max) return `Jusqu'à ${max.toLocaleString("fr-FR")} ${currency} ${period}`;
  return "Selon profil (télétravail international)";
}

export async function fetchJobicyJobs(maxTotal = 52): Promise<JobRecord[]> {
  const queries: Array<{ url: string; preferred: string[] }> = [
    {
      url: "https://jobicy.com/api/jobs?count=20&geo=canada",
      preferred: ["canada"],
    },
    {
      url: "https://jobicy.com/api/jobs?count=20&geo=france,portugal,lithuania,germany",
      preferred: ["lituanie", "portugal", "france", "allemagne"],
    },
    {
      url: "https://jobicy.com/api/jobs?count=20&geo=uk,australia,new-zealand,united-arab-emirates,usa",
      preferred: ["nouvelle-zelande", "australie", "emirats", "royaume-uni", "usa"],
    },
    {
      url: "https://jobicy.com/api/jobs?count=20&geo=spain,netherlands,ireland,switzerland,belgium",
      preferred: ["espagne", "pays-bas", "irlande", "suisse", "belgique"],
    },
  ];

  const responses = await Promise.all(
    queries.map((q) => fetchJsonWithTimeout<{ jobs?: JobicyApiJob[] }>(q.url))
  );

  const nowIso = new Date().toISOString();
  const seenIds = new Set<string>();
  const countByCountry = new Map<string, number>();
  const results: JobRecord[] = [];

  for (let qIdx = 0; qIdx < queries.length; qIdx += 1) {
    const items = responses[qIdx]?.jobs ?? [];
    for (const item of items) {
      if (results.length >= maxTotal) break;
      const rawId = String(item.id ?? "").trim();
      const title = stripHtmlTags(item.jobTitle ?? "", 140);
      if (!rawId || !title || seenIds.has(rawId)) continue;
      if (isExcludedEarlyCareerOrRestrictedTitle(title)) continue;

      const countrySlug = resolveJobicyCountrySlug(item.jobGeo, queries[qIdx].preferred);
      if (!countrySlug) continue;

      const currentCountryCount = countByCountry.get(countrySlug) ?? 0;
      if (currentCountryCount >= 4) continue;

      seenIds.add(rawId);

      const rawJobText = `${item.jobDescription || ""} ${item.jobExcerpt || ""}`;
      const descriptionText = stripHtmlTags(item.jobExcerpt || item.jobDescription || "");
      const industries = (item.jobIndustry ?? []).map((x) => stripHtmlTags(x, 40)).filter(Boolean);
      const keywords = Array.from(new Set([...industries, "Télétravail", "International"])).slice(
        0,
        5
      );
      const companyName = stripHtmlTags(item.companyName || "Entreprise Partenaire", 80);
      const applyUrl = item.url || "https://jobicy.com/";
      const contactEmail = resolveJobContactEmail({
        company: companyName,
        applyUrl,
        countrySlug,
        description: rawJobText,
      });

      const job = finalizeJobRecord(
        {
          id: `ext-jcy-${rawId}`,
          slug: `ext-jcy-${slugify(title, 48)}-${rawId}`,
          externalId: `jobicy:${rawId}`,
          title,
          company: companyName,
          countrySlug,
          city: stripHtmlTags(item.jobGeo || "Remote", 80),
          jobScope: "international",
          visaSponsorship: hasVisaOrRelocationSignal(`${title} ${descriptionText}`),
          remoteAllowed: true,
          sector: normalizeSector(industries[0], title),
          contractType: normalizeContractType(item.jobType?.[0]),
          salaryLabel: formatJobicySalary(item),
          experienceLevel: item.jobLevel && item.jobLevel !== "Any" ? item.jobLevel : "Confirmé",
          languages: detectJobLanguages(title, descriptionText, countrySlug),
          description:
            descriptionText ||
            "Poste à distance ouvert aux candidats qualifiés selon la zone géographique indiquée.",
          requirements: keywords,
          keywords,
          applyUrl,
          contactEmail,
          sourceName: "Jobicy",
          isFeatured: false,
          isActive: true,
          publishedAt: item.pubDate ? new Date(item.pubDate).toISOString() : nowIso,
          syncedAt: nowIso,
        },
        21
      );

      if (job) {
        countByCountry.set(countrySlug, currentCountryCount + 1);
        results.push(job);
      }
    }
  }

  return results;
}

// ---------------------------------------------------------------------------
// 3. NHS Jobs UK (Official UK Government Healthcare XML API -> Royaume-Uni)
// ---------------------------------------------------------------------------
function extractXmlTag(block: string, tag: string): string {
  const match = block.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, "i"));
  return match ? stripHtmlTags(match[1], 420) : "";
}

export async function fetchNhsUkJobs(limit = 15): Promise<JobRecord[]> {
  const xml = await fetchTextWithTimeout(
    "https://www.jobs.nhs.uk/api/v1/search_xml?page=1&sort=publicationDateDesc"
  );
  if (!xml) return [];

  const blocks = xml.match(/<vacancyDetails>[\s\S]*?<\/vacancyDetails>/gi) ?? [];
  const nowIso = new Date().toISOString();
  const results: JobRecord[] = [];

  for (const block of blocks) {
    if (results.length >= limit) break;
    const id = extractXmlTag(block, "id");
    const title = extractXmlTag(block, "title");
    if (!id || !title || isExcludedEarlyCareerOrRestrictedTitle(title)) continue;

    const employer = extractXmlTag(block, "employer") || "NHS Trust Partner";
    const description = extractXmlTag(block, "description");
    const type = extractXmlTag(block, "type") || "Permanent";
    const salaryRaw = extractXmlTag(block, "salary");
    const postDate = extractXmlTag(block, "postDate");
    const closeDateRaw = extractXmlTag(block, "closeDate");
    let explicitExpiresAt: string | null = null;
    if (closeDateRaw) {
      const normalizedClose = /^\d{4}-\d{2}-\d{2}$/.test(closeDateRaw)
        ? `${closeDateRaw}T23:59:59.000Z`
        : closeDateRaw;
      const parsedClose = Date.parse(normalizedClose);
      if (Number.isFinite(parsedClose)) {
        explicitExpiresAt = new Date(parsedClose).toISOString();
      }
    }

    const url = extractXmlTag(block, "url") || "https://www.jobs.nhs.uk/";
    const location = extractXmlTag(block, "location") || "Royaume-Uni";
    const explicitNhsEmail =
      extractApplicationEmailFromText(extractXmlTag(block, "contactEmail")) ||
      extractApplicationEmailFromText(extractXmlTag(block, "applicationEmail")) ||
      extractApplicationEmailFromText(extractXmlTag(block, "email")) ||
      extractApplicationEmailFromText(extractXmlTag(block, "contactDetails")) ||
      extractApplicationEmailFromText(block);
    const contactEmail = resolveJobContactEmail({
      company: employer,
      applyUrl: url,
      countrySlug: "royaume-uni",
      description,
      explicitEmail: explicitNhsEmail,
    });

    const isHealthcareSkilled =
      /\b(nurse|practitioner|doctor|clinician|pharmacist|therapist|midwife|radiographer|paramedic|biomedical|scientist|surgeon|psychologist|medical|physiotherapist|clinical)\b/i.test(
        title
      );

    const job = finalizeJobRecord(
      {
        id: `ext-nhs-${id}`,
        slug: `ext-nhs-${slugify(title, 48)}-${id}`,
        externalId: `nhsuk:${id}`,
        title,
        company: employer,
        countrySlug: "royaume-uni",
        city: location,
        jobScope: "international",
        visaSponsorship:
          isHealthcareSkilled || hasVisaOrRelocationSignal(`${title} ${description}`),
        remoteAllowed: false,
        sector: normalizeSector("Santé", title),
        contractType: normalizeContractType(type),
        salaryLabel:
          salaryRaw && salaryRaw.toLowerCase() !== "negotiable"
            ? `${salaryRaw} / an`
            : "Barème officiel NHS (Royaume-Uni)",
        experienceLevel: "Qualification santé / UK",
        languages: ["Anglais"],
        description:
          description ||
          "Poste officiel au sein du service public de santé britannique (NHS) éligible au Health & Care Visa selon qualification.",
        requirements: ["Qualification reconnue", "Anglais IELTS / OET selon ordre professionnel"],
        keywords: ["NHS", "Santé", "Royaume-Uni", isHealthcareSkilled ? "Health & Care Visa" : "UK"],
        applyUrl: url,
        contactEmail,
        sourceName: "NHS Jobs UK",
        isFeatured: false,
        isActive: true,
        publishedAt: postDate ? new Date(postDate).toISOString() : nowIso,
        expiresAt: explicitExpiresAt,
        syncedAt: nowIso,
      },
      21
    );

    if (job) {
      results.push(job);
    }
  }

  return results;
}

// ---------------------------------------------------------------------------
// 4. Landing.jobs (Portugal & Europe Tech)
// ---------------------------------------------------------------------------
interface LandingJobItem {
  id: number | string;
  currency_code?: string;
  expires_at?: string;
  main_requirements?: string;
  role_description?: string;
  relocation_paid?: boolean;
  title?: string;
  published_at?: string;
  type?: string;
  remote?: boolean;
  gross_salary_low?: number | null;
  gross_salary_high?: number | null;
  tags?: string[];
  url?: string;
  locations?: Array<{ city?: string; country_code?: string }>;
}

function extractLandingCompanyName(url?: string): string {
  if (!url) return "Entreprise Tech Europe";
  const match = url.match(/landing\.jobs\/at\/([^/]+)/i);
  if (!match) return "Entreprise Tech Europe";
  return match[1]
    .split("-")
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ""))
    .join(" ")
    .trim();
}

export async function fetchLandingJobs(maxPortugal = 12, maxOther = 8): Promise<JobRecord[]> {
  const items = await fetchJsonWithTimeout<LandingJobItem[]>(
    "https://landing.jobs/api/v1/jobs"
  );
  if (!Array.isArray(items)) return [];

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  const valid = items
    .filter((item) => {
      if (!item.id || !item.title || isExcludedEarlyCareerOrRestrictedTitle(item.title)) {
        return false;
      }
      if (item.expires_at && new Date(item.expires_at).getTime() < nowMs) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (Boolean(b.relocation_paid) !== Boolean(a.relocation_paid)) {
        return Number(Boolean(b.relocation_paid)) - Number(Boolean(a.relocation_paid));
      }
      return (
        new Date(b.published_at || 0).getTime() - new Date(a.published_at || 0).getTime()
      );
    });

  let ptCount = 0;
  let otherCount = 0;
  const results: JobRecord[] = [];

  for (const item of valid) {
    const loc = item.locations?.[0];
    const countrySlug = mapIsoCodeToCountrySlug(loc?.country_code);
    if (!countrySlug) continue;

    if (countrySlug === "portugal") {
      if (ptCount >= maxPortugal) continue;
    } else {
      if (otherCount >= maxOther) continue;
    }

    const title = stripHtmlTags(item.title ?? "", 140);
    const rawDescription = `${item.role_description || ""} ${item.main_requirements || ""}`;
    const description = stripHtmlTags(item.role_description || item.main_requirements || "");
    const tags = (item.tags ?? []).slice(0, 5);
    const companyName = extractLandingCompanyName(item.url);
    const applyUrl = item.url || "https://landing.jobs/";
    const contactEmail = resolveJobContactEmail({
      company: companyName,
      applyUrl,
      countrySlug,
      description: rawDescription,
    });
    const low = item.gross_salary_low;
    const high = item.gross_salary_high;
    const currency = item.currency_code || "EUR";
    const salaryLabel =
      low && high
        ? `${low.toLocaleString("fr-FR")} - ${high.toLocaleString("fr-FR")} ${currency} / an`
        : low
          ? `À partir de ${low.toLocaleString("fr-FR")} ${currency} / an`
          : "Selon profil (barème Europe)";

    const job = finalizeJobRecord(
      {
        id: `ext-lj-${item.id}`,
        slug: `ext-lj-${slugify(title, 48)}-${item.id}`,
        externalId: `landingjobs:${item.id}`,
        title,
        company: companyName,
        countrySlug,
        city: loc?.city || (countrySlug === "portugal" ? "Lisbonne" : "Europe"),
        jobScope: "international",
        visaSponsorship:
          Boolean(item.relocation_paid) || hasVisaOrRelocationSignal(description, tags),
        remoteAllowed: Boolean(item.remote),
        sector: normalizeSector(tags[0], title),
        contractType: normalizeContractType(item.type),
        salaryLabel,
        experienceLevel: "2+ ans",
        languages: detectJobLanguages(title, description, countrySlug),
        description:
          description ||
          "Opportunité tech européenne publiée sur Landing.jobs avec détails salariaux transparents.",
        requirements: tags.length > 0 ? tags : ["Anglais professionnel", "Expérience confirmée"],
        keywords: tags.length > 0 ? tags : ["Tech", "Europe"],
        applyUrl,
        contactEmail,
        sourceName: "Landing.jobs",
        isFeatured: false,
        isActive: true,
        publishedAt: item.published_at ? new Date(item.published_at).toISOString() : nowIso,
        expiresAt: item.expires_at ? new Date(item.expires_at).toISOString() : null,
        syncedAt: nowIso,
      },
      30
    );

    if (job) {
      if (countrySlug === "portugal") ptCount += 1;
      else otherCount += 1;
      results.push(job);
    }
  }

  return results;
}

// ---------------------------------------------------------------------------
// 5. SmartRecruiters Public Multi-Country Employers (CA, FR, AU, CN, PT)
// ---------------------------------------------------------------------------
interface SmartRecruitersPosting {
  id: string;
  name?: string;
  releasedDate?: string;
  location?: {
    city?: string;
    region?: string;
    country?: string;
    remote?: boolean;
  };
  industry?: { label?: string };
  function?: { label?: string };
  typeOfEmployment?: { label?: string };
  experienceLevel?: { label?: string };
}

interface SmartRecruitersFeedTarget {
  companyId: string;
  companyName: string;
  countryCode: string;
  targetSlug: string;
  limit: number;
}

const SMARTRECRUITERS_TARGETS: SmartRecruitersFeedTarget[] = [
  { companyId: "SGS", companyName: "SGS", countryCode: "ca", targetSlug: "canada", limit: 3 },
  {
    companyId: "Ubisoft2",
    companyName: "Ubisoft",
    countryCode: "ca",
    targetSlug: "canada",
    limit: 3,
  },
  { companyId: "Accor", companyName: "Accor", countryCode: "fr", targetSlug: "france", limit: 3 },
  { companyId: "SGS", companyName: "SGS", countryCode: "fr", targetSlug: "france", limit: 3 },
  {
    companyId: "SGS",
    companyName: "SGS",
    countryCode: "au",
    targetSlug: "australie",
    limit: 3,
  },
  {
    companyId: "BoschGroup",
    companyName: "Bosch",
    countryCode: "cn",
    targetSlug: "chine",
    limit: 3,
  },
  {
    companyId: "BoschGroup",
    companyName: "Bosch",
    countryCode: "pt",
    targetSlug: "portugal",
    limit: 2,
  },
  { companyId: "SGS", companyName: "SGS", countryCode: "de", targetSlug: "allemagne", limit: 3 },
  { companyId: "SGS", companyName: "SGS", countryCode: "gb", targetSlug: "royaume-uni", limit: 3 },
  { companyId: "SGS", companyName: "SGS", countryCode: "us", targetSlug: "usa", limit: 3 },
  { companyId: "SGS", companyName: "SGS", countryCode: "cm", targetSlug: "cameroun", limit: 3 },
  { companyId: "SGS", companyName: "SGS", countryCode: "ci", targetSlug: "cote-divoire", limit: 3 },
  { companyId: "SGS", companyName: "SGS", countryCode: "sn", targetSlug: "senegal", limit: 3 },
  { companyId: "Eurofins", companyName: "Eurofins", countryCode: "fr", targetSlug: "france", limit: 3 },
  { companyId: "Eurofins", companyName: "Eurofins", countryCode: "de", targetSlug: "allemagne", limit: 3 },
  { companyId: "Eurofins", companyName: "Eurofins", countryCode: "ca", targetSlug: "canada", limit: 3 },
  { companyId: "Sodexo", companyName: "Sodexo", countryCode: "ca", targetSlug: "canada", limit: 3 },
  { companyId: "Sodexo", companyName: "Sodexo", countryCode: "au", targetSlug: "australie", limit: 3 },
  { companyId: "Accor", companyName: "Accor", countryCode: "ae", targetSlug: "emirats", limit: 3 },
  { companyId: "Accor", companyName: "Accor", countryCode: "ci", targetSlug: "cote-divoire", limit: 3 },
  { companyId: "Accor", companyName: "Accor", countryCode: "sn", targetSlug: "senegal", limit: 3 },
  { companyId: "SGS", companyName: "SGS", countryCode: "es", targetSlug: "espagne", limit: 3 },
  { companyId: "SGS", companyName: "SGS", countryCode: "nl", targetSlug: "pays-bas", limit: 3 },
  { companyId: "SGS", companyName: "SGS", countryCode: "ch", targetSlug: "suisse", limit: 3 },
  { companyId: "SGS", companyName: "SGS", countryCode: "be", targetSlug: "belgique", limit: 3 },
  { companyId: "Eurofins", companyName: "Eurofins", countryCode: "nl", targetSlug: "pays-bas", limit: 3 },
  { companyId: "Eurofins", companyName: "Eurofins", countryCode: "ie", targetSlug: "irlande", limit: 3 },
  { companyId: "Eurofins", companyName: "Eurofins", countryCode: "be", targetSlug: "belgique", limit: 3 },
  { companyId: "Eurofins", companyName: "Eurofins", countryCode: "lu", targetSlug: "luxembourg", limit: 3 },
  { companyId: "Eurofins", companyName: "Eurofins", countryCode: "ch", targetSlug: "suisse", limit: 3 },
  { companyId: "Accor", companyName: "Accor", countryCode: "es", targetSlug: "espagne", limit: 3 },
  { companyId: "Accor", companyName: "Accor", countryCode: "ch", targetSlug: "suisse", limit: 3 },
  { companyId: "Accor", companyName: "Accor", countryCode: "lu", targetSlug: "luxembourg", limit: 2 },
  { companyId: "Sodexo", companyName: "Sodexo", countryCode: "ie", targetSlug: "irlande", limit: 3 },
  { companyId: "Sodexo", companyName: "Sodexo", countryCode: "be", targetSlug: "belgique", limit: 3 },
  { companyId: "Sodexo", companyName: "Sodexo", countryCode: "lu", targetSlug: "luxembourg", limit: 3 },
];

const AFRICA_LOCAL_SLUGS = new Set(["cameroun", "gabon", "cote-divoire", "senegal"]);

export async function fetchSmartRecruitersJobs(): Promise<JobRecord[]> {
  const responses = await Promise.all(
    SMARTRECRUITERS_TARGETS.map((target) =>
      fetchJsonWithTimeout<{ content?: SmartRecruitersPosting[] }>(
        `https://api.smartrecruiters.com/v1/companies/${target.companyId}/postings?limit=8&country=${target.countryCode}`
      )
    )
  );

  const nowIso = new Date().toISOString();
  const results: JobRecord[] = [];

  for (let i = 0; i < SMARTRECRUITERS_TARGETS.length; i += 1) {
    const target = SMARTRECRUITERS_TARGETS[i];
    const items = responses[i]?.content ?? [];
    let added = 0;

    for (const item of items) {
      if (added >= target.limit) break;
      const title = (item.name ?? "").trim();
      if (!item.id || !title || isExcludedEarlyCareerOrRestrictedTitle(title)) continue;

      const resolvedSlug =
        mapIsoCodeToCountrySlug(item.location?.country) ?? target.targetSlug;
      const city =
        [item.location?.city, item.location?.region].filter(Boolean).join(", ") ||
        target.targetSlug;
      const industry = item.industry?.label || item.function?.label || "";
      const sector = normalizeSector(industry, title);
      const languages = detectJobLanguages(title, industry, resolvedSlug);
      const keywords = Array.from(
        new Set(
          [sector.split(" ")[0], item.function?.label, item.industry?.label, target.companyName]
            .filter(Boolean)
            .map((v) => String(v))
        )
      ).slice(0, 5);

      const applyUrl = `https://jobs.smartrecruiters.com/${target.companyId}/${item.id}`;
      const description = `Poste ouvert chez ${target.companyName} à ${city} (${sector}). Candidature directe via le portail carrière officiel.`;
      const contactEmail = resolveJobContactEmail({
        company: target.companyName,
        applyUrl,
        countrySlug: resolvedSlug,
        description,
      });

      const job = finalizeJobRecord(
        {
          id: `ext-sr-${target.companyId.toLowerCase()}-${item.id}`,
          slug: `ext-sr-${slugify(title, 46)}-${item.id.slice(-8)}`,
          externalId: `sr:${target.companyId.toLowerCase()}:${item.id}`,
          title,
          company: target.companyName,
          countrySlug: resolvedSlug,
          city,
          jobScope: AFRICA_LOCAL_SLUGS.has(resolvedSlug) ? "local" : "international",
          visaSponsorship: hasVisaOrRelocationSignal(title),
          remoteAllowed: Boolean(item.location?.remote),
          sector,
          contractType: normalizeContractType(item.typeOfEmployment?.label),
          salaryLabel: "Selon profil et grille entreprise",
          experienceLevel: item.experienceLevel?.label || "Confirmé",
          languages,
          description,
          requirements: keywords.length > 0 ? keywords : ["Expérience confirmée"],
          keywords: keywords.length > 0 ? keywords : [target.companyName, sector],
          applyUrl,
          contactEmail,
          sourceName: `${target.companyName} Careers`,
          isFeatured: false,
          isActive: true,
          publishedAt: item.releasedDate ? new Date(item.releasedDate).toISOString() : nowIso,
          syncedAt: nowIso,
        },
        30
      );

      if (job) {
        results.push(job);
        added += 1;
      }
    }
  }

  return results;
}

// ---------------------------------------------------------------------------
// 6. Ashby Public Company Job Boards (Lituanie, Canada, France, Royaume-Uni, USA)
// ---------------------------------------------------------------------------
interface AshbyJobItem {
  id: string;
  title?: string;
  department?: string;
  team?: string;
  employmentType?: string;
  location?: string;
  publishedAt?: string;
  isListed?: boolean;
  isRemote?: boolean;
  workplaceType?: string;
  address?: {
    postalAddress?: {
      addressCountry?: string;
      addressLocality?: string;
    };
  };
  jobUrl?: string;
  applyUrl?: string;
  descriptionPlain?: string;
}

interface AshbyBoardTarget {
  boardSlug: string;
  companyName: string;
  targetCountries: string[];
  maxPerCountry: number;
}

const ASHBY_TARGETS: AshbyBoardTarget[] = [
  {
    boardSlug: "surfshark",
    companyName: "Surfshark",
    targetCountries: ["lituanie", "royaume-uni", "pays-bas", "espagne"],
    maxPerCountry: 3,
  },
  {
    boardSlug: "hostinger",
    companyName: "Hostinger",
    targetCountries: ["lituanie"],
    maxPerCountry: 4,
  },
  {
    boardSlug: "wealthsimple",
    companyName: "Wealthsimple",
    targetCountries: ["canada", "usa"],
    maxPerCountry: 3,
  },
  {
    boardSlug: "backmarket",
    companyName: "Back Market",
    targetCountries: ["france", "allemagne", "espagne"],
    maxPerCountry: 3,
  },
  {
    boardSlug: "lightspeed",
    companyName: "Lightspeed Commerce",
    targetCountries: ["canada", "royaume-uni", "australie", "pays-bas", "belgique", "suisse"],
    maxPerCountry: 2,
  },
  {
    boardSlug: "alan",
    companyName: "Alan",
    targetCountries: ["france", "canada", "belgique", "espagne"],
    maxPerCountry: 2,
  },
  {
    boardSlug: "qonto",
    companyName: "Qonto",
    targetCountries: ["france", "allemagne", "espagne"],
    maxPerCountry: 2,
  },
];

export async function fetchAshbyJobs(): Promise<JobRecord[]> {
  const responses = await Promise.all(
    ASHBY_TARGETS.map((target) =>
      fetchJsonWithTimeout<{ jobs?: AshbyJobItem[] }>(
        `https://api.ashbyhq.com/posting-api/job-board/${target.boardSlug}`
      )
    )
  );

  const nowIso = new Date().toISOString();
  const results: JobRecord[] = [];

  for (let i = 0; i < ASHBY_TARGETS.length; i += 1) {
    const target = ASHBY_TARGETS[i];
    const items = responses[i]?.jobs ?? [];
    const perCountryCount = new Map<string, number>();

    for (const item of items) {
      if (item.isListed === false) continue;
      const title = (item.title ?? "").trim();
      if (!item.id || !title || isExcludedEarlyCareerOrRestrictedTitle(title)) continue;

      const rawLoc = [
        item.location,
        item.address?.postalAddress?.addressLocality,
        item.address?.postalAddress?.addressCountry,
      ]
        .filter(Boolean)
        .join(", ");

      const countrySlug = mapLocationToCountrySlug(rawLoc);
      if (!countrySlug || !target.targetCountries.includes(countrySlug)) continue;

      const count = perCountryCount.get(countrySlug) ?? 0;
      if (count >= target.maxPerCountry) continue;

      const rawDescription = item.descriptionPlain || "";
      const description = stripHtmlTags(rawDescription, 420);
      const city = item.location || item.address?.postalAddress?.addressLocality || countrySlug;
      const department = item.department || item.team || "";
      const sector = normalizeSector(department, title);
      const keywords = Array.from(
        new Set([department, item.team, target.companyName].filter(Boolean) as string[])
      ).slice(0, 5);
      const applyUrl =
        item.jobUrl || item.applyUrl || `https://jobs.ashbyhq.com/${target.boardSlug}`;
      const contactEmail = resolveJobContactEmail({
        company: target.companyName,
        applyUrl,
        countrySlug,
        description: rawDescription,
      });

      const job = finalizeJobRecord(
        {
          id: `ext-ash-${target.boardSlug}-${item.id.slice(0, 12)}`,
          slug: `ext-ash-${slugify(title, 46)}-${item.id.slice(0, 8)}`,
          externalId: `ashby:${target.boardSlug}:${item.id}`,
          title,
          company: target.companyName,
          countrySlug,
          city,
          jobScope: "international",
          visaSponsorship: hasVisaOrRelocationSignal(`${title} ${description}`),
          remoteAllowed: Boolean(item.isRemote || item.workplaceType === "Remote"),
          sector,
          contractType: normalizeContractType(item.employmentType),
          salaryLabel: "Selon profil et grille entreprise",
          experienceLevel: "2+ ans",
          languages: detectJobLanguages(title, description, countrySlug),
          description:
            description ||
            `Opportunité chez ${target.companyName} (${city}). Consultez l'offre complète sur le portail carrière.`,
          requirements: keywords.length > 0 ? keywords : ["Expérience confirmée"],
          keywords: keywords.length > 0 ? keywords : [target.companyName, sector],
          applyUrl,
          contactEmail,
          sourceName: `${target.companyName} Careers`,
          isFeatured: false,
          isActive: true,
          publishedAt: item.publishedAt ? new Date(item.publishedAt).toISOString() : nowIso,
          syncedAt: nowIso,
        },
        30
      );

      if (job) {
        perCountryCount.set(countrySlug, count + 1);
        results.push(job);
      }
    }
  }

  return results;
}

// ---------------------------------------------------------------------------
// 7. Greenhouse Public Company Job Boards (Lituanie, UK, Émirats, NZ, USA)
// ---------------------------------------------------------------------------
interface GreenhouseJobItem {
  id: number | string;
  title?: string;
  absolute_url?: string;
  updated_at?: string;
  first_published?: string;
  location?: { name?: string };
  content?: string;
  departments?: Array<{ name?: string }>;
}

interface GreenhouseBoardTarget {
  boardToken: string;
  companyName: string;
  withContent: boolean;
  targetCountries: string[];
  maxPerCountry: number;
}

const GREENHOUSE_TARGETS: GreenhouseBoardTarget[] = [
  {
    boardToken: "transfergo",
    companyName: "TransferGo",
    withContent: true,
    targetCountries: ["lituanie", "royaume-uni"],
    maxPerCountry: 3,
  },
  {
    boardToken: "monzo",
    companyName: "Monzo",
    withContent: false,
    targetCountries: ["royaume-uni"],
    maxPerCountry: 3,
  },
  {
    boardToken: "careem",
    companyName: "Careem",
    withContent: true,
    targetCountries: ["emirats"],
    maxPerCountry: 4,
  },
  {
    boardToken: "rocketlab",
    companyName: "Rocket Lab",
    withContent: false,
    targetCountries: ["nouvelle-zelande", "usa"],
    maxPerCountry: 3,
  },
  {
    boardToken: "jumia",
    companyName: "Jumia Group",
    withContent: false,
    targetCountries: ["cote-divoire", "senegal", "cameroun", "portugal", "chine"],
    maxPerCountry: 4,
  },
  {
    boardToken: "canonical",
    companyName: "Canonical",
    withContent: false,
    targetCountries: [
      "royaume-uni",
      "france",
      "allemagne",
      "canada",
      "usa",
      "australie",
      "chine",
      "espagne",
      "pays-bas",
      "irlande",
      "suisse",
      "belgique",
    ],
    maxPerCountry: 2,
  },
  {
    boardToken: "gitlab",
    companyName: "GitLab",
    withContent: false,
    targetCountries: [
      "canada",
      "france",
      "allemagne",
      "royaume-uni",
      "australie",
      "nouvelle-zelande",
      "espagne",
      "pays-bas",
      "irlande",
      "suisse",
      "belgique",
    ],
    maxPerCountry: 2,
  },
  {
    boardToken: "cloudflare",
    companyName: "Cloudflare",
    withContent: false,
    targetCountries: [
      "portugal",
      "royaume-uni",
      "france",
      "allemagne",
      "canada",
      "usa",
      "australie",
      "emirats",
      "espagne",
      "pays-bas",
      "irlande",
      "suisse",
      "belgique",
      "luxembourg",
    ],
    maxPerCountry: 2,
  },
  {
    boardToken: "wise",
    companyName: "Wise",
    withContent: false,
    targetCountries: ["royaume-uni", "usa", "australie", "emirats", "belgique", "pays-bas"],
    maxPerCountry: 2,
  },
  {
    boardToken: "datadog",
    companyName: "Datadog",
    withContent: false,
    targetCountries: ["france", "usa", "australie", "espagne", "pays-bas", "irlande", "suisse"],
    maxPerCountry: 2,
  },
  {
    boardToken: "stripe",
    companyName: "Stripe",
    withContent: false,
    targetCountries: [
      "royaume-uni",
      "france",
      "allemagne",
      "canada",
      "usa",
      "australie",
      "emirats",
      "irlande",
      "pays-bas",
      "espagne",
      "suisse",
    ],
    maxPerCountry: 2,
  },
];

export async function fetchGreenhouseJobs(): Promise<JobRecord[]> {
  const responses = await Promise.all(
    GREENHOUSE_TARGETS.map((target) =>
      fetchJsonWithTimeout<{ jobs?: GreenhouseJobItem[] }>(
        `https://boards-api.greenhouse.io/v1/boards/${target.boardToken}/jobs${
          target.withContent ? "?content=true" : ""
        }`
      )
    )
  );

  const nowIso = new Date().toISOString();
  const results: JobRecord[] = [];

  for (let i = 0; i < GREENHOUSE_TARGETS.length; i += 1) {
    const target = GREENHOUSE_TARGETS[i];
    const items = responses[i]?.jobs ?? [];
    const perCountryCount = new Map<string, number>();

    for (const item of items) {
      const rawId = String(item.id ?? "").trim();
      const title = (item.title ?? "").trim();
      if (!rawId || !title || isExcludedEarlyCareerOrRestrictedTitle(title)) continue;

      const locName = item.location?.name ?? "";
      const countrySlug = mapLocationToCountrySlug(locName);
      if (!countrySlug || !target.targetCountries.includes(countrySlug)) continue;

      const count = perCountryCount.get(countrySlug) ?? 0;
      if (count >= target.maxPerCountry) continue;

      const rawContent = item.content || "";
      const description = rawContent ? stripHtmlTags(rawContent, 420) : "";
      const dept = item.departments?.[0]?.name || "";
      const sector = normalizeSector(dept, title);
      const keywords = Array.from(
        new Set([dept, target.companyName, sector].filter(Boolean) as string[])
      ).slice(0, 5);
      const applyUrl =
        item.absolute_url || `https://job-boards.greenhouse.io/${target.boardToken}`;
      const contactEmail = resolveJobContactEmail({
        company: target.companyName,
        applyUrl,
        countrySlug,
        description: rawContent,
      });

      const job = finalizeJobRecord(
        {
          id: `ext-gh-${target.boardToken}-${rawId}`,
          slug: `ext-gh-${slugify(title, 46)}-${rawId}`,
          externalId: `gh:${target.boardToken}:${rawId}`,
          title,
          company: target.companyName,
          countrySlug,
          city: locName || countrySlug,
          jobScope: AFRICA_LOCAL_SLUGS.has(countrySlug) ? "local" : "international",
          visaSponsorship: hasVisaOrRelocationSignal(`${title} ${description}`),
          remoteAllowed: /\bremote\b/i.test(`${title} ${locName}`),
          sector,
          contractType: "CDI / Temps plein",
          salaryLabel: "Selon profil et grille entreprise",
          experienceLevel: "2+ ans",
          languages: detectJobLanguages(title, description, countrySlug),
          description:
            description ||
            `Poste ouvert chez ${target.companyName} (${locName || countrySlug}). Consultez les critères complets et postulez sur le portail officiel.`,
          requirements: keywords.length > 0 ? keywords : ["Expérience confirmée"],
          keywords,
          applyUrl,
          contactEmail,
          sourceName: `${target.companyName} Careers`,
          isFeatured: false,
          isActive: true,
          publishedAt: item.first_published || item.updated_at || nowIso,
          syncedAt: nowIso,
        },
        30
      );

      if (job) {
        perCountryCount.set(countrySlug, count + 1);
        results.push(job);
      }
    }
  }

  return results;
}

// ---------------------------------------------------------------------------
// 8. Himalayas (International + Remote avec date d'expiration native)
// ---------------------------------------------------------------------------
interface HimalayasJobItem {
  guid?: string;
  title?: string;
  excerpt?: string;
  description?: string;
  companyName?: string;
  locationRestrictions?: string[];
  categories?: string[];
  employmentType?: string;
  seniority?: string[];
  minSalary?: number | null;
  maxSalary?: number | null;
  currency?: string | null;
  pubDate?: number;
  expiryDate?: number;
  applicationLink?: string;
}

export async function fetchHimalayasJobs(maxTotal = 24): Promise<JobRecord[]> {
  const payload = await fetchJsonWithTimeout<{ jobs?: HimalayasJobItem[] }>(
    "https://himalayas.app/jobs/api?limit=50"
  );
  const items = payload?.jobs ?? [];
  if (items.length === 0) return [];

  const nowIso = new Date().toISOString();
  const countByCountry = new Map<string, number>();
  const results: JobRecord[] = [];

  for (let idx = 0; idx < items.length && results.length < maxTotal; idx += 1) {
    const item = items[idx];
    const title = stripHtmlTags(item.title ?? "", 140);
    if (!title || isExcludedEarlyCareerOrRestrictedTitle(title)) continue;

    const locs = item.locationRestrictions ?? [];
    let countrySlug: string | null = null;
    for (const loc of locs) {
      countrySlug = mapLocationToCountrySlug(loc);
      if (countrySlug) break;
    }
    if (!countrySlug) continue;

    const count = countByCountry.get(countrySlug) ?? 0;
    if (count >= 3) continue;

    const rawId = slugify(item.guid || `${title}-${idx}`, 32);
    const companyName = stripHtmlTags(item.companyName || "Entreprise Partenaire", 80);
    const applyUrl = item.applicationLink || item.guid || "https://himalayas.app/jobs";
    const rawDesc = `${item.excerpt || ""} ${item.description || ""}`;
    const description = stripHtmlTags(item.excerpt || item.description || "", 420);
    const tags = (item.categories ?? []).map((c) => stripHtmlTags(c, 32)).filter(Boolean).slice(0, 5);
    const currency = item.currency || "USD";
    const salaryLabel =
      item.minSalary && item.maxSalary
        ? `${item.minSalary.toLocaleString("fr-FR")} - ${item.maxSalary.toLocaleString("fr-FR")} ${currency} / an`
        : item.minSalary
          ? `À partir de ${item.minSalary.toLocaleString("fr-FR")} ${currency} / an`
          : "Selon profil (international)";

    const contactEmail = resolveJobContactEmail({
      company: companyName,
      applyUrl,
      countrySlug,
      description: rawDesc,
    });

    const publishedAt =
      typeof item.pubDate === "number" && item.pubDate > 0
        ? new Date(item.pubDate * 1000).toISOString()
        : nowIso;
    const explicitExpiresAt =
      typeof item.expiryDate === "number" && item.expiryDate > 0
        ? new Date(item.expiryDate * 1000).toISOString()
        : null;

    const job = finalizeJobRecord(
      {
        id: `ext-him-${rawId}`,
        slug: `ext-him-${slugify(title, 46)}-${rawId.slice(-8)}`,
        externalId: `himalayas:${item.guid || rawId}`,
        title,
        company: companyName,
        countrySlug,
        city: locs.slice(0, 2).join(", ") || countrySlug,
        jobScope: AFRICA_LOCAL_SLUGS.has(countrySlug) ? "local" : "international",
        visaSponsorship: hasVisaOrRelocationSignal(`${title} ${description}`),
        remoteAllowed: true,
        sector: normalizeSector(tags[0], title),
        contractType: normalizeContractType(item.employmentType),
        salaryLabel,
        experienceLevel: item.seniority?.[0] || "Confirmé",
        languages: detectJobLanguages(title, description, countrySlug),
        description:
          description ||
          `Poste ouvert chez ${companyName} avec date de clôture vérifiée.`,
        requirements: tags.length > 0 ? tags : ["Expérience confirmée"],
        keywords: tags.length > 0 ? tags : ["International", "Remote"],
        applyUrl,
        contactEmail,
        sourceName: "Himalayas",
        isFeatured: false,
        isActive: true,
        publishedAt,
        expiresAt: explicitExpiresAt,
        syncedAt: nowIso,
      },
      21
    );

    if (job) {
      countByCountry.set(countrySlug, count + 1);
      results.push(job);
    }
  }

  return results;
}

// ---------------------------------------------------------------------------
// 9. Remotive (Remote / Western + Multi-Country)
// ---------------------------------------------------------------------------
interface RemotiveJobItem {
  id?: number | string;
  url?: string;
  title?: string;
  company_name?: string;
  category?: string;
  tags?: string[];
  job_type?: string;
  publication_date?: string;
  candidate_required_location?: string;
  salary?: string;
  description?: string;
}

export async function fetchRemotiveJobs(maxTotal = 20): Promise<JobRecord[]> {
  const payload = await fetchJsonWithTimeout<{ jobs?: RemotiveJobItem[] }>(
    "https://remotive.com/api/remote-jobs?limit=60"
  );
  const items = payload?.jobs ?? [];
  if (items.length === 0) return [];

  const nowIso = new Date().toISOString();
  const countByCountry = new Map<string, number>();
  const results: JobRecord[] = [];

  for (const item of items) {
    if (results.length >= maxTotal) break;
    const rawId = String(item.id ?? "").trim();
    const title = stripHtmlTags(item.title ?? "", 140);
    if (!rawId || !title || isExcludedEarlyCareerOrRestrictedTitle(title)) continue;

    const reqLocation = (item.candidate_required_location ?? "").trim();
    const countrySlug = mapLocationToCountrySlug(reqLocation);
    if (!countrySlug) continue;

    const count = countByCountry.get(countrySlug) ?? 0;
    if (count >= 3) continue;

    const companyName = stripHtmlTags(item.company_name || "Entreprise Partenaire", 80);
    const applyUrl = item.url || "https://remotive.com/";
    const rawDesc = item.description || "";
    const description = stripHtmlTags(rawDesc, 420);
    const tags = (item.tags ?? []).slice(0, 5);
    const contactEmail = resolveJobContactEmail({
      company: companyName,
      applyUrl,
      countrySlug,
      description: rawDesc,
    });

    const job = finalizeJobRecord(
      {
        id: `ext-rem-${rawId}`,
        slug: `ext-rem-${slugify(title, 46)}-${rawId}`,
        externalId: `remotive:${rawId}`,
        title,
        company: companyName,
        countrySlug,
        city: reqLocation || countrySlug,
        jobScope: AFRICA_LOCAL_SLUGS.has(countrySlug) ? "local" : "international",
        visaSponsorship: hasVisaOrRelocationSignal(`${title} ${description}`),
        remoteAllowed: true,
        sector: normalizeSector(item.category, title),
        contractType: normalizeContractType(item.job_type),
        salaryLabel: item.salary?.trim() || "Selon profil (barème international)",
        experienceLevel: "Confirmé",
        languages: detectJobLanguages(title, description, countrySlug),
        description:
          description ||
          `Opportunité à distance publiée sur Remotive (${reqLocation}).`,
        requirements: tags.length > 0 ? tags : ["Expérience confirmée"],
        keywords: tags.length > 0 ? tags : [item.category || "Tech", "Remote"],
        applyUrl,
        contactEmail,
        sourceName: "Remotive",
        isFeatured: false,
        isActive: true,
        publishedAt: item.publication_date
          ? new Date(item.publication_date).toISOString()
          : nowIso,
        syncedAt: nowIso,
      },
      21
    );

    if (job) {
      countByCountry.set(countrySlug, count + 1);
      results.push(job);
    }
  }

  return results;
}

// ---------------------------------------------------------------------------
// 10. Sources Locales Afrique (FedAfrica, KamerPower, RSS Afrique de l'Ouest)
// ---------------------------------------------------------------------------
export async function fetchFedAfricaJobs(maxTotal = 16): Promise<JobRecord[]> {
  const html = await fetchTextWithTimeout("https://www.fedafrica.com/offres");
  if (!html || html.trim().startsWith("{")) return [];

  const nowIso = new Date().toISOString();
  const seenHrefs = new Set<string>();
  const countByCountry = new Map<string, number>();
  const results: JobRecord[] = [];

  const candidates: Array<{ attrs: string; hrefRaw: string; titleHtml: string; cardHtml: string }> = [];

  const divChunks = html.split(/<div\s+class=['"]offre\b/gi);
  if (divChunks.length > 1) {
    for (let i = 1; i < divChunks.length; i += 1) {
      const chunk = divChunks[i].slice(0, 2600);
      const tagEnd = chunk.indexOf(">");
      if (tagEnd === -1) continue;
      const attrs = chunk.slice(0, tagEnd);
      const body = chunk.slice(tagEnd + 1);
      const linkMatch = body.match(
        /<a\b[^>]*href=['"]((?:https:\/\/www\.fedafrica\.com)?\/offres?\/[^'"]+)['"][^>]*>([\s\S]*?)<\/a>/i
      );
      if (!linkMatch) continue;
      candidates.push({
        attrs,
        hrefRaw: linkMatch[1],
        titleHtml: linkMatch[2],
        cardHtml: body,
      });
    }
  } else {
    const cardRegex =
      /<a\b([^>]*href=["']((?:https:\/\/www\.fedafrica\.com)?\/offres?\/[^"']+)["'][^>]*)>([\s\S]*?)<\/a>/gi;
    let match: RegExpExecArray | null;
    while ((match = cardRegex.exec(html)) !== null) {
      candidates.push({
        attrs: match[1] || "",
        hrefRaw: match[2] || "",
        titleHtml: match[3] || "",
        cardHtml: match[3] || "",
      });
    }
  }

  for (const item of candidates) {
    if (results.length >= maxTotal) break;
    const plainCard = stripHtmlTags(item.cardHtml, 500);

    // Exclure strictement les offres déjà pourvues
    if (/\bprovided\b/i.test(item.attrs) || /\boffre pourvue\b/i.test(plainCard)) {
      continue;
    }

    const applyUrl = item.hrefRaw.startsWith("http")
      ? item.hrefRaw
      : `https://www.fedafrica.com${item.hrefRaw}`;
    if (seenHrefs.has(applyUrl)) continue;

    const hMatch = item.titleHtml.match(/<h[234][^>]*>([\s\S]*?)<\/h[234]>/i);
    const title = stripHtmlTags(
      hMatch ? hMatch[1] : item.titleHtml || plainCard.split(/\s{2,}/)[0] || "",
      130
    );
    if (!title || title.length < 4 || isExcludedEarlyCareerOrRestrictedTitle(title)) continue;

    const countrySlug = mapLocationToCountrySlug(plainCard);
    if (!countrySlug || !AFRICA_LOCAL_SLUGS.has(countrySlug)) continue;

    const countryCount = countByCountry.get(countrySlug) ?? 0;
    if (countryCount >= 5) continue;

    seenHrefs.add(applyUrl);
    const idTail = slugify(item.hrefRaw.split("/").filter(Boolean).pop() || title, 40);
    const sector = normalizeSector(plainCard, title);
    const contactEmail = resolveJobContactEmail({
      company: "Fed Africa",
      applyUrl,
      countrySlug,
      description: plainCard,
    });

    const job = finalizeJobRecord(
      {
        id: `ext-fed-${idTail}`,
        slug: `ext-fed-${slugify(title, 44)}-${idTail.slice(-8)}`,
        externalId: `fedafrica:${item.hrefRaw}`,
        title,
        company: "Entreprise Cliente (via Fed Africa)",
        countrySlug,
        city: countrySlug === "cote-divoire"
          ? "Abidjan"
          : countrySlug === "senegal"
            ? "Dakar"
            : countrySlug === "cameroun"
              ? "Douala / Yaoundé"
              : "Libreville",
        jobScope: "local",
        visaSponsorship: false,
        remoteAllowed: /\bt[eé]l[eé]travail|remote|hybride\b/i.test(plainCard),
        sector,
        contractType: /\bcdd\b/i.test(plainCard) ? "CDD / Contrat" : "CDI / Temps plein",
        salaryLabel: "Selon profil et grille locale",
        experienceLevel: "3+ ans",
        languages: ["Français"],
        description:
          plainCard ||
          `Opportunité locale publiée sur Fed Africa (${countrySlug}).`,
        requirements: ["Expérience confirmée sur le marché local", "Maîtrise du français"],
        keywords: [sector.split(" ")[0], "Local", "Fed Africa"],
        applyUrl,
        contactEmail,
        sourceName: "Fed Africa",
        isFeatured: false,
        isActive: true,
        publishedAt: nowIso,
        syncedAt: nowIso,
      },
      25
    );

    if (job) {
      countByCountry.set(countrySlug, countryCount + 1);
      results.push(job);
    }
  }

  return results;
}

interface WordPressPostItem {
  id?: number | string;
  date?: string;
  link?: string;
  title?: { rendered?: string };
  excerpt?: { rendered?: string };
  content?: { rendered?: string };
}

export async function fetchKamerPowerJobs(maxTotal = 8): Promise<JobRecord[]> {
  const posts = await fetchJsonWithTimeout<WordPressPostItem[]>(
    "https://kamerpower.com/wp-json/wp/v2/posts?per_page=10&search=recrutement"
  );
  if (!Array.isArray(posts)) return [];

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const maxAgeMs = 90 * 86_400_000;
  const results: JobRecord[] = [];

  for (const post of posts) {
    if (results.length >= maxTotal) break;
    const rawId = String(post.id ?? "").trim();
    const title = stripHtmlTags(post.title?.rendered ?? "", 140);
    if (!rawId || !title || isExcludedEarlyCareerOrRestrictedTitle(title)) continue;
    if (!/\b(recrut|emploi|poste|appel|candidature|offre)\b/i.test(title)) continue;

    const pubMs = post.date ? Date.parse(post.date) : nowMs;
    if (Number.isFinite(pubMs) && nowMs - pubMs > maxAgeMs) continue;

    const rawBody = `${post.excerpt?.rendered || ""} ${post.content?.rendered || ""}`;
    const description = stripHtmlTags(rawBody, 420);
    const applyUrl = post.link || "https://kamerpower.com/";
    const contactEmail = resolveJobContactEmail({
      company: "Recruteur Cameroun",
      applyUrl,
      countrySlug: "cameroun",
      description: rawBody,
    });

    const job = finalizeJobRecord(
      {
        id: `ext-kp-${rawId}`,
        slug: `ext-kp-${slugify(title, 46)}-${rawId}`,
        externalId: `kamerpower:${rawId}`,
        title,
        company: "Employeur / Programme Cameroun",
        countrySlug: "cameroun",
        city: mapLocationToCountrySlug(title) === "cameroun" ? "Douala / Yaoundé" : "Cameroun (National)",
        jobScope: "local",
        visaSponsorship: false,
        remoteAllowed: false,
        sector: normalizeSector(description, title),
        contractType: "CDI / Contrat local",
        salaryLabel: "Selon grille locale",
        experienceLevel: "2+ ans",
        languages: ["Français", "Anglais"],
        description:
          description ||
          "Offre d'emploi et appel à candidatures au Cameroun relayé via KamerPower.",
        requirements: ["Dossier de candidature complet", "Résidence ou disponibilité au Cameroun"],
        keywords: ["Cameroun", "Emploi local", "Recrutement"],
        applyUrl,
        contactEmail,
        sourceName: "KamerPower",
        isFeatured: false,
        isActive: true,
        publishedAt: Number.isFinite(pubMs) ? new Date(pubMs).toISOString() : nowIso,
        syncedAt: nowIso,
      },
      21
    );

    if (job) {
      results.push(job);
    }
  }

  return results;
}

export async function fetchWestAfricaRssJobs(maxTotal = 8): Promise<JobRecord[]> {
  const feeds = [
    { url: "https://www.emploiburkina.com/rss.xml", label: "EmploiBurkina", defaultSlug: "cote-divoire", zoneLabel: "Zone UEMOA" },
    { url: "https://www.emploibenin.com/rss.xml", label: "EmploiBenin", defaultSlug: "cote-divoire", zoneLabel: "Zone UEMOA" },
    { url: "https://www.emploitogo.info/feed/", label: "EmploiTogo", defaultSlug: "senegal", zoneLabel: "Afrique de l'Ouest" },
  ];

  const responses = await Promise.all(feeds.map((f) => fetchTextWithTimeout(f.url)));
  const nowIso = new Date().toISOString();
  const results: JobRecord[] = [];

  for (let i = 0; i < feeds.length && results.length < maxTotal; i += 1) {
    const xml = responses[i];
    if (!xml || xml.trim().startsWith("{")) continue;

    const feed = feeds[i];
    const items = xml.match(/<item>[\s\S]*?<\/item>/gi) ?? [];

    for (let idx = 0; idx < items.length && results.length < maxTotal; idx += 1) {
      const block = items[idx];
      const title = extractXmlTag(block, "title");
      const link = extractXmlTag(block, "link");
      const pubDate = extractXmlTag(block, "pubDate");
      const description = extractXmlTag(block, "description");
      if (!title || !link || isExcludedEarlyCareerOrRestrictedTitle(title)) continue;

      const combined = `${title} ${description}`;
      const detectedSlug = mapLocationToCountrySlug(combined);
      const isRegionalAfrican =
        /\b(uemoa|cemac|afrique de l'ouest|afrique centrale|t[eé]l[eé]travail|remote)\b/i.test(combined);

      if (!detectedSlug && !isRegionalAfrican) continue;
      const countrySlug =
        detectedSlug && AFRICA_LOCAL_SLUGS.has(detectedSlug) ? detectedSlug : feed.defaultSlug;

      const rawId = slugify(`${feed.label}-${title}`, 40);
      const contactEmail = resolveJobContactEmail({
        company: feed.label,
        applyUrl: link,
        countrySlug,
        description,
      });

      const job = finalizeJobRecord(
        {
          id: `ext-wa-${rawId}`,
          slug: `ext-wa-${rawId}-${idx}`,
          externalId: `westafrica:${link}`,
          title,
          company: `Employeur Régional (${feed.zoneLabel})`,
          countrySlug,
          city: detectedSlug ? countrySlug : feed.zoneLabel,
          jobScope: "local",
          visaSponsorship: false,
          remoteAllowed: /\bt[eé]l[eé]travail|remote\b/i.test(combined),
          sector: normalizeSector(description, title),
          contractType: "CDI / Contrat local",
          salaryLabel: "Selon profil et convention locale",
          experienceLevel: "2+ ans",
          languages: ["Français"],
          description:
            description ||
            `Offre régionale Afrique francophone publiée via ${feed.label}.`,
          requirements: ["Expérience confirmée", "Mobilité ou résidence Afrique de l'Ouest"],
          keywords: ["Afrique", "UEMOA", feed.label],
          applyUrl: link,
          contactEmail,
          sourceName: feed.label,
          isFeatured: false,
          isActive: true,
          publishedAt: pubDate && Number.isFinite(Date.parse(pubDate))
            ? new Date(pubDate).toISOString()
            : nowIso,
          syncedAt: nowIso,
        },
        21
      );

      if (job) {
        results.push(job);
      }
    }
  }

  return results;
}

export async function fetchAfricaLocalJobs(): Promise<JobRecord[]> {
  const settled = await Promise.allSettled([
    fetchFedAfricaJobs(16),
    fetchKamerPowerJobs(8),
    fetchWestAfricaRssJobs(8),
  ]);
  const combined: JobRecord[] = [];
  for (const res of settled) {
    if (res.status === "fulfilled") {
      combined.push(...res.value);
    }
  }
  return combined;
}

// ---------------------------------------------------------------------------
// Agrégateur multi-pays tolérant aux pannes partielles
// ---------------------------------------------------------------------------
const MAX_JOBS_PER_COUNTRY = 12;
const MAX_TOTAL_FEED_JOBS = 215;

export async function fetchAllMultiCountryJobFeeds(): Promise<MultiFeedFetchResult> {
  const collectors: Array<{ name: string; run: () => Promise<JobRecord[]> }> = [
    { name: "Arbeitnow", run: () => fetchArbeitnowJobs(30) },
    { name: "Jobicy", run: () => fetchJobicyJobs(52) },
    { name: "NHS Jobs UK", run: () => fetchNhsUkJobs(15) },
    { name: "Landing.jobs", run: () => fetchLandingJobs(12, 8) },
    { name: "SmartRecruiters", run: () => fetchSmartRecruitersJobs() },
    { name: "Ashby", run: () => fetchAshbyJobs() },
    { name: "Greenhouse", run: () => fetchGreenhouseJobs() },
    { name: "Himalayas", run: () => fetchHimalayasJobs(24) },
    { name: "Remotive", run: () => fetchRemotiveJobs(20) },
    { name: "Afrique Locale", run: () => fetchAfricaLocalJobs() },
  ];

  const settled = await Promise.allSettled(collectors.map((c) => c.run()));
  const seenExternalIds = new Set<string>();
  const seenSlugs = new Set<string>();
  const jobs: JobRecord[] = [];
  const sourceBreakdown: Record<string, number> = {};
  const countryBreakdown: Record<string, number> = {};
  const errors: string[] = [];

  for (let i = 0; i < settled.length; i += 1) {
    const collector = collectors[i];
    const outcome = settled[i];
    if (outcome.status === "rejected") {
      errors.push(`${collector.name}: ${String(outcome.reason)}`);
      continue;
    }

    for (const rawJob of outcome.value) {
      if (jobs.length >= MAX_TOTAL_FEED_JOBS) break;
      const job = finalizeJobRecord(rawJob);
      if (!job) continue;
      if (job.externalId && seenExternalIds.has(job.externalId)) continue;
      if (seenSlugs.has(job.slug)) continue;
      if ((countryBreakdown[job.countrySlug] ?? 0) >= MAX_JOBS_PER_COUNTRY) continue;

      if (job.externalId) seenExternalIds.add(job.externalId);
      seenSlugs.add(job.slug);
      jobs.push(job);
      sourceBreakdown[job.sourceName] = (sourceBreakdown[job.sourceName] ?? 0) + 1;
      countryBreakdown[job.countrySlug] = (countryBreakdown[job.countrySlug] ?? 0) + 1;
    }
  }

  return { jobs, sourceBreakdown, countryBreakdown, errors };
}
