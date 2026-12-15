import type { Locale } from "./config";
import type {
  CountryRecord,
  ImmigrationProgramRecord,
  JobRecord,
  MultinationalAlertRecord,
  PassportMobilityProfile,
} from "@/types/domain";

let regionDisplayNamesEn: Intl.DisplayNames | null = null;

function getRegionDisplayNamesEn(): Intl.DisplayNames | null {
  if (typeof Intl === "undefined" || typeof Intl.DisplayNames !== "function") {
    return null;
  }
  if (!regionDisplayNamesEn) {
    regionDisplayNamesEn = new Intl.DisplayNames(["en"], { type: "region" });
  }
  return regionDisplayNamesEn;
}

export function getLocalizedCountryLabel(
  option: { isoCode: string; name: string },
  locale: Locale = "fr"
): string {
  if (locale !== "en") return option.name;
  const code = option.isoCode.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return option.name;
  try {
    return getRegionDisplayNamesEn()?.of(code) ?? option.name;
  } catch {
    return option.name;
  }
}

export const COUNTRY_NAME_EN_BY_SLUG: Record<string, string> = {
  canada: "Canada",
  lituanie: "Lithuania",
  france: "France",
  allemagne: "Germany",
  chine: "China",
  russie: "Russia",
  usa: "United States",
  cameroun: "Cameroon",
  australie: "Australia",
  "royaume-uni": "United Kingdom",
  portugal: "Portugal",
  "nouvelle-zelande": "New Zealand",
  emirats: "UAE / Dubai",
  espagne: "Spain",
  "pays-bas": "Netherlands",
  irlande: "Ireland",
  suisse: "Switzerland",
  belgique: "Belgium",
  luxembourg: "Luxembourg",
  gabon: "Gabon",
  "cote-divoire": "Ivory Coast",
  senegal: "Senegal",
};

type CountryTranslation = Partial<
  Pick<
    CountryRecord,
    | "name"
    | "summary"
    | "heroHighlight"
    | "averageSalaryMonthly"
    | "processingSpeedLabel"
    | "languageRequirements"
    | "cvStandardNotes"
    | "seoTitle"
    | "seoDescription"
  >
>;

const COUNTRY_EN_OVERRIDES: Record<string, CountryTranslation> = {
  canada: {
    name: "Canada",
    summary:
      "Top destination for skilled permanent residency (Express Entry, Arrima Quebec) and Francophone Mobility or LMIA work permits across tech, trades, healthcare, and logistics.",
    heroHighlight: "Direct permanent residence pathway in 6 months after Express Entry ITA",
    averageSalaryMonthly: "CAD $4,200 to $8,500 gross / month",
    processingSpeedLabel: "6 weeks (LMIA-exempt work permit) to 6 months (Express Entry)",
    languageRequirements: "English (IELTS / CELPIP) or French (TEF / TCF Canada NCLC 7+)",
    cvStandardNotes: "Canadian US-Letter ATS resume: strictly no headshot, age, or marital status.",
    seoTitle: "Work & Immigrate to Canada 2026 | Express Entry, Visas & Jobs",
    seoDescription:
      "Official 2026 Canada immigration guide: Express Entry proof of funds (CAD $15,263), Francophone Mobility C16, jobs, and no-photo ATS resume format.",
  },
  lituanie: {
    name: "Lithuania",
    summary:
      "Fast-growing EU Baltic tech, fintech, and industrial logistics hub using the 100% digital MIGRIS portal for national work permits and EU Blue Cards.",
    heroHighlight: "EU Blue Card and MIGRIS TRP permits with digital employer mediation",
    averageSalaryMonthly: "€2,100 to €4,800 gross / month",
    processingSpeedLabel: "15 to 45 days via MIGRIS",
    languageRequirements: "English B1/B2 for tech, engineering, and international logistics",
    cvStandardNotes: "Modern Europass A4 layout listing CEFR English/EU language levels clearly.",
    seoTitle: "Work in Lithuania 2026 | MIGRIS Work Permit, EU Blue Card & Jobs",
    seoDescription:
      "Complete guide to Lithuania MIGRIS work permits and EU Blue Card in 2026: €220 standard fee, employer mediation code, salaries, and English-friendly jobs.",
  },
  france: {
    name: "France",
    summary:
      "Major European economy offering the 4-year Talent Residence Permit (Passeport Talent) and EU Blue Card with spouse open work rights and no prior DREETS authorization.",
    heroHighlight: "Multi-year 4-year permit for Master's graduates above €39,582 gross/year",
    averageSalaryMonthly: "€2,800 to €5,800 gross / month",
    processingSpeedLabel: "3 to 8 weeks via France-Visas",
    languageRequirements: "French B1/B2 or professional English in engineering & tech teams",
    cvStandardNotes: "Concise 1-2 page A4 layout stating degree level and measurable outcomes.",
    seoTitle: "Work in France 2026 | Talent Passport, EU Blue Card & Jobs",
    seoDescription:
      "Official 2026 France Talent Passport guide: €39,582 salary threshold, France-Visas steps, ANEF validation, and family work rights.",
  },
  allemagne: {
    name: "Germany",
    summary:
      "Europe's largest industrial economy featuring the Opportunity Card (Chancenkarte) job-seeker visa and the EU Blue Card for engineers, healthcare, and skilled trades.",
    heroHighlight: "1-year Chancenkarte allows up to 20h/week work while interviewing in Germany",
    averageSalaryMonthly: "€3,200 to €6,400 gross / month",
    processingSpeedLabel: "4 to 10 weeks",
    languageRequirements: "English B2 or German A1/B1+ depending on points track",
    cvStandardNotes: "Structured German Lebenslauf (A4, reverse chronology, Anabin degree note).",
    seoTitle: "Work in Germany 2026 | Chancenkarte Visa, Blocked Account & Jobs",
    seoDescription:
      "Germany Chancenkarte & EU Blue Card 2026 guide: points calculator, €1,091/month blocked account rule, Anabin verification, and engineering jobs.",
  },
  chine: {
    name: "China",
    summary:
      "High-demand hubs in Shanghai, Shenzhen, Beijing, and Guangzhou hiring international engineers, managers, trade specialists, and educators under Z-Visa Category A/B.",
    heroHighlight: "Apostille Convention member speeding up degree & background legalization",
    averageSalaryMonthly: "€2,200 to €5,500 net / month (often with housing allowance)",
    processingSpeedLabel: "4 to 8 weeks",
    languageRequirements: "Fluent English; HSK Mandarin is a major bonus",
    cvStandardNotes: "A4 international format stating nationality and post-degree experience years.",
    seoTitle: "Work in China 2026 | Z-Visa Category B, Points & Global Jobs",
    seoDescription:
      "Official China Z-Visa procedure in 2026: Work Permit Notice, Apostille checklist, Category B 60-point criteria, and verified roles.",
  },
  russie: {
    name: "Russia",
    summary:
      "Specialized engineering, energy, industrial construction, and IT corridor utilizing the quota-exempt Highly Qualified Specialist (HQS) 3-year permit.",
    heroHighlight: "HQS permit exempts employers from annual regional foreign worker quotas",
    averageSalaryMonthly: "€1,900 to €4,800 net / month",
    processingSpeedLabel: "14 to 30 business days via HQS MVD filing",
    languageRequirements: "English or French with Russian basics for industrial operations",
    cvStandardNotes: "A4 format detailing technical certifications and relocation readiness.",
    seoTitle: "Work in Russia 2026 | HQS Specialist Permit & Open Roles",
    seoDescription:
      "How the Russian Highly Qualified Specialist (HQS) visa works in 2026: quota exemption, salary floor, 3-year validity, and key sectors.",
  },
  usa: {
    name: "United States",
    summary:
      "World's largest tech, healthcare, finance, and specialized engineering market driven by H-1B, O-1, L-1 intra-company transfers, and EB-2 National Interest Waiver.",
    heroHighlight: "Global salary leader for software engineers, nurses, and technical leads",
    averageSalaryMonthly: "USD $5,500 to $13,500 gross / month",
    processingSpeedLabel: "2 weeks (Premium Processing) to several months",
    languageRequirements: "Fluent business English",
    cvStandardNotes: "Strict 1-page US Letter ATS resume: zero photo, zero personal metadata.",
    seoTitle: "Work in the USA 2026 | Sponsored Jobs, H-1B, L-1 & ATS Resumes",
    seoDescription:
      "Explore US employer-sponsored careers, USCIS visa timelines, salary benchmarks, and 1-page ATS resume standards.",
  },
  cameroun: {
    name: "Cameroon",
    summary:
      "Bilingual Central African business and logistics gateway (Douala, Yaounde, Kribi) hiring across port operations, telecom, agro-industry, and infrastructure.",
    heroHighlight: "Bilingual EN/FR workforce in high demand at Kribi port and Douala hubs",
    averageSalaryMonthly: "250,000 to 1,600,000 XAF / month",
    processingSpeedLabel: "Local hiring in 2 to 6 weeks",
    languageRequirements: "French and English bilingualism highly valued",
    cvStandardNotes: "A4 bilingual CV detailing vocational certificates, diplomas, and references.",
    seoTitle: "Jobs in Cameroon 2026 | Douala, Yaounde, Kribi & Multinationals",
    seoDescription:
      "Local careers in Cameroon, expanding multinationals at Kribi Deep Sea Port, salary ranges in XAF, and Cameroon passport mobility.",
  },
  australie: {
    name: "Australia",
    summary:
      "High-wage Pacific market actively sponsoring trades, healthcare, mining engineers, and IT specialists via the 4-year Skills in Demand (Subclass 482) visa.",
    heroHighlight: "Subclass 482 opens a clear 2-year bridge to Subclass 186 permanent residency",
    averageSalaryMonthly: "AUD $6,200 to $11,500 gross / month",
    processingSpeedLabel: "4 to 10 weeks",
    languageRequirements: "Certified English (IELTS 5.0-6.0+ or PTE Academic)",
    cvStandardNotes: "No-photo A4 technical resume highlighting ANZSCO occupation codes.",
    seoTitle: "Work in Australia 2026 | Subclass 482 Visa & Sponsored Jobs",
    seoDescription:
      "Australia Skills in Demand (482) visa guide: approved sponsors, English IELTS/PTE benchmarks, costs, and permanent residency path 186.",
  },
  "royaume-uni": {
    name: "United Kingdom",
    summary:
      "Deep international labor market anchored by the UK Skilled Worker Visa and Health & Care Worker route for licensed British sponsors.",
    heroHighlight: "3-week visa turnaround after employer Certificate of Sponsorship (CoS)",
    averageSalaryMonthly: "£2,800 to £5,800 gross / month",
    processingSpeedLabel: "3 to 8 weeks after CoS issuance",
    languageRequirements: "Certified English B1/B2 (IELTS for UKVI or Ecctis degree)",
    cvStandardNotes: "UK 2-page A4 CV with no photo, highlighting Skilled Worker CoS eligibility.",
    seoTitle: "Work in the UK 2026 | Skilled Worker Visa, CoS & Jobs",
    seoDescription:
      "UK Skilled Worker Visa 2026 guide: Certificate of Sponsorship, licensed sponsor register, IELTS UKVI, IHS fees, and live UK openings.",
  },
  portugal: {
    name: "Portugal",
    summary:
      "Accessible Schengen entry via the 120-day Job Seeker Visa (extendable 60 days) and D3 Highly Qualified Visa across hospitality, construction, logistics, and tech.",
    heroHighlight: "Legal Schengen job-search visa to sign an employment contract on arrival",
    averageSalaryMonthly: "€1,400 to €3,600 gross / month",
    processingSpeedLabel: "1 to 3 months",
    languageRequirements: "Portuguese, English, or French across tourism and tech",
    cvStandardNotes: "Modern Europass A4 CV showing CEFR language skills and NIF readiness.",
    seoTitle: "Work in Portugal 2026 | Job Seeker Visa, D3 Permit & Jobs",
    seoDescription:
      "How to move and work in Portugal in 2026: IEFP job-seeker registration, 120-day visa, D3 qualified path, and cost breakdown.",
  },
  "nouvelle-zelande": {
    name: "New Zealand",
    summary:
      "Strong labor demand across construction, agriculture, heavy mechanics, nursing, and IT through the Accredited Employer Work Visa (AEWV) and Green List.",
    heroHighlight: "Tier 1 Green List roles offer straight-to-residence approval",
    averageSalaryMonthly: "NZD $5,800 to $10,200 gross / month",
    processingSpeedLabel: "4 to 10 weeks",
    languageRequirements: "English IELTS 4.0 to 6.5 depending on ANZSCO skill tier",
    cvStandardNotes: "Clean no-photo A4 CV focused on trade licenses and project history.",
    seoTitle: "Work in New Zealand 2026 | AEWV Visa, Green List & Jobs",
    seoDescription:
      "New Zealand AEWV visa guide: Job Check token, Green List fast-track occupations, government fees, and no-photo CV layout.",
  },
  emirats: {
    name: "UAE / Dubai",
    summary:
      "Tax-free salary market across hospitality, logistics, finance, real estate, engineering, and cloud tech with employer-paid 2-year residency visas or 5-year Green Visas.",
    heroHighlight: "Zero personal income tax; employers legally cover work visa costs",
    averageSalaryMonthly: "€2,000 to €6,500 tax-free net / month",
    processingSpeedLabel: "2 to 5 weeks after contract offer",
    languageRequirements: "Fluent business English essential; French or Arabic advantageous",
    cvStandardNotes: "1-2 page international Gulf CV highlighting MOFAIC attested degree.",
    seoTitle: "Work in Dubai & UAE 2026 | Work Visa, Green Visa & Jobs",
    seoDescription:
      "Dubai & Abu Dhabi careers in 2026: 2-year employer-paid work visa, 5-year Green Visa income criteria, MOFAIC attestation, and tax-free pay.",
  },
  gabon: {
    name: "Gabon",
    summary:
      "Resource and infrastructure hub (Libreville, Owendo Port, Port-Gentil) recruiting across forestry, mining, rail logistics, energy, construction, and telecom.",
    heroHighlight: "Major port, rail, and industrial expansion projects hiring locally",
    averageSalaryMonthly: "350,000 to 2,200,000 XAF / month",
    processingSpeedLabel: "Local hiring in 2 to 6 weeks",
    languageRequirements: "Fluent French; English valued in multinational teams",
    cvStandardNotes: "A4 CEMAC CV detailing technical licenses, field safety certs, and references.",
    seoTitle: "Jobs in Gabon 2026 | Libreville, Owendo Port & Multinationals",
    seoDescription:
      "Explore local roles in Libreville, Owendo, and Port-Gentil, industrial expansion updates, and Gabonese passport visa-free destinations.",
  },
  "cote-divoire": {
    name: "Ivory Coast",
    summary:
      "West African regional growth engine hosting regional HQs, data centers, agribusiness, civil engineering, and banking careers in Abidjan.",
    heroHighlight: "Regional corporate HQ magnet attracting global multinational expansions",
    averageSalaryMonthly: "300,000 to 1,900,000 XAF / month",
    processingSpeedLabel: "Local hiring in 2 to 5 weeks",
    languageRequirements: "French fluent; business English valued at regional HQs",
    cvStandardNotes: "Structured A4 CV featuring quantified KPIs, degrees, and notice period.",
    seoTitle: "Jobs in Ivory Coast 2026 | Abidjan Careers & Multinationals",
    seoDescription:
      "Browse Abidjan corporate and industrial jobs, major multinational projects, and ECOWAS passport mobility insights.",
  },
  senegal: {
    name: "Senegal",
    summary:
      "Growing West African hub for energy, pharmaceuticals, digital services, and industrial parks around Dakar and Diamniadio.",
    heroHighlight: "New industrial hubs in Diamniadio and expanding energy/service corridors",
    averageSalaryMonthly: "280,000 to 1,700,000 XAF / month",
    processingSpeedLabel: "Local hiring in 2 to 6 weeks",
    languageRequirements: "French fluent; English beneficial in energy and tech",
    cvStandardNotes: "Concise A4 resume spotlighting vocational credentials and recent projects.",
    seoTitle: "Jobs in Senegal 2026 | Dakar, Diamniadio & Career Paths",
    seoDescription:
      "Discover Dakar and Diamniadio job hubs, expanding multinational employers, and Senegal passport visa-free travel.",
  },
  espagne: {
    name: "Spain",
    summary:
      "Fast-growing Southern European tech and corporate hub (Madrid, Barcelona, Valencia) offering the 3-year Digital Nomad Visa and EU Blue Card under the Startup Law (UGE-CE).",
    heroHighlight: "20-business-day fast-track decisions through Spain's UGE-CE unit",
    averageSalaryMonthly: "€2,300 to €5,200 gross / month",
    processingSpeedLabel: "20 business days (UGE-CE) + consular visa",
    languageRequirements: "Fluent business English (tech/global) or Spanish B1+",
    cvStandardNotes: "Clean A4 European resume detailing CEFR English/Spanish fluency.",
    seoTitle: "Work in Spain 2026 | EU Blue Card, Digital Nomad Visa & Jobs",
    seoDescription:
      "Official 2026 Spain work visa guide: UGE-CE EU Blue Card and Digital Nomad Visa in 20 days, consular fees, Madrid/Barcelona pay, and live openings.",
  },
  "pays-bas": {
    name: "Netherlands",
    summary:
      "English-friendly European tech, logistics, and fintech powerhouse (Amsterdam, Rotterdam, Eindhoven) hiring via IND Recognized Sponsors (Highly Skilled Migrant / Kennismigrant).",
    heroHighlight: "2 to 4 week IND permit approval with zero Dutch language exam required",
    averageSalaryMonthly: "€3,500 to €6,800 gross / month",
    processingSpeedLabel: "2 to 4 weeks via IND Recognized Sponsor",
    languageRequirements: "Fluent English (B2/C1); Dutch not required for permit issuance",
    cvStandardNotes: "Concise English A4 results-driven CV tailored for IND sponsor portals.",
    seoTitle: "Work in Netherlands 2026 | Kennismigrant Visa, IND & English Jobs",
    seoDescription:
      "Official Netherlands 2026 immigration guide: IND Highly Skilled Migrant (Kennismigrant) fast track, salary thresholds, sponsors, and English jobs.",
  },
  irlande: {
    name: "Ireland",
    summary:
      "English-speaking EU headquarters for global technology, biopharma, and finance in Dublin anchored by the 2-year Critical Skills Employment Permit leading to Stamp 4 PR.",
    heroHighlight: "English-speaking EU hub granting unrestricted Stamp 4 after 21 months",
    averageSalaryMonthly: "€3,600 to €7,200 gross / month",
    processingSpeedLabel: "3 to 6 weeks (DETE) + visa",
    languageRequirements: "Fluent business English required",
    cvStandardNotes: "No-photo 2-page Irish A4 CV in English aligned with Critical Skills roles.",
    seoTitle: "Work in Ireland 2026 | Critical Skills Permit & Dublin Jobs",
    seoDescription:
      "Ireland Critical Skills Employment Permit 2026 guide: labor market test waiver, Stamp 4 path in 21 months, DETE fees, and Dublin openings.",
  },
  suisse: {
    name: "Switzerland",
    summary:
      "Premier French and German-speaking European corridor (Geneva, Lausanne, Zurich, Basel) offering top global compensation in pharma, quality, finance, and engineering.",
    heroHighlight: "Top global salaries across Lake Geneva (Romandy) and Zurich hubs",
    averageSalaryMonthly: "CHF 6,200 to 11,500 gross / month",
    processingSpeedLabel: "6 to 12 weeks (Cantonal & SEM review)",
    languageRequirements: "French (Geneva/Lausanne) or English / German (Zurich/Basel)",
    cvStandardNotes: "Structured Swiss A4 CV with strict reverse chronology and certifications.",
    seoTitle: "Work in Switzerland 2026 | Work Permit B, SEM Rules & Geneva Jobs",
    seoDescription:
      "Switzerland Work Permit B 2026 guide: cantonal & SEM approval steps, Geneva and Zurich salaries, Swiss CV rules, and live openings.",
  },
  belgique: {
    name: "Belgium",
    summary:
      "French and English-friendly EU capital corridor (Brussels, Wallonia, Flanders) recruiting qualified finance, audit, IT, and engineering talent under the Single Permit.",
    heroHighlight: "French-speaking Brussels hub with streamlined EU Blue Card pathways",
    averageSalaryMonthly: "€2,900 to €5,600 gross / month",
    processingSpeedLabel: "6 to 12 weeks (Regional Single Permit)",
    languageRequirements: "French (Brussels/Wallonia) and/or English or Dutch",
    cvStandardNotes: "Bilingual A4 Belgian CV stating CEFR French, English, and Dutch levels.",
    seoTitle: "Work in Belgium 2026 | Single Permit, EU Blue Card & Brussels Jobs",
    seoDescription:
      "Official Belgium 2026 work guide: Single Permit & EU Blue Card rules, federal administrative fees, timelines, and Brussels job openings.",
  },
  luxembourg: {
    name: "Luxembourg",
    summary:
      "High-compensation French and English-speaking European financial, fund compliance, and cloud center offering expedited EU Blue Cards without ADEM waiting periods.",
    heroHighlight: "Work in French & English across Europe's leading investment fund hub",
    averageSalaryMonthly: "€4,200 to €8,400 gross / month",
    processingSpeedLabel: "4 to 10 weeks (Ministry / ADEM)",
    languageRequirements: "Fluent French and/or English",
    cvStandardNotes: "Executive multilingual A4 CV spotlighting Master's degrees and compliance/IT certs.",
    seoTitle: "Work in Luxembourg 2026 | EU Blue Card & Bilingual Jobs",
    seoDescription:
      "Luxembourg 2026 immigration & career guide: EU Blue Card ADEM exemption, Guichet.lu steps, government fees, and finance/IT jobs.",
  },
};

type ProgramTranslation = Partial<
  Pick<
    ImmigrationProgramRecord,
    | "name"
    | "category"
    | "shortSummary"
    | "eligibilityCriteria"
    | "requiredDocuments"
    | "estimatedCostLabel"
    | "processingTimeLabel"
    | "steps"
    | "faq"
    | "seoTitle"
    | "seoDescription"
  >
>;

const PROGRAM_EN_OVERRIDES: Record<string, ProgramTranslation> = {
  "canada-entree-express": {
    name: "Express Entry (Federal Skilled Worker)",
    category: "Express Entry",
    shortSummary:
      "Federal points-based system leading directly to Canadian Permanent Residency within 6 months after an Invitation to Apply (ITA).",
    eligibilityCriteria: [
      "At least 1 year of continuous full-time skilled work experience (NOC TEER 0, 1, 2, or 3).",
      "Valid official language test (IELTS / CELPIP or TEF / TCF Canada CLB 7 minimum recommended).",
      "Educational Credential Assessment (ECA via WES, ICES, or IQAS) for non-Canadian degrees.",
      "2026 proof of settlement funds: CAD $15,263 for 1 applicant (waived with a valid job offer or CEC).",
    ],
    requiredDocuments: [
      "Valid passport (at least 6 months validity)",
      "Official IELTS/CELPIP and/or TEF/TCF test results",
      "WES Educational Credential Assessment report",
      "Detailed employer reference letters (duties, weekly hours, salary)",
      "Police clearance certificates & IRCC panel medical exam",
    ],
    estimatedCostLabel: "CAD $1,525 PR fee + CAD $85 biometrics (~€1,100 + language/ECA)",
    processingTimeLabel: "5 to 7 months after complete submission",
    steps: [
      {
        stepNumber: 1,
        title: "Pass approved language exams (IELTS / TEF Canada)",
        description:
          "Score CLB 7+ across all four abilities. Bilingual English + French scores unlock up to 50 extra CRS bonus points and French-category draws.",
        tip: "Adding even moderate French scores alongside IELTS boosts your CRS score substantially.",
        estimatedDays: 30,
      },
      {
        stepNumber: 2,
        title: "Obtain Educational Credential Assessment (WES)",
        description:
          "Submit university transcripts and degree certificates to WES to verify Canadian equivalency prior to entering the pool.",
        tip: "Ask your university registrar to transmit transcripts electronically to save up to 3 weeks.",
        estimatedDays: 35,
        templateTitle: "University Transcript Verification Request Template",
        templateContent:
          "Subject: Official Transcript Dispatch for WES Credential Assessment Ref #[WES_REF]\n\nDear Registrar,\n\nFor my official Canadian immigration application, kindly verify and transmit my academic transcript and degree certificate quoting WES Reference #[WES_REF]. Please let me know of any applicable administrative fees.",
      },
      {
        stepNumber: 3,
        title: "Submit Express Entry profile into the IRCC pool",
        description:
          "Enter your exact CRS details with the precise NOC 2021 TEER occupation code matching your reference letters.",
        tip: "Verify that your employer reference duties match at least 70% of the lead statement and main duties of your chosen NOC code.",
        estimatedDays: 3,
      },
      {
        stepNumber: 4,
        title: "Compile employer letters and liquid proof of funds",
        description:
          "Once an Invitation to Apply (ITA) arrives, you have 60 calendar days to upload all verified supporting documents.",
        tip: "Every employment letter must be on official company letterhead specifying exact dates, hours/week, annual salary, and daily duties.",
        estimatedDays: 25,
        templateTitle: "IRCC-Compliant Employment Reference Letter Template",
        templateContent:
          "OFFICIAL EMPLOYMENT VERIFICATION LETTER\n\nTo Whom It May Concern,\n\nI certify that [Your Name] was employed as [Job Title] from [Start Date] to [End Date] on a full-time basis (40 hours/week) earning an annual gross salary of [Amount].\n\nCore responsibilities:\n- [Duty aligned with NOC TEER]\n- [Duty 2]\n- [Duty 3]",
      },
      {
        stepNumber: 5,
        title: "Medical exam, biometrics, and eCOPR confirmation",
        description:
          "Complete your IRCC panel physician exam, attend biometrics collection, and receive permanent residence confirmation.",
        tip: "Keep fee receipts and biometrics confirmation letters bundled clearly in your e-application.",
        estimatedDays: 60,
      },
    ],
    faq: [
      {
        question: "Do I need a Canadian job offer for Express Entry?",
        answer:
          "No. Candidates with strong language scores (CLB 7-9+), a Bachelor's or Master's degree, and 3+ years of skilled work experience regularly receive ITAs through category-based draws without a prior job offer.",
      },
      {
        question: "How much proof of funds does IRCC require in 2026?",
        answer:
          "In 2026, IRCC requires CAD $15,263 in accessible liquid funds for a single applicant without a valid job offer or Canadian Experience Class eligibility (or CAD $28,362 for a family of four).",
      },
    ],
    seoTitle: "Canada Express Entry 2026 | CRS Criteria, Costs & Proof of Funds",
    seoDescription:
      "Complete 2026 Canada Express Entry guide: official CAD $15,263 proof of funds, federal fees, WES & IELTS/TEF steps, and templates.",
  },
  "canada-contrat-travail-eimt": {
    name: "Employer Work Permit (LMIA & Francophone Mobility C16)",
    category: "Employer Work Permit",
    shortSummary:
      "Secure a Canadian employer-specific work permit via LMIA approval or the LMIA-exempt Francophone Mobility stream outside Quebec.",
    eligibilityCriteria: [
      "Written full-time job offer from an active Canadian employer.",
      "For Francophone Mobility (outside Quebec): NCLC 5+ French speaking/listening exempts the employer from LMIA.",
      "Documented skills and experience matching the NOC job requirements.",
    ],
    requiredDocuments: [
      "Signed job contract & IRCC Employer Portal offer number",
      "Approved LMIA or Francophone Mobility C16 exemption code",
      "Canadian no-photo ATS resume",
      "Past work reference letters and pay stubs",
    ],
    estimatedCostLabel: "CAD $155 permit + CAD $85 biometrics (~€165)",
    processingTimeLabel: "6 to 14 weeks",
    steps: [
      {
        stepNumber: 1,
        title: "Format your resume to Canadian ATS rules",
        description: "Remove photos, birth dates, and marital details, and mirror NOC 2021 TEER keywords.",
        tip: "Use Nichot Resume Studio in Canada mode for recruiters in Ottawa, Toronto, or Moncton.",
        estimatedDays: 3,
      },
      {
        stepNumber: 2,
        title: "Target employers eligible for LMIA-exempt Francophone Mobility",
        description:
          "Apply across New Brunswick, Ontario, Alberta, and BC where employers save weeks and skip the $1,000 LMIA fee for French speakers.",
        tip: "Mention your eligibility under exemption code C16 right in your opening email paragraph.",
        estimatedDays: 30,
        templateTitle: "Canadian Recruiter Outreach Email (C16 Exemption)",
        templateContent:
          "Hello [Recruiter Name],\n\nYour opening for [Job Title] aligns closely with my [X] years of industry experience. As a qualified French speaker, I qualify for Canada's LMIA-exempt Francophone Mobility program (Code C16), eliminating the standard LMIA process and cutting hiring timelines.\n\nPlease find my Canadian-format resume attached.",
      },
      {
        stepNumber: 3,
        title: "Obtain Offer Number from IRCC Employer Portal",
        description: "Your employer submits the CAD $230 compliance fee and shares the A-prefixed Offer of Employment number.",
        tip: "Always confirm corporate registration on federal/provincial registries before submitting sensitive records.",
        estimatedDays: 10,
      },
      {
        stepNumber: 4,
        title: "Submit work permit file and biometrics",
        description: "File online via IRCC secure account and visit your local VAC for biometric capture.",
        tip: "Attach a clear cover letter summarizing role duties and past qualifications.",
        estimatedDays: 45,
      },
    ],
    faq: [
      {
        question: "Can I obtain a Canadian work permit without paying thousands to an agency?",
        answer:
          "Yes. Official Canadian work permit and biometrics government fees total CAD $240 (~€165). Legitimate employers never charge candidates for a job contract.",
      },
    ],
    seoTitle: "Canada Work Permit & Francophone Mobility 2026 | LMIA Steps",
    seoDescription:
      "How to secure a Canadian employer work permit with LMIA or Code C16 exemption in 2026: real CAD $240 official fees and outreach templates.",
  },
  "canada-arrima-quebec": {
    name: "Quebec Skilled Worker Program (Arrima Portal & CSQ)",
    category: "Provincial Program",
    shortSummary:
      "Quebec's points selection system (PSTQ) via the free Arrima portal leading to a Quebec Selection Certificate (CSQ) and Federal PR.",
    eligibilityCriteria: [
      "Spoken French proficiency level 7+ on the Quebec scale.",
      "Verified degree and skilled experience in a priority Quebec occupation.",
      "Active Expression of Interest profile in Arrima (MIFI).",
    ],
    requiredDocuments: [
      "TEF / TCF Quebec or DALF test score",
      "Certified diplomas and transcripts",
      "Work certificates & social security proof",
      "Signed financial self-sufficiency contract",
    ],
    estimatedCostLabel: "CAD $895+ MIFI CSQ fee + federal PR fees",
    processingTimeLabel: "6 months for CSQ followed by federal stage",
    steps: [
      {
        stepNumber: 1,
        title: "Complete TEF Quebec or TCF Quebec",
        description: "Maximize listening and speaking scores, which hold the heaviest weight in Quebec selection.",
        tip: "High French oral proficiency significantly boosts Arrima invitation chances.",
        estimatedDays: 30,
      },
      {
        stepNumber: 2,
        title: "Submit free Expression of Interest on Arrima",
        description: "Submitting an Arrima profile is free and remains active for 12 months.",
        tip: "Update your profile immediately whenever you gain a new experience year or job offer.",
        estimatedDays: 2,
      },
      {
        stepNumber: 3,
        title: "Apply for CSQ once invited",
        description: "Pay MIFI processing fees and upload verified documents online.",
        tip: "Complete the mandatory Quebec values attestation within 60 days of submission.",
        estimatedDays: 45,
      },
    ],
    faq: [
      {
        question: "Does it cost money to register on Arrima Quebec?",
        answer:
          "No. Creating and maintaining your Expression of Interest profile on Arrima is 100% free. Government fees only apply once you receive an official CSQ invitation.",
      },
    ],
    seoTitle: "Quebec Arrima Immigration 2026 | CSQ Process, Costs & Steps",
    seoDescription:
      "Official guide to Quebec Arrima immigration in 2026: language scores, CSQ fees, timeline, and federal transition.",
  },
  "lituanie-permis-travail-migris": {
    name: "Lithuania National Work Permit & EU Blue Card (MIGRIS)",
    category: "Employer Work Permit",
    shortSummary:
      "Streamlined digital residency and work permit portal (MIGRIS) for IT, engineering, manufacturing, construction, and logistics talent.",
    eligibilityCriteria: [
      "Binding work contract or job offer from a Lithuanian-registered employer.",
      "University degree or 1-3 years verifiable experience in the role.",
      "For EU Blue Card: gross salary meeting the 1.2x or 1.5x national average salary floor.",
    ],
    requiredDocuments: [
      "MIGRIS Electronic Mediation Letter number issued by employer",
      "Valid passport",
      "Apostilled / legalized criminal background certificate",
      "Degree and employment verification letters",
    ],
    estimatedCostLabel: "€220 standard (up to 90 days) / €440 urgent processing",
    processingTimeLabel: "15 to 45 days via MIGRIS",
    steps: [
      {
        stepNumber: 1,
        title: "Prepare a Lithuania Europass CV and apply directly",
        description: "Target licensed employers across Vilnius, Kaunas, and Klaipeda in IT, logistics, and manufacturing.",
        tip: "Highlight your CEFR English level (B1/B2+) right near the top.",
        estimatedDays: 14,
      },
      {
        stepNumber: 2,
        title: "Receive Employer Mediation Code on MIGRIS",
        description: "Your employer submits the electronic mediation letter on migracija.lt and shares the tracking code.",
        tip: "Verify your mediation number directly via the public MIGRIS status portal.",
        estimatedDays: 7,
      },
      {
        stepNumber: 3,
        title: "File TRP application online and complete biometrics",
        description: "Submit your Temporary Residence Permit application online and bring legalized originals to VFS or an external center.",
        tip: "Confirm updated 2026 MIGRIS fees (€220 standard / €440 urgent) before payment.",
        estimatedDays: 30,
      },
    ],
    faq: [
      {
        question: "Do I need to speak Lithuanian to qualify for a Lithuania work permit?",
        answer:
          "No. Across IT, engineering, manufacturing, and international transport, professional English is widely accepted for initial MIGRIS work permits and EU Blue Cards.",
      },
    ],
    seoTitle: "Lithuania Work Permit MIGRIS 2026 | Fees (€220/€440) & Steps",
    seoDescription:
      "Updated 2026 Lithuania MIGRIS work permit and EU Blue Card guide: mediation code, €220/€440 state fees, documents, and timelines.",
  },
  "france-passeport-talent": {
    name: "France Talent Passport (Salarié Qualifié & EU Blue Card)",
    category: "EU Blue Card / Talent",
    shortSummary:
      "Multi-year 4-year French residence permit exempt from prior DREETS work authorization for qualified Master's graduates and specialists.",
    eligibilityCriteria: [
      "French employment contract longer than 3 months (or 12 months for EU Blue Card).",
      "Master's degree (or 5 years senior experience for EU Blue Card).",
      "2026 gross annual salary threshold: at least €39,582 gross/year for Talent Skilled Employee.",
    ],
    requiredDocuments: [
      "Detailed signed job contract or formal job offer",
      "Master's degree or 5-year senior work evidence",
      "Passport & accommodation proof",
      "Submitted France-Visas application receipt",
    ],
    estimatedCostLabel: "€99 long-stay visa + €225 OFII tax stamp on permit issuance",
    processingTimeLabel: "3 to 8 weeks",
    steps: [
      {
        stepNumber: 1,
        title: "Verify salary threshold (€39,582+) and degree eligibility",
        description: "Confirm your job offer satisfies the 2026 legal salary floor and 3-month minimum contract rule.",
        tip: "Remind employers that Talent Passport avoids standard DREETS work-permit delays.",
        estimatedDays: 3,
      },
      {
        stepNumber: 2,
        title: "Submit your application on France-Visas",
        description: "Choose 'Talent Passport' category and print the official checklist for your local center.",
        tip: "Include a concise summary table proving the offered salary meets the 2026 threshold.",
        estimatedDays: 5,
      },
      {
        stepNumber: 3,
        title: "Biometrics appointment & ANEF online card request",
        description: "Attend TLScontact/VFS appointment and complete your 4-year card validation via ANEF upon landing.",
        tip: "Your accompanying spouse automatically receives a Talent Family permit authorizing full work rights.",
        estimatedDays: 45,
      },
    ],
    faq: [
      {
        question: "How does the Talent Passport differ from a standard French work visa?",
        answer:
          "Employers skip the separate DREETS work authorization procedure, permits last up to 4 years, and spouses receive open work authorization in France.",
      },
    ],
    seoTitle: "France Talent Passport 2026 | €39,582 Threshold & Visa Steps",
    seoDescription:
      "Official 2026 France Talent Passport and EU Blue Card guide: €39,582 salary floor, €99 visa + €225 OFII fees, France-Visas and ANEF steps.",
  },
  "allemagne-chancenkarte": {
    name: "Germany Opportunity Card (Chancenkarte Job-Seeker Visa)",
    category: "EU Blue Card / Talent",
    shortSummary:
      "1-year residence visa allowing non-EU skilled workers to enter Germany without a prior contract and work up to 20h/week while interviewing.",
    eligibilityCriteria: [
      "University degree (2+ years) or vocational qualification recognized via Anabin/ZAB.",
      "Language: German A1 OR English B2 minimum.",
      "6-point eligibility score (or full recognition) + €1,091/month (€13,092/year) 2026 financial proof.",
    ],
    requiredDocuments: [
      "Diploma + Anabin printout or ZAB Statement of Comparability",
      "English B2 or German A1/B1 language certificate",
      "Blocked account (Sperrkonto €13,092 for 2026) or sponsor commitment",
      "German-style Lebenslauf CV",
    ],
    estimatedCostLabel: "€75 visa fee (+ €1,091/month / €13,092/year blocked account)",
    processingTimeLabel: "4 to 10 weeks",
    steps: [
      {
        stepNumber: 1,
        title: "Verify university status on Anabin or via ZAB",
        description: "Confirm your degree matches German H+ university standards or request a ZAB evaluation.",
        tip: "Direct recognition bypasses the points test automatically.",
        estimatedDays: 21,
      },
      {
        stepNumber: 2,
        title: "Fund the 2026 Sperrkonto (€13,092) & apply online",
        description: "Set up your blocked bank account (€1,091/month) or formal German guarantee and book your consular slot.",
        tip: "A valid German part-time offer (up to 20h/week) can reduce the required blocked amount.",
        estimatedDays: 20,
      },
    ],
    faq: [
      {
        question: "Can I convert the Chancenkarte to an EU Blue Card inside Germany?",
        answer:
          "Yes. As soon as you sign a qualifying full-time job contract, you convert directly at the local Ausländerbehörde without returning home.",
      },
    ],
    seoTitle: "Germany Chancenkarte 2026 | €1,091/Month Rule, Points & Steps",
    seoDescription:
      "Germany Opportunity Card 2026 guide: updated €1,091/month (€13,092/year) blocked account, 6-point check, Anabin degree tool, and 20h work rights.",
  },
  "chine-visa-z-permis-travail": {
    name: "China Z-Visa & Foreigner Work Permit (Category A/B)",
    category: "Specialist Visa",
    shortSummary:
      "Mandatory legal employment visa for engineering, international education, trade, and technology roles across China.",
    eligibilityCriteria: [
      "Clean apostilled criminal background check (within 6 months).",
      "Bachelor's degree plus 2+ years post-graduation work experience (or 60+ Category B points).",
      "Work Permit Notification Letter issued by the Chinese employer.",
    ],
    requiredDocuments: [
      "SAFEA Work Permit Notification Letter",
      "Apostilled Bachelor's or Master's degree",
      "Apostilled criminal clearance certificate",
      "Standard immigration medical check",
    ],
    estimatedCostLabel: "€120 to €220 (consular visa + apostilles)",
    processingTimeLabel: "4 to 8 weeks",
    steps: [
      {
        stepNumber: 1,
        title: "Apostille your degree and criminal record certificate",
        description: "China participates in the Hague Apostille Convention, simplifying document authentication.",
        tip: "Make sure employment reference letters clearly fall after your graduation date.",
        estimatedDays: 20,
      },
      {
        stepNumber: 2,
        title: "Receive Notification Letter and enter on Z-Visa",
        description: "Your employer files scanned credentials on China's official work-permit portal and obtains approval in 10-15 working days.",
        tip: "Never enter China on a tourist or M-business visa to start paid work.",
        estimatedDays: 15,
      },
    ],
    faq: [
      {
        question: "How is China Z-Visa Category B calculated?",
        answer:
          "Points combine annual salary, degree level, post-graduate experience, age, Mandarin HSK score, and work location. 60 points qualify for Category B.",
      },
    ],
    seoTitle: "China Z-Visa 2026 | Category B Points, Apostille & Steps",
    seoDescription:
      "Complete China Z-Visa 2026 process: Notification Letter, Hague Apostille rules, 60-point scoring, and verified employer roles.",
  },
  "russie-specialiste-hqs-vks": {
    name: "Russia Highly Qualified Specialist Permit (HQS)",
    category: "Specialist Visa",
    shortSummary:
      "Quota-exempt work permit and 3-year residency track designed for engineering, IT, healthcare, logistics, and executive roles.",
    eligibilityCriteria: [
      "Signed HQS employment contract meeting Russia's statutory salary minimum.",
      "Proven expertise in engineering, IT, industrial operations, finance, or logistics.",
      "Clean entry eligibility and medical clearance.",
    ],
    requiredDocuments: [
      "Signed HQS employment contract",
      "Official MVD invitation issued by employer",
      "Passport valid 3+ years",
      "Notarized Russian degree translations",
    ],
    estimatedCostLabel: "€150 to €280 (visa + notarized translations)",
    processingTimeLabel: "14 to 30 business days",
    steps: [
      {
        stepNumber: 1,
        title: "Sign HQS contract and trigger employer MVD filing",
        description: "Your employer submits the quota-exempt HQS package with Russia's Ministry of Internal Affairs.",
        tip: "Verify private medical insurance coverage starts on Day 1 in your contract.",
        estimatedDays: 14,
      },
      {
        stepNumber: 2,
        title: "Collect consular HQS visa and complete biometrics",
        description: "Upon arrival, complete medical clearance, migration registration within 7 business days, and receive your HQS card.",
        tip: "HQS status also streamlines family sponsorship and favorable tax residency rules.",
        estimatedDays: 15,
      },
    ],
    faq: [
      {
        question: "Why choose HQS over a standard quota work permit in Russia?",
        answer:
          "Standard permits are restricted by regional quotas and language/history tests, whereas HQS is quota-exempt, processed within weeks, and valid up to 3 years.",
      },
    ],
    seoTitle: "Russia Work Visa 2026 | HQS Quota-Exempt Permit Guide",
    seoDescription:
      "Official 2026 guide to Russia's Highly Qualified Specialist (HQS) work permit: MVD process, quota exemption, and 3-year validity.",
  },
  "australie-skills-in-demand-482": {
    name: "Australia Skills in Demand Visa (Subclass 482) & PR 186",
    category: "Employer Work Permit",
    shortSummary:
      "Up to 4-year employer-sponsored work visa across skilled trades, engineering, healthcare, and tech with a 2-year path to Subclass 186 PR.",
    eligibilityCriteria: [
      "Nomination by an approved Australian Standard Business Sponsor.",
      "1 to 2 years relevant occupation experience.",
      "Certified English proficiency (IELTS 5.0+ per band or equivalent PTE Academic).",
    ],
    requiredDocuments: [
      "Approved employer nomination reference",
      "Valid passport & police clearance",
      "IELTS or PTE Academic score report",
      "Qualifications, work evidence & skills assessment if applicable",
    ],
    estimatedCostLabel: "AUD $3,115 (~€1,920) primary government visa fee",
    processingTimeLabel: "4 to 10 weeks",
    steps: [
      {
        stepNumber: 1,
        title: "Pass IELTS or PTE Academic English exam",
        description: "Aim for at least IELTS 5.0 (or 6.0+ to maximize sponsor competitiveness).",
        tip: "PTE Academic often delivers verified digital scores within 48 hours.",
        estimatedDays: 25,
      },
      {
        stepNumber: 2,
        title: "Apply to approved Australian Business Sponsors",
        description: "Use a no-photo Australia CV showcasing ANZSCO occupation alignment and technical licenses.",
        tip: "Western Australia and Queensland actively sponsor trades, engineers, and nurses.",
        estimatedDays: 30,
      },
      {
        stepNumber: 3,
        title: "Link employer nomination and file via ImmiAccount",
        description: "Submit medical exams, police records, and OVHC health insurance online.",
        tip: "Prepare Overseas Visitor Health Cover before lodging your ImmiAccount file.",
        estimatedDays: 35,
      },
    ],
    faq: [
      {
        question: "Does the Subclass 482 visa lead to Australian Permanent Residency?",
        answer:
          "Yes. After working for 2 years in Australia under Subclass 482, workers qualify to transition to Subclass 186 Permanent Residency.",
      },
    ],
    seoTitle: "Australia 482 Work Visa 2026 | Skills in Demand Costs & PR",
    seoDescription:
      "Australia Skills in Demand (482) 2026 guide: AUD $3,115 fee, IELTS/PTE benchmarks, approved sponsors, and 2-year PR 186 pathway.",
  },
  "royaume-uni-skilled-worker": {
    name: "UK Skilled Worker Visa & Health and Care Route",
    category: "Employer Work Permit",
    shortSummary:
      "3-to-5-year UK work visa backed by a licensed UK sponsor's Certificate of Sponsorship (CoS), leading to ILR settlement after 5 years.",
    eligibilityCriteria: [
      "Job offer from an organization listed on GOV.UK Register of Licensed Sponsors.",
      "Electronic Certificate of Sponsorship (CoS) matching eligible SOC occupation thresholds.",
      "English B1 (IELTS for UKVI 4.0+ or Ecctis-verified degree taught in English).",
    ],
    requiredDocuments: [
      "Certificate of Sponsorship (CoS) reference number",
      "IELTS for UKVI / Ecctis degree statement",
      "£1,270 maintenance funds (unless sponsor certifies maintenance on CoS)",
      "Criminal record & TB certificate where required",
    ],
    estimatedCostLabel: "£719 to £1,500+ visa fee + IHS (£1,035/yr, Health & Care exempt)",
    processingTimeLabel: "3 weeks after biometric submission",
    steps: [
      {
        stepNumber: 1,
        title: "Take IELTS for UKVI & target GOV.UK licensed sponsors",
        description: "Confirm your employer holds an active sponsor license before investing time in late-stage applications.",
        tip: "The Health & Care Worker track carries reduced fees and full exemption from the Immigration Health Surcharge.",
        estimatedDays: 21,
      },
      {
        stepNumber: 2,
        title: "Enter your CoS number and apply on GOV.UK",
        description: "Complete your online Skilled Worker form and schedule TLScontact/VFS biometrics.",
        tip: "Ask your sponsor to tick 'Maintenance Certified' on the CoS so you need not show £1,270 savings.",
        estimatedDays: 21,
      },
    ],
    faq: [
      {
        question: "Can my spouse and children join me on a UK Skilled Worker Visa?",
        answer:
          "Yes, for most eligible skilled occupations outside restricted care-worker categories; dependent spouses receive full permission to work in the UK.",
      },
    ],
    seoTitle: "UK Skilled Worker Visa 2026 | CoS, Fees & Sponsor Rules",
    seoDescription:
      "Complete UK Skilled Worker Visa guide: licensed sponsor check, CoS steps, IELTS UKVI, IHS surcharge, and Health & Care exemptions.",
  },
  "portugal-visa-recherche-emploi": {
    name: "Portugal Job Seeker Visa & D3 Highly Qualified Visa",
    category: "EU Blue Card / Talent",
    shortSummary:
      "Enter Portugal legally for 120 days (extendable 60 days) to interview locally, sign an employment contract, and convert to an AIMA permit.",
    eligibilityCriteria: [
      "Pre-registration expression of interest filed online with IEFP Portugal.",
      "Financial means equal to 3x Portuguese minimum wage (~€2,610) or local term of responsibility.",
      "Confirmed return flight reservation for the initial job-search stay.",
    ],
    requiredDocuments: [
      "Valid passport + Schengen travel insurance",
      "IEFP online confirmation receipt",
      "Apostilled criminal record certificate",
      "Bank statement proving €2,610+ savings",
    ],
    estimatedCostLabel: "€90 consular visa fee + document apostilles (~€250 total)",
    processingTimeLabel: "30 to 60 days",
    steps: [
      {
        stepNumber: 1,
        title: "Register your profile on Portugal IEFP portal",
        description: "Submit your occupation details on IEFP before your consular or VFS appointment.",
        tip: "Print the IEFP declaration receipt PDF as consular centers treat it as mandatory.",
        estimatedDays: 3,
      },
      {
        stepNumber: 2,
        title: "File consular visa & secure your NIF tax number on arrival",
        description: "Obtain your Portuguese NIF in week 1 so you can sign any local contract immediately.",
        tip: "Hospitality, logistics, and construction recruit year-round in Lisbon, Porto, and Algarve.",
        estimatedDays: 45,
      },
    ],
    faq: [
      {
        question: "What happens as soon as I sign a job contract in Portugal during the 120 days?",
        answer:
          "You attend your scheduled AIMA residency appointment with your signed work contract to transition directly into a Portuguese residence card.",
      },
    ],
    seoTitle: "Portugal Job Seeker Visa 2026 | IEFP Steps, Funds & D3",
    seoDescription:
      "Portugal 120-day Job Seeker Visa & D3 permit guide: €2,610 financial threshold, IEFP expression of interest, and AIMA transition.",
  },
  "nouvelle-zelande-aewv": {
    name: "New Zealand Accredited Employer Work Visa (AEWV)",
    category: "Employer Work Permit",
    shortSummary:
      "Up to 5-year work visa backed by an INZ-accredited employer with accelerated residency options for Green List occupations.",
    eligibilityCriteria: [
      "Full-time job offer from an Immigration New Zealand accredited employer.",
      "Verified skills/experience matching the approved Job Check.",
      "Basic English proficiency (IELTS 4.0-5.0 depending on ANZSCO skill level).",
    ],
    requiredDocuments: [
      "Unique Job Token invitation link from employer",
      "Passport, police clearance & medical check",
      "Employment reference letters & payslips",
    ],
    estimatedCostLabel: "NZD $1,540 (~€870) official visa fee",
    processingTimeLabel: "4 to 8 weeks",
    steps: [
      {
        stepNumber: 1,
        title: "Check if your occupation is on the NZ Green List",
        description: "Identify whether your trade or degree qualifies for Tier 1 straight-to-residence.",
        tip: "Prepare payslips or tax records proving prior years in the exact occupation.",
        estimatedDays: 14,
      },
      {
        stepNumber: 2,
        title: "Accept Job Token and lodge online via Immigration NZ",
        description: "Complete your online application as soon as the employer issues your unique Job Check link.",
        tip: "Book an accredited Panel Physician early to avoid processing delays.",
        estimatedDays: 35,
      },
    ],
    faq: [
      {
        question: "Is an in-person embassy interview required for New Zealand AEWV?",
        answer:
          "In nearly all applications, the entire AEWV process is completed 100% digitally via the Immigration New Zealand portal.",
      },
    ],
    seoTitle: "New Zealand AEWV Visa 2026 | Green List & Official Costs",
    seoDescription:
      "Step-by-step New Zealand Accredited Employer Work Visa guide: NZD $1,540 fee, Job Token process, and Green List residency tracks.",
  },
  "emirats-visa-travail-green-visa": {
    name: "UAE Work Visa & 5-Year Green Visa (Dubai / Abu Dhabi)",
    category: "Specialist Visa",
    shortSummary:
      "Fast 2-year employer-sponsored Emirates ID (100% employer-funded by law) or self-sponsored 5-year Green Visa for skilled professionals.",
    eligibilityCriteria: [
      "Standard Employment Visa: signed offer with a UAE-registered company (employer pays all visa fees).",
      "5-Year Green Visa: Bachelor's degree + valid skilled contract or freelance income > AED 15,000/month.",
      "University degree legalized/attested by Ministry of Foreign Affairs & UAE Embassy (MOFAIC).",
    ],
    requiredDocuments: [
      "Valid passport (6+ months) + white-background headshot",
      "MOFAIC-attested degree certificate (for skilled job titles)",
      "Local UAE medical fitness exam (for Emirates ID)",
    ],
    estimatedCostLabel: "Paid 100% by employer (Self-sponsored Green Visa: ~€650)",
    processingTimeLabel: "10 to 25 days",
    steps: [
      {
        stepNumber: 1,
        title: "Attest your university degree before arrival",
        description: "To hold skilled visa job titles (Engineer, Specialist, Manager), attest your diploma with MOFAIC.",
        tip: "Skipping attestation may push employers to classify your role at a lower visa tier.",
        estimatedDays: 14,
      },
      {
        stepNumber: 2,
        title: "Enter on digital Entry Permit & complete Emirates ID",
        description: "Your employer issues the electronic Entry Permit; once in Dubai/Abu Dhabi, complete medical fitness & biometrics.",
        tip: "UAE labor law prohibits employers from charging recruitment or work visa fees to employees.",
        estimatedDays: 12,
      },
    ],
    faq: [
      {
        question: "Should an applicant pay agency fees for a Dubai work visa?",
        answer:
          "No. Under UAE labor law, employers must bear 100% of recruitment, work permit, and residency visa costs.",
      },
    ],
    seoTitle: "Dubai & UAE Work Visa 2026 | MOFAIC Attestation & Green Visa",
    seoDescription:
      "UAE work visa and 5-year Green Visa guide: employer fee rules, MOFAIC degree attestation, Emirates ID timeline, and tax-free careers.",
  },
  "usa-visa-h1b-eb3": {
    name: "USA Specialty Work Visa (H-1B / EB-3 & O-1)",
    category: "Specialist Visa",
    shortSummary:
      "Federal USCIS sponsorship pathways enabling qualified engineers, doctors, researchers, and managers to work legally in the United States.",
    eligibilityCriteria: [
      "Qualified job offer backed by a US employer filing an I-129 or PERM petition.",
      "Bachelor's degree (or 4-year foreign equivalency) aligned with the role.",
      "Consular DS-160 approval and embassy visa stamping.",
    ],
    requiredDocuments: [
      "USCIS I-797 Approval Notice (H-1B, L-1, or O-1)",
      "DS-160 confirmation and valid passport",
      "University degrees and US credential evaluation (if non-US)",
    ],
    estimatedCostLabel: "$205 DS-160 visa fee (~€190); employer pays I-129 USCIS filing fees",
    processingTimeLabel: "2 to 6 months (15 business days with Premium Processing)",
    steps: [
      {
        stepNumber: 1,
        title: "Target H-1B Cap-Exempt or E-Verify sponsors",
        description:
          "Universities, teaching hospitals, and non-profit research labs are exempt from the annual H-1B lottery and sponsor year-round.",
        tip: "Submit a strict 1-page no-photo US Letter ATS resume tailored to Greenhouse and Lever filters.",
        estimatedDays: 30,
      },
      {
        stepNumber: 2,
        title: "Employer LCA & I-129 filing followed by DS-160 interview",
        description:
          "Once USCIS approves Form I-797, schedule your embassy appointment with supporting academic records.",
        tip: "Clearly explain how your degree directly supports the technical duties of the sponsored role.",
        estimatedDays: 45,
      },
    ],
    faq: [
      {
        question: "Are all H-1B visas subject to the annual March lottery?",
        answer:
          "No. Cap-Exempt employers such as universities, teaching hospitals, and non-profit research institutes sponsor H-1B roles year-round without entering the lottery.",
      },
    ],
    seoTitle: "USA Work Visa 2026 | H-1B, Cap-Exempt Sponsors & EB-3",
    seoDescription:
      "Official US H-1B and EB-3 work visa guide: Cap-Exempt sponsors without lottery, DS-160 steps, and 1-page ATS resume standards.",
  },
  "espagne-carte-bleue-nomade": {
    name: "Spain EU Blue Card & Digital Nomad Visa (UGE-CE)",
    category: "Blue Card / Talent",
    shortSummary:
      "Fast-track 20-business-day authorization handled by Spain's UGE-CE unit for qualified local hires and international remote professionals.",
    eligibilityCriteria: [
      "Qualified EU Blue Card contract in Spain or eligible remote contract meeting UGE-CE thresholds.",
      "Higher education degree (3+ years) or 3+ years of documented equivalent experience.",
      "Clean apostilled criminal record and full private health insurance.",
    ],
    requiredDocuments: [
      "Valid passport + apostilled criminal record sworn-translated into Spanish",
      "Qualified employment contract or binding offer",
      "Private zero-deductible health insurance policy",
    ],
    estimatedCostLabel: "€80 consular visa + €73.26 NIE/TIE card fee (~€155)",
    processingTimeLabel: "20 business days (UGE-CE) + consular visa",
    steps: [
      {
        stepNumber: 1,
        title: "Apostille criminal record and arrange sworn Spanish translation",
        description:
          "Obtain your police clearance certificate, apostille it, and obtain an official sworn Spanish translation.",
        tip: "UGE-CE applies a statutory 20-business-day processing clock once your employer submits the file.",
        estimatedDays: 15,
      },
      {
        stepNumber: 2,
        title: "Collect visa D and complete TIE biometrics in Spain",
        description:
          "Pick up your consular D visa and register your TIE residence card upon arrival in Madrid or Barcelona.",
        tip: "Spouses and dependent family members receive automatic work authorization under UGE-CE permits.",
        estimatedDays: 25,
      },
    ],
    faq: [
      {
        question: "Is Spanish fluency mandatory for Spain's EU Blue Card or Digital Nomad Visa?",
        answer:
          "No. No Spanish exam is required for permit approval, and many engineering and tech teams in Madrid and Barcelona operate in English.",
      },
    ],
    seoTitle: "Spain Work Visa 2026 | EU Blue Card & Digital Nomad UGE-CE",
    seoDescription:
      "Complete 2026 Spain work permit guide: 20-day UGE-CE processing, EU Blue Card and Digital Nomad rules, fees, and open tech roles.",
  },
  "pays-bas-kennismigrant": {
    name: "Netherlands Highly Skilled Migrant Permit (Kennismigrant IND)",
    category: "Blue Card / Talent",
    shortSummary:
      "Fast 2 to 4 week IND sponsor permit with zero Dutch language exam required for engineering, IT, and finance talent.",
    eligibilityCriteria: [
      "Employment offer from an employer listed on the public IND Recognized Sponsor register.",
      "Salary meeting the annual IND statutory tier (or reduced under-30 tier).",
      "Valid passport and clean IND antecedents declaration.",
    ],
    requiredDocuments: [
      "Valid passport + signed IND Antecedents Certificate",
      "Employment contract with an IND Recognized Sponsor",
      "Apostilled civil documents if bringing family",
    ],
    estimatedCostLabel: "€405 official 2026 IND application fee (usually employer-paid)",
    processingTimeLabel: "2 to 4 weeks via TEV procedure",
    steps: [
      {
        stepNumber: 1,
        title: "Verify your employer on the public IND sponsor register",
        description:
          "Recognized Sponsors file the joint TEV entry visa and residence application directly with IND.",
        tip: "Check ind.nl to confirm sponsor status before interviewing to avoid slow labor market tests.",
        estimatedDays: 14,
      },
      {
        stepNumber: 2,
        title: "Collect MVV entry visa and register BSN municipal number",
        description:
          "Pick up your MVV sticker at the embassy, then collect your IND card and BSN tax number in the Netherlands.",
        tip: "Ask HR about eligibility for the 30% expat tax ruling when hired from abroad.",
        estimatedDays: 21,
      },
    ],
    faq: [
      {
        question: "Do I need to speak Dutch for the Kennismigrant permit?",
        answer:
          "No. Zero Dutch language test is required for initial approval or renewal, and English is widely used across Amsterdam, Eindhoven, and Rotterdam.",
      },
    ],
    seoTitle: "Netherlands Kennismigrant Visa 2026 | IND Fast Track & Jobs",
    seoDescription:
      "Official Netherlands 2026 Highly Skilled Migrant guide: 2-4 week IND approval, recognized sponsors, €405 fee, and English jobs.",
  },
  "irlande-critical-skills": {
    name: "Ireland Critical Skills Employment Permit (DETE)",
    category: "Employer Work Permit",
    shortSummary:
      "Priority 2-year work permit in English-speaking Ireland for IT, biopharma, engineering, and finance, unlocking Stamp 4 permanent rights after 21 months.",
    eligibilityCriteria: [
      "2-year job offer in an eligible Critical Skills occupation (or higher salary tier).",
      "Relevant degree or experience and fluent professional English.",
      "Online filing approval via DETE's EPOS portal.",
    ],
    requiredDocuments: [
      "Approved DETE Critical Skills Employment Permit",
      "Signed 2-year contract and degree certificates",
      "Valid passport and Irish D employment visa (if visa-required)",
    ],
    estimatedCostLabel: "€1,000 DETE permit (often employer-paid) + €300 IRP card",
    processingTimeLabel: "3 to 6 weeks (DETE) + visa",
    steps: [
      {
        stepNumber: 1,
        title: "Apply via DETE EPOS without a Labour Market Needs Test",
        description:
          "Critical Skills occupations skip local advertising delays, speeding employer sponsorship in Dublin and Cork.",
        tip: "Use a strict 2-page no-photo English CV detailing measurable systems or clinical results.",
        estimatedDays: 25,
      },
      {
        stepNumber: 2,
        title: "Long-Stay D Visa, IRP registration, and Stamp 4 after 21 months",
        description:
          "Complete IRP registration on arrival; after 21 months of employment, transition to Stamp 4 with full labor market freedom.",
        tip: "Spouses receive immediate open work permission under Stamp 1G.",
        estimatedDays: 30,
      },
    ],
    faq: [
      {
        question: "How quickly can Critical Skills holders work without an employer sponsor?",
        answer:
          "After 21 months on a Critical Skills Employment Permit, you qualify for Stamp 4 permission allowing unrestricted employment in Ireland.",
      },
    ],
    seoTitle: "Ireland Critical Skills Permit 2026 | DETE Rules & Dublin Jobs",
    seoDescription:
      "Ireland 2026 Critical Skills Employment Permit guide: zero labor test, Stamp 4 PR in 21 months, DETE costs, and Dublin careers.",
  },
  "suisse-permis-b": {
    name: "Switzerland Work & Residence Permit B (Canton / SEM)",
    category: "Specialist Visa",
    shortSummary:
      "Employment-backed Swiss Permit B approved jointly by cantonal labor authorities and the State Secretariat for Migration (SEM).",
    eligibilityCriteria: [
      "Signed Swiss employment contract demonstrating specialist or management qualifications.",
      "Salary aligned with Swiss cantonal and industry pay standards.",
      "Recognized university degree and specialized track record.",
    ],
    requiredDocuments: [
      "Signed Swiss employment contract + employer justification letter",
      "Reverse-chronology Swiss CV, degree copies, and prior work certificates",
      "Valid passport + criminal record extract",
    ],
    estimatedCostLabel: "CHF 90 D-visa + ~CHF 162 cantonal permit (~€260 total)",
    processingTimeLabel: "6 to 12 weeks (Cantonal office + SEM)",
    steps: [
      {
        stepNumber: 1,
        title: "Prepare Swiss-format CV and employment certificates",
        description:
          "Employers in Geneva, Lausanne, Zurich, and Basel expect complete work certificates and uninterrupted dates.",
        tip: "Highlight scarce regulatory, GMP quality, financial, or engineering skills to support cantonal approval.",
        estimatedDays: 14,
      },
      {
        stepNumber: 2,
        title: "Cantonal decision, federal SEM validation, and D-visa stamping",
        description:
          "Your employer files with the cantonal labor office; once SEM clears the quota decision, collect your D-visa.",
        tip: "Register your residential address with your Swiss commune within 14 days of arrival.",
        estimatedDays: 45,
      },
    ],
    faq: [
      {
        question: "Can non-EU specialists qualify for a Swiss Permit B?",
        answer:
          "Yes. Specialists, executives, and degree-qualified professionals qualify when an employer files the cantonal justification approved by SEM.",
      },
    ],
    seoTitle: "Switzerland Work Permit B 2026 | SEM Approval & Geneva Jobs",
    seoDescription:
      "Switzerland 2026 Permit B work visa guide: cantonal & SEM approval timeline, Geneva and Zurich salaries, Swiss CV rules, and jobs.",
  },
  "belgique-permis-unique": {
    name: "Belgium Single Permit & EU Blue Card",
    category: "Employer Work Permit",
    shortSummary:
      "Combined Belgian residence and work authorization (Brussels, Wallonia, Flanders) tailored for qualified professionals and shortage roles.",
    eligibilityCriteria: [
      "Employment contract with a Belgian employer meeting regional salary floors or shortage lists.",
      "Recognized degree and apostilled clean criminal record.",
      "Approved embassy medical certificate.",
    ],
    requiredDocuments: [
      "Federal Immigration Office fee payment receipt",
      "Apostilled police clearance + approved medical certificate",
      "Diplomas, signed contract, and valid passport",
    ],
    estimatedCostLabel: "€358 federal administrative fee + €180 D-visa (~€538)",
    processingTimeLabel: "6 to 12 weeks",
    steps: [
      {
        stepNumber: 1,
        title: "Pay federal fee and deliver legalized records to employer",
        description:
          "Your employer lodges the combined Single Permit application through the Working in Belgium portal.",
        tip: "Highly qualified and EU Blue Card categories are exempt from regional labor market testing.",
        estimatedDays: 14,
      },
      {
        stepNumber: 2,
        title: "Receive Annex 46/47, collect D-visa, and register municipally",
        description:
          "Once approved by both regional labor and federal IBZ offices, collect your D-visa and complete municipal registration.",
        tip: "Start criminal record apostille early so medical and police documents do not expire mid-filing.",
        estimatedDays: 45,
      },
    ],
    faq: [
      {
        question: "How long does a Belgian Single Permit take for skilled talent?",
        answer:
          "Most highly qualified Single Permit applications conclude within 6 to 10 weeks after complete portal submission.",
      },
    ],
    seoTitle: "Belgium Single Permit 2026 | EU Blue Card, Fees & Brussels Jobs",
    seoDescription:
      "Complete Belgium 2026 Single Permit & EU Blue Card guide: €358 federal fee, regional timelines, and Brussels finance/IT openings.",
  },
  "luxembourg-carte-bleue": {
    name: "Luxembourg EU Blue Card & Salaried Work Permit",
    category: "Blue Card / Talent",
    shortSummary:
      "Streamlined bilingual French/English work and residency authorization for finance, AML compliance, audit, and tech professionals in Luxembourg.",
    eligibilityCriteria: [
      "Employment contract of 6 to 12+ months meeting Luxembourg's EU Blue Card threshold (or ADEM salaried clearance).",
      "University degree (3+ years) or documented equivalent seniority.",
      "Clean apostilled/legalized criminal record.",
    ],
    requiredDocuments: [
      "Valid passport and certified university degree copies",
      "Clean criminal record extract + full CV",
      "Dated and signed Luxembourg employment contract",
    ],
    estimatedCostLabel: "€80 authorization tax + €50 D-visa (~€130)",
    processingTimeLabel: "4 to 10 weeks (Directorate of Immigration)",
    steps: [
      {
        stepNumber: 1,
        title: "Secure Temporary Authorization to Stay (AST) prior to travel",
        description:
          "Submit contract, degree, and police clearance to Luxembourg's Directorate of Immigration before entry.",
        tip: "Luxembourg EU Blue Card applicants skip the mandatory ADEM labor waiting period.",
        estimatedDays: 30,
      },
      {
        stepNumber: 2,
        title: "Enter with D-visa, declare residence within 3 days, collect card",
        description:
          "Register your arrival at the local commune within 3 business days and complete medical screening.",
        tip: "EU Blue Card holders benefit from rapid family reunification and intra-EU mobility rights.",
        estimatedDays: 21,
      },
    ],
    faq: [
      {
        question: "Why target Luxembourg's EU Blue Card instead of a standard salaried permit?",
        answer:
          "The EU Blue Card waives ADEM local-market wait periods and grants faster family and European mobility flexibility.",
      },
    ],
    seoTitle: "Luxembourg EU Blue Card 2026 | Guichet.lu Steps & Jobs",
    seoDescription:
      "Official Luxembourg 2026 EU Blue Card process: ADEM exemption, €130 combined fees, Guichet.lu steps, and finance/IT jobs.",
  },
};

const CONTRACT_EN_MAP: Record<string, string> = {
  cdi: "Full-time Permanent",
  "cdi / parrainage visa": "Full-time / Visa Sponsored",
  "contrat local": "Local Full-time",
  "contrat international": "International Contract",
  "parrainage visa": "Visa Sponsored",
  cdd: "Fixed-term Contract",
  mission: "Project Contract",
};

const SECTOR_EN_MAP: Record<string, string> = {
  "it & cloud": "IT & Cloud",
  "it & numérique": "IT & Digital",
  "industrie & logistique": "Manufacturing & Logistics",
  "btp & génie civil": "Construction & Civil Engineering",
  "santé": "Healthcare",
  "santé & soins": "Healthcare",
  "hôtellerie & tourisme": "Hospitality & Tourism",
  "finance & audit": "Finance & Audit",
  "énergie & mines": "Energy & Mining",
  "commerce & international": "Trade & International",
  "transport & logistique": "Transport & Logistics",
  "ingénierie & technique": "Engineering & Technical",
};

const LANGUAGE_EN_MAP: Record<string, string> = {
  français: "French",
  anglais: "English",
  allemand: "German",
  portugais: "Portuguese",
  chinois: "Mandarin Chinese",
  mandarin: "Mandarin Chinese",
  russe: "Russian",
  lituanien: "Lithuanian",
  arabe: "Arabic",
};

function translateFrPhraseToEn(text: string): string {
  if (!text) return text;
  // Preserve already-English strings from live feeds cleanly
  const hasFrMarker =
    /[àâäéèêëîïôöùûüç]|offre|poste|salaire|logement|contrat|parrainage|mois|ans|permis|employeur|candidats/i.test(
      text
    );
  if (!hasFrMarker) return text;

  const exactPhrases: Record<string, string> = {
    "Offre vérifiée avec accompagnement visa": "Verified opening with visa sponsorship support",
    "Poste local en recrutement direct": "Direct local corporate hire",
    "Aucun frais de recrutement": "Zero candidate recruitment fees",
    "CV au format du pays recommandé": "Country-standard ATS resume recommended",
    "Expérience vérifiable exigée": "Verifiable work experience required",
    "Maîtrise professionnelle requise": "Professional working proficiency required",
  };
  if (exactPhrases[text]) return exactPhrases[text];

  return text
    .replace(/\bIngénieur(e)?\b/gi, "Engineer")
    .replace(/\bDéveloppeur(se)?\b/gi, "Developer")
    .replace(/\bTechnicien(ne)?\b/gi, "Technician")
    .replace(/\bSoudeur(se)?\b/gi, "Welder")
    .replace(/\bÉlectricien(ne)?\b/gi, "Electrician")
    .replace(/\bMécanicien(ne)?\b/gi, "Mechanic")
    .replace(/\bChauffeur\b/gi, "Driver")
    .replace(/\bInfirmier(ère)?\b/gi, "Registered Nurse")
    .replace(/\bAide-soignant(e)?\b/gi, "Healthcare Assistant")
    .replace(/\bChef de projet\b/gi, "Project Manager")
    .replace(/\bResponsable logistique\b/gi, "Logistics Manager")
    .replace(/\bConducteur de travaux\b/gi, "Site Superintendent")
    .replace(/\bComptable\b/gi, "Accountant")
    .replace(/\bHôtellerie\b/gi, "Hospitality")
    .replace(/\bpar mois\b/gi, "per month")
    .replace(/\/ mois/gi, "/ month")
    .replace(/\/ an/gi, "/ year")
    .replace(/\bbrut\b/gi, "gross")
    .replace(/\bnet\b/gi, "net")
    .replace(/\bParrainage visa inclus\b/gi, "Visa sponsorship included")
    .replace(/\bSans intermédiaire\b/gi, "Direct employer")
    .replace(/\bTemps plein\b/gi, "Full-time");
}

export function localizeCountry(country: CountryRecord, locale: Locale = "fr"): CountryRecord {
  if (locale !== "en") return country;
  const ov = COUNTRY_EN_OVERRIDES[country.slug];
  if (!ov) {
    return {
      ...country,
      name: COUNTRY_NAME_EN_BY_SLUG[country.slug] ?? country.name,
    };
  }
  return {
    ...country,
    ...ov,
  };
}

export function localizeCountries(countries: CountryRecord[], locale: Locale = "fr"): CountryRecord[] {
  return locale === "en" ? countries.map((c) => localizeCountry(c, locale)) : countries;
}

export function localizeProgram(
  program: ImmigrationProgramRecord,
  locale: Locale = "fr"
): ImmigrationProgramRecord {
  if (locale !== "en") return program;
  const ov = PROGRAM_EN_OVERRIDES[program.slug];
  if (!ov) return program;
  return {
    ...program,
    ...ov,
  };
}

export function localizePrograms(
  programs: ImmigrationProgramRecord[],
  locale: Locale = "fr"
): ImmigrationProgramRecord[] {
  return locale === "en" ? programs.map((p) => localizeProgram(p, locale)) : programs;
}

export function localizeJob(job: JobRecord, locale: Locale = "fr"): JobRecord {
  if (locale !== "en") return job;
  const lowerContract = job.contractType.trim().toLowerCase();
  const lowerSector = job.sector.trim().toLowerCase();

  return {
    ...job,
    title: translateFrPhraseToEn(job.title),
    sector: SECTOR_EN_MAP[lowerSector] ?? translateFrPhraseToEn(job.sector),
    contractType: CONTRACT_EN_MAP[lowerContract] ?? translateFrPhraseToEn(job.contractType),
    salaryLabel: job.salaryLabel
      .replace(/\/ mois/gi, "/ month")
      .replace(/\/ an/gi, "/ year")
      .replace(/\bbrut\b/gi, "gross")
      .replace(/\bFCFA\b/g, "XAF"),
    experienceLevel: job.experienceLevel
      .replace(/\bans\b/gi, "yrs")
      .replace(/\bDébutant\b/gi, "Entry level")
      .replace(/\bJunior\b/gi, "Junior")
      .replace(/\bConfirmé\b/gi, "Mid-Senior"),
    description: translateFrPhraseToEn(job.description),
    requirements: job.requirements.map(translateFrPhraseToEn),
    languages: job.languages.map(
      (lang) => LANGUAGE_EN_MAP[lang.trim().toLowerCase()] ?? lang
    ),
    sourceName: job.sourceName.includes("Employeur")
      ? "Direct Verified Employer"
      : job.sourceName.replace("Offre officielle", "Official Feed"),
  };
}

export function localizeJobs(jobs: JobRecord[], locale: Locale = "fr"): JobRecord[] {
  return locale === "en" ? jobs.map((j) => localizeJob(j, locale)) : jobs;
}

const MULTINATIONAL_EN_BY_ID: Record<
  string,
  Partial<
    Pick<
      MultinationalAlertRecord,
      "sector" | "investmentSummary" | "hiringTimeline" | "targetProfiles"
    >
  >
> = {
  "multi-ga-owendo": {
    sector: "Port & Rail Logistics",
    investmentSummary:
      "Port terminal and rail freight capacity expansion around Owendo and Belinga creating technical maintenance and operations careers.",
    hiringTimeline: "Ongoing Q1-Q4 2026",
    targetProfiles: [
      "Crane & Port Maintenance Technician",
      "Logistics & Customs Coordinator",
      "Railway Electrification Engineer",
      "QHSE Safety Supervisor",
    ],
  },
  "multi-cm-kribi": {
    sector: "Maritime Logistics & Agro-Industry",
    investmentSummary:
      "Phase 2 container berth commissioning at Kribi Deep Sea Port and industrial zone manufacturing startups.",
    hiringTimeline: "Rolling cohorts throughout 2026",
    targetProfiles: [
      "Marine & Heavy Diesel Mechanic",
      "Supply Chain Planner",
      "Industrial Electrician",
      "Bilingual Freight Operations Officer",
    ],
  },
  "multi-ci-abidjan": {
    sector: "Data Centers & Regional Finance",
    investmentSummary:
      "Tier-III cloud data center expansion and regional West African corporate hubs hiring bilingual tech and audit talent.",
    hiringTimeline: "Immediate hiring 2026",
    targetProfiles: [
      "Cloud & Network Infrastructure Engineer",
      "HVAC Data Center Technician",
      "Financial Audit & Compliance Manager",
      "Cybersecurity Analyst",
    ],
  },
  "multi-ca-ev": {
    sector: "EV Battery Manufacturing & Mining",
    investmentSummary:
      "Large-scale EV battery assembly and critical mineral refining plants across Quebec and Ontario sponsoring skilled trades.",
    hiringTimeline: "Continuous hiring 2026-2027",
    targetProfiles: [
      "Industrial Automation & PLC Technician",
      "Chemical & Process Engineer",
      "Certified Welder / Millwright",
      "Quality Control Supervisor",
    ],
  },
  "multi-de-semiconductor": {
    sector: "Semiconductors & Clean Engineering",
    investmentSummary:
      "European wafer fab builds around Dresden and Magdeburg creating English-accessible engineering openings.",
    hiringTimeline: "Open applications 2026",
    targetProfiles: [
      "Process & Cleanroom Engineer",
      "Mechatronics Specialist",
      "Facility HVAC & Piping Engineer",
      "Embedded Systems Developer",
    ],
  },
  "multi-ae-logistics": {
    sector: "Aviation, Ports & Smart Hospitality",
    investmentSummary:
      "Dubai Al Maktoum airport expansion and Jebel Ali automation driving tax-free contract hires with employer-paid visas.",
    hiringTimeline: "Continuous monthly onboarding",
    targetProfiles: [
      "Airport Ground Operations Lead",
      "Mechanical Maintenance Engineer",
      "Multilingual Hospitality Supervisor",
      "Freight Forwarding Specialist",
    ],
  },
  "multi-au-renewables": {
    sector: "Clean Energy & Grid Infrastructure",
    investmentSummary:
      "Western Australia and Queensland grid and hydrogen projects recruiting sponsored electrical and civil engineers under Subclass 482.",
    hiringTimeline: "Active Subclass 482 sponsorship",
    targetProfiles: [
      "High-Voltage Electrical Engineer",
      "Wind & Solar Commissioning Tech",
      "Civil Project Estimator",
      "Heavy Equipment Mechanic",
    ],
  },
};

export function localizeMultinational(
  alert: MultinationalAlertRecord,
  locale: Locale = "fr"
): MultinationalAlertRecord {
  if (locale !== "en") return alert;
  const ov = MULTINATIONAL_EN_BY_ID[alert.id] ?? MULTINATIONAL_EN_BY_ID[alert.slug];
  return {
    ...alert,
    ...(ov ?? {
      sector: translateFrPhraseToEn(alert.sector),
      investmentSummary: translateFrPhraseToEn(alert.investmentSummary),
      hiringTimeline: translateFrPhraseToEn(alert.hiringTimeline),
      targetProfiles: alert.targetProfiles.map(translateFrPhraseToEn),
    }),
  };
}

export function localizeMultinationals(
  alerts: MultinationalAlertRecord[],
  locale: Locale = "fr"
): MultinationalAlertRecord[] {
  return locale === "en" ? alerts.map((a) => localizeMultinational(a, locale)) : alerts;
}

const PASSPORT_SUMMARY_EN: Record<string, { countryName: string; summary: string }> = {
  cameroun: {
    countryName: "Cameroon",
    summary:
      "With a Cameroonian passport, enter all CEMAC states plus Rwanda, Benin, Senegal, Ivory Coast, and the Philippines visa-free, or use fast e-Visa / Visa on Arrival tracks in Kenya, Mauritius, Maldives, and Seychelles.",
  },
  gabon: {
    countryName: "Gabon",
    summary:
      "The Gabonese passport grants visa-free entry across CEMAC, Morocco, South Africa, Mauritius, Benin, and Rwanda, plus fast digital e-Visas for UAE, Kenya, and Ethiopia.",
  },
  "cote-divoire": {
    countryName: "Ivory Coast",
    summary:
      "An Ivorian passport opens visa-free access across ECOWAS, Morocco, Tunisia, Cameroon, Rwanda, Singapore, and the Philippines, plus Visa on Arrival across Mauritius and Maldives.",
  },
  senegal: {
    countryName: "Senegal",
    summary:
      "The Senegalese passport enables visa-free travel throughout ECOWAS, Mauritania, Morocco, Tunisia, Singapore, and Malaysia, with streamlined eTA/Visa on Arrival options in Kenya and UAE.",
  },
  "rd-congo": {
    countryName: "DR Congo",
    summary:
      "DRC passport holders enter Rwanda, Benin, and the Philippines visa-free and can access fast digital e-Visas or arrival permits across Kenya, Mauritius, Maldives, and Ethiopia.",
  },
  benin: {
    countryName: "Benin",
    summary:
      "The Beninese passport offers visa-free mobility across ECOWAS, Rwanda, and Singapore, plus digital e-Visa entry to Morocco and Kenya.",
  },
  france: {
    countryName: "France / EU",
    summary:
      "The French / EU passport grants visa-free or simple eTA/ESTA entry to over 185 countries worldwide including all 27 EU/Schengen states, Canada, Japan, Australia, and the United States.",
  },
};

function translatePassportField(val: string): string {
  return val
    .replace(/Gratuit à l'entrée|Gratuit à l'aéroport/gi, "Free on arrival")
    .replace(/\bGratuit\b/gi, "Free")
    .replace(/\bjours?\b/gi, "days")
    .replace(/sans visa/gi, "visa-free")
    .replace(/à l'arrivée/gi, "on arrival")
    .replace(/Afrique Centrale/gi, "Central Africa")
    .replace(/Afrique de l'Ouest/gi, "West Africa")
    .replace(/Afrique de l'Est/gi, "East Africa")
    .replace(/Afrique du Nord/gi, "North Africa")
    .replace(/Afrique Australe/gi, "Southern Africa")
    .replace(/Océan Indien/gi, "Indian Ocean")
    .replace(/Asie du Sud-Est/gi, "Southeast Asia")
    .replace(/Caraïbes/gi, "Caribbean")
    .replace(/Moyen-Orient/gi, "Middle East")
    .replace(/Afrique/gi, "Africa")
    .replace(/Asie/gi, "Asia")
    .replace(/Amérique & Océanie/gi, "Americas & Oceania")
    .replace(/Libre circulation & droit au travail/gi, "Free movement & full work rights")
    .replace(/(\d[\d\s–-]*)\$ CA/g, "CAD $$$1")
    .replace(/(\d[\d\s–-]*)\$ US/g, "USD $$$1");
}

export function localizePassport(
  profile: PassportMobilityProfile,
  locale: Locale = "fr"
): PassportMobilityProfile {
  if (locale !== "en") return profile;
  const ov = PASSPORT_SUMMARY_EN[profile.passportSlug];
  return {
    ...profile,
    countryName: ov?.countryName ?? profile.countryName,
    summary: ov?.summary ?? profile.summary,
    destinations: profile.destinations.map((dest) => ({
      ...dest,
      destinationName: dest.destinationName
        .replace("Île Maurice", "Mauritius")
        .replace("Maurice (Île Maurice)", "Mauritius")
        .replace("Afrique du Sud", "South Africa")
        .replace("Maroc", "Morocco")
        .replace("Éthiopie", "Ethiopia")
        .replace("Émirats Arabes Unis (Dubaï)", "United Arab Emirates (Dubai)")
        .replace("Zone CEDEAO", "ECOWAS Zone")
        .replace("Espace Schengen & Union Européenne (27 pays)", "Schengen Area & EU (27 Countries)")
        .replace("États-Unis", "United States")
        .replace("Australie", "Australia")
        .replace("Chine", "China")
        .replace("Japon", "Japan")
        .replace("Singapour", "Singapore")
        .replace("Malaisie", "Malaysia")
        .replace("Sénégal", "Senegal")
        .replace("Côte d'Ivoire", "Ivory Coast")
        .replace("Cameroun", "Cameroon")
        .replace("Bénin", "Benin")
        .replace("Tunisie", "Tunisia"),
      regionLabel: translatePassportField(dest.regionLabel),
      maxStayLabel: translatePassportField(dest.maxStayLabel),
      feeLabel: translatePassportField(dest.feeLabel),
    })),
  };
}

export function localizePassports(
  profiles: PassportMobilityProfile[],
  locale: Locale = "fr"
): PassportMobilityProfile[] {
  return locale === "en" ? profiles.map((p) => localizePassport(p, locale)) : profiles;
}
