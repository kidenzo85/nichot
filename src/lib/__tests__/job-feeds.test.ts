// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  extractApplicationEmailFromText,
  resolveJobContactEmail,
} from "@/lib/job-email";
import { INITIAL_JOBS } from "@/db/seed-jobs";
import { INITIAL_COUNTRIES, INITIAL_PROGRAMS } from "@/db/seed-countries";
import { CV_STANDARD_SPECS } from "@/lib/cv-standards";
import {
  detectJobLanguages,
  fetchAllMultiCountryJobFeeds,
  fetchArbeitnowJobs,
  fetchAshbyJobs,
  fetchFedAfricaJobs,
  fetchGreenhouseJobs,
  fetchHimalayasJobs,
  fetchJobicyJobs,
  fetchLandingJobs,
  fetchNhsUkJobs,
  fetchRemotiveJobs,
  fetchSmartRecruitersJobs,
  isExcludedEarlyCareerOrRestrictedTitle,
  mapIsoCodeToCountrySlug,
  mapLocationToCountrySlug,
  stripHtmlTags,
} from "@/lib/job-feeds";
import {
  PROGRAM_META_BY_SLUG,
  formatJobExpirationBadge,
  inferEligibleProgramSlugs,
  isJobExpired,
} from "@/lib/job-program-matcher";

describe("Connecteurs multi-pays d'offres d'emploi", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("mappe précisément les villes et codes ISO vers les pays Nichot sans fallback aveugle", () => {
    expect(mapLocationToCountrySlug("Toronto, ON, Canada")).toBe("canada");
    expect(mapLocationToCountrySlug("Montréal, Québec")).toBe("canada");
    expect(mapLocationToCountrySlug("Vilnius, Lithuania")).toBe("lituanie");
    expect(mapLocationToCountrySlug("Paris, France")).toBe("france");
    expect(mapLocationToCountrySlug("Manchester, United Kingdom")).toBe("royaume-uni");
    expect(mapLocationToCountrySlug("Lisbon, Portugal")).toBe("portugal");
    expect(mapLocationToCountrySlug("Munich, Germany")).toBe("allemagne");
    expect(mapLocationToCountrySlug("Dubai, United Arab Emirates")).toBe("emirats");
    expect(mapLocationToCountrySlug("Sydney, Australia")).toBe("australie");
    expect(mapLocationToCountrySlug("Auckland, New Zealand")).toBe("nouvelle-zelande");
    expect(mapLocationToCountrySlug("Shanghai, China")).toBe("chine");
    expect(mapLocationToCountrySlug("Douala, Cameroun")).toBe("cameroun");
    expect(mapLocationToCountrySlug("Remote job")).toBeNull();
    expect(mapLocationToCountrySlug("Anywhere in Europe")).toBeNull();

    expect(mapIsoCodeToCountrySlug("CA")).toBe("canada");
    expect(mapIsoCodeToCountrySlug("lt")).toBe("lituanie");
    expect(mapIsoCodeToCountrySlug("PT")).toBe("portugal");
    expect(mapIsoCodeToCountrySlug("GB")).toBe("royaume-uni");
    expect(mapIsoCodeToCountrySlug("ZZ")).toBeNull();
  });

  it("filtre les stages, alternances, apprentissages et bénévolats sans faux positifs", () => {
    expect(isExcludedEarlyCareerOrRestrictedTitle("Werkstudent Recruiting (m/w/d)")).toBe(true);
    expect(isExcludedEarlyCareerOrRestrictedTitle("Ausbildung zum Fachinformatiker")).toBe(true);
    expect(isExcludedEarlyCareerOrRestrictedTitle("Software Engineer Intern")).toBe(true);
    expect(isExcludedEarlyCareerOrRestrictedTitle("Customer Analytics Apprentice")).toBe(true);
    expect(isExcludedEarlyCareerOrRestrictedTitle("Ehrenamt: Agent Coach")).toBe(true);
    expect(isExcludedEarlyCareerOrRestrictedTitle("Stage - Chargé marketing")).toBe(true);
    expect(isExcludedEarlyCareerOrRestrictedTitle("Admin Officer - UAE National")).toBe(true);
    expect(isExcludedEarlyCareerOrRestrictedTitle("Apply for the future")).toBe(true);

    expect(isExcludedEarlyCareerOrRestrictedTitle("International Logistics Manager")).toBe(false);
    expect(isExcludedEarlyCareerOrRestrictedTitle("Senior Backend Engineer (Go)")).toBe(false);
    expect(isExcludedEarlyCareerOrRestrictedTitle("Early-Stage Product Designer")).toBe(false);
  });

  it("décode le HTML doublement échappé et détecte les langues", () => {
    const clean = stripHtmlTags("&lt;p&gt;Bonjour &amp; bienvenue &lt;strong&gt;Paris&lt;/strong&gt;&lt;/p&gt;");
    expect(clean).toBe("Bonjour & bienvenue Paris");

    expect(
      detectJobLanguages("Responsable Logistique (H/F)", "Maîtrise du transit douanier", "france")
    ).toContain("Français");
    expect(
      detectJobLanguages("Coordonnateur·trice administratif·ve", "Poste basé à Montréal", "canada")
    ).toContain("Français");
    expect(
      detectJobLanguages("Senior Graphic Designer", "Experience with motion graphics", "lituanie")
    ).toEqual(["Anglais"]);
    expect(
      detectJobLanguages("Entwickler (m/w/d)", "Deine Aufgaben und Kenntnisse", "allemagne")
    ).toEqual(["Allemand"]);
  });

  it("parse le flux XML officiel NHS Jobs UK avec salaires et statut Health & Care Visa", async () => {
    vi.spyOn(global, "fetch").mockResolvedValueOnce(
      new Response(
        `<?xml version='1.0' encoding='UTF-8'?>
        <nhsJobs>
          <vacancyDetails>
            <id>5775235</id>
            <title>Theatre Practitioner - Anaesthetic Nurse</title>
            <description>Join our surgical care team at Surrey NHS Trust.</description>
            <employer>Surrey and Sussex Healthcare NHS Trust</employer>
            <type>Permanent</type>
            <salary>£32073.00 to £39043.00</salary>
            <postDate>${new Date().toISOString()}</postDate>
            <url>https://beta.jobs.nhs.uk/candidate/jobadvert/C9326</url>
            <locations><location>Redhill, RH1 5RH</location></locations>
          </vacancyDetails>
        </nhsJobs>`,
        { status: 200 }
      )
    );

    const jobs = await fetchNhsUkJobs(3);
    expect(jobs).toHaveLength(1);
    expect(jobs[0]).toMatchObject({
      countrySlug: "royaume-uni",
      sector: "Santé & Soins",
      visaSponsorship: true,
      sourceName: "NHS Jobs UK",
      city: "Redhill, RH1 5RH",
    });
    expect(jobs[0].salaryLabel).toContain("£32073.00 to £39043.00");
  });

  it("importe Portugal et Allemagne depuis Landing.jobs avec priorité à la relocalisation", async () => {
    vi.spyOn(global, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify([
          {
            id: 19066,
            title: "Senior Java Developer",
            currency_code: "EUR",
            gross_salary_low: 50000,
            gross_salary_high: 67000,
            relocation_paid: true,
            remote: false,
            tags: ["Java", "Spring Boot"],
            url: "https://landing.jobs/at/inscale/senior-java-in-lisbon",
            locations: [{ city: "Lisbon", country_code: "PT" }],
            expires_at: "2028-01-01",
            published_at: "2026-12-01T09:00:00Z",
          },
          {
            id: 19099,
            title: "Cloud Architect",
            currency_code: "EUR",
            gross_salary_low: 75000,
            gross_salary_high: 90000,
            relocation_paid: false,
            remote: true,
            tags: ["AWS"],
            url: "https://landing.jobs/at/cloud-corp/cloud-architect-berlin",
            locations: [{ city: "Berlin", country_code: "DE" }],
            expires_at: "2028-01-01",
            published_at: "2026-12-02T09:00:00Z",
          },
        ]),
        { status: 200 }
      )
    );

    const jobs = await fetchLandingJobs(3, 1);
    expect(jobs).toHaveLength(2);
    expect(jobs[0]).toMatchObject({
      countrySlug: "portugal",
      company: "Inscale",
      visaSponsorship: true,
      sourceName: "Landing.jobs",
    });
    expect(jobs[1]).toMatchObject({
      countrySlug: "allemagne",
      company: "Cloud Corp",
    });
  });

  it("filtre strictement les zones géographiques de Jobicy et conserve l'attribution", async () => {
    vi.spyOn(global, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes("geo=canada")) {
        return new Response(
          JSON.stringify({
            jobs: [
              {
                id: 101,
                url: "https://jobicy.com/jobs/101",
                jobTitle: "Salesforce Administrator",
                companyName: "D2L",
                jobGeo: "Canada",
                jobIndustry: ["Tech"],
                jobType: ["Full-Time"],
                salaryMin: 80000,
                salaryMax: 95000,
                salaryCurrency: "CAD",
                salaryPeriod: "yearly",
              },
              {
                id: 102,
                url: "https://jobicy.com/jobs/102",
                jobTitle: "Global Support",
                companyName: "GlobalCo",
                jobGeo: "Anywhere",
              },
            ],
          }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({ jobs: [] }), { status: 200 });
    });

    const jobs = await fetchJobicyJobs(10);
    expect(jobs).toHaveLength(1);
    expect(jobs[0]).toMatchObject({
      countrySlug: "canada",
      sourceName: "Jobicy",
      applyUrl: "https://jobicy.com/jobs/101",
    });
  });

  it("ingère les flux Arbeitnow, SmartRecruiters, Ashby et Greenhouse sans crash si une source échoue", async () => {
    vi.spyOn(global, "fetch").mockImplementation(async (input) => {
      const url = String(input);

      if (url.includes("arbeitnow.com")) {
        return new Response(
          JSON.stringify({
            data: [
              {
                slug: "werkstudent-exclude",
                title: "Werkstudent Finance (m/w/d)",
                location: "Hamburg",
              },
              {
                slug: "unknown-city-exclude",
                title: "Remote Consultant",
                location: "Remote job",
              },
              {
                slug: "senior-dev-munich",
                title: "Senior DevOps Engineer",
                company_name: "Munich Tech",
                location: "Munich, Germany",
                remote: false,
                tags: ["Kubernetes", "Visa Sponsorship"],
              },
            ],
          }),
          { status: 200 }
        );
      }

      if (url.includes("api.smartrecruiters.com/v1/companies/SGS") && url.includes("country=ca")) {
        return new Response(
          JSON.stringify({
            content: [
              {
                id: "7440001",
                name: "Technicien Laboratoire Chimie",
                location: { city: "Québec", region: "QC", country: "ca" },
                industry: { label: "Testing & Inspection" },
              },
            ],
          }),
          { status: 200 }
        );
      }

      if (url.includes("api.ashbyhq.com/posting-api/job-board/hostinger")) {
        return new Response(
          JSON.stringify({
            jobs: [
              {
                id: "ash-lt-1",
                title: "Product Manager",
                location: "Vilnius",
                address: { postalAddress: { addressCountry: "Lithuania" } },
                jobUrl: "https://jobs.ashbyhq.com/hostinger/ash-lt-1",
                descriptionPlain: "Build global cloud products in Vilnius.",
              },
            ],
          }),
          { status: 200 }
        );
      }

      if (url.includes("boards-api.greenhouse.io/v1/boards/careem")) {
        return new Response(
          JSON.stringify({
            jobs: [
              {
                id: 887766,
                title: "Senior Software Engineer",
                location: { name: "Dubai, United Arab Emirates" },
                absolute_url: "https://boards.greenhouse.io/careem/jobs/887766",
                content: "&lt;p&gt;Relocation package to Dubai provided.&lt;/p&gt;",
              },
            ],
          }),
          { status: 200 }
        );
      }

      // Simule une panne HTTP 503 sur Monzo pour vérifier la résilience
      if (url.includes("monzo")) {
        return new Response("Service Unavailable", { status: 503 });
      }

      return new Response(JSON.stringify({ jobs: [], content: [] }), { status: 200 });
    });

    const an = await fetchArbeitnowJobs(3);
    expect(an).toHaveLength(1);
    expect(an[0].countrySlug).toBe("allemagne");
    expect(an[0].visaSponsorship).toBe(true);

    const sr = await fetchSmartRecruitersJobs();
    expect(sr.some((j) => j.countrySlug === "canada" && j.company === "SGS")).toBe(true);

    const ash = await fetchAshbyJobs();
    expect(ash.some((j) => j.countrySlug === "lituanie" && j.company === "Hostinger")).toBe(true);

    const gh = await fetchGreenhouseJobs();
    expect(gh.some((j) => j.countrySlug === "emirats" && j.visaSponsorship)).toBe(true);

    const all = await fetchAllMultiCountryJobFeeds();
    expect(all.jobs.length).toBeGreaterThanOrEqual(4);
    expect(all.countryBreakdown.canada).toBe(1);
    expect(all.countryBreakdown.lituanie).toBe(1);
    expect(all.countryBreakdown.emirats).toBe(1);
    expect(all.countryBreakdown.allemagne).toBe(1);
    for (const job of all.jobs) {
      expect(job.contactEmail).toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
    }
  });

  it("extrait les e-mails de candidature des flux et garantit un contactEmail sur chaque offre", async () => {
    expect(
      extractApplicationEmailFromText(
        "Contact noreply@company.com or privacy@company.com or send CV to talent@nordictech.lt and logo@2x.png"
      )
    ).toBe("talent@nordictech.lt");

    expect(
      extractApplicationEmailFromText(
        "Apply via mailto:recrutement@entreprise-lyon.fr before Friday."
      )
    ).toBe("recrutement@entreprise-lyon.fr");

    expect(
      resolveJobContactEmail({
        company: "Careem",
        applyUrl: "https://boards.greenhouse.io/careem/jobs/123",
        countrySlug: "emirats",
        description: "Send questions to ali.recruiter@careem.com",
      })
    ).toBe("ali.recruiter@careem.com");

    expect(
      resolveJobContactEmail({
        company: "Hostinger",
        applyUrl: "https://jobs.ashbyhq.com/hostinger/123",
        countrySlug: "lituanie",
        description: "No email listed in body",
      })
    ).toBe("careers@hostinger.com");

    for (const seededJob of INITIAL_JOBS) {
      expect(seededJob.contactEmail, `Missing contactEmail on ${seededJob.id}`).toMatch(
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      );
      expect(formatJobExpirationBadge(seededJob.publishedAt, "fr").label).toBeTruthy();
    }
  });

  it("associe automatiquement les programmes d'immigration et formate les dates d'expiration", () => {
    const caPrograms = inferEligibleProgramSlugs({
      countrySlug: "canada",
      title: "Développeur Full-Stack Bilingue",
      city: "Montréal, Québec",
      sector: "Informatique & Tech",
      description: "Poste permanent à Montréal avec accompagnement Mobilité Francophone.",
      languages: ["Français", "Anglais"],
      jobScope: "international",
    });
    expect(caPrograms).toContain("canada-arrima-quebec");
    expect(caPrograms).toContain("canada-entree-express");

    const ukPrograms = inferEligibleProgramSlugs({
      countrySlug: "royaume-uni",
      title: "Registered Nurse (NHS)",
      city: "Manchester",
      sector: "Santé & Soins",
      description: "Health & Care Visa sponsorship available.",
      languages: ["Anglais"],
      jobScope: "international",
    });
    expect(ukPrograms).toContain("royaume-uni-skilled-worker");

    const localPrograms = inferEligibleProgramSlugs({
      countrySlug: "cameroun",
      title: "Comptable Senior",
      city: "Douala",
      sector: "Finance & Digital",
      description: "Poste local à Douala.",
      languages: ["Français"],
      jobScope: "local",
    });
    expect(localPrograms).toEqual([]);

    expect(isJobExpired("2024-01-01T00:00:00.000Z")).toBe(true);
    expect(isJobExpired("2030-01-01T00:00:00.000Z")).toBe(false);
    expect(formatJobExpirationBadge("2024-01-01T00:00:00.000Z", "fr").isExpired).toBe(true);
  });

  it("extrait closeDate NHS, expiryDate Himalayas, Remotive et FedAfrica (hors offres pourvues)", async () => {
    const futureDate = new Date(Date.now() + 12 * 86_400_000).toISOString().slice(0, 10);
    const futureUnix = Math.floor((Date.now() + 10 * 86_400_000) / 1000);

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;

      if (url.includes("jobs.nhs.uk")) {
        return new Response(
          `<nhs><vacancyDetails><id>9001</id><title>Senior Staff Nurse</title><employer>NHS Leeds</employer><location>Leeds</location><postDate>2026-12-10</postDate><closeDate>${futureDate}</closeDate><url>https://www.jobs.nhs.uk/xi/vacancy/9001</url></vacancyDetails><vacancyDetails><id>9002</id><title>Expired Doctor Role</title><employer>NHS Leeds</employer><location>Leeds</location><postDate>2024-01-01</postDate><closeDate>2024-01-20</closeDate><url>https://www.jobs.nhs.uk/xi/vacancy/9002</url></vacancyDetails></nhs>`,
          { status: 200 }
        );
      }

      if (url.includes("himalayas.app")) {
        return new Response(
          JSON.stringify({
            jobs: [
              {
                guid: "https://himalayas.app/companies/acme/jobs/devops",
                title: "Cloud Infrastructure Engineer",
                companyName: "Acme Cloud",
                locationRestrictions: ["Canada", "Germany"],
                categories: ["DevOps"],
                pubDate: Math.floor(Date.now() / 1000) - 86400,
                expiryDate: futureUnix,
                applicationLink: "https://acme.example/apply",
              },
            ],
          }),
          { status: 200 }
        );
      }

      if (url.includes("remotive.com")) {
        return new Response(
          JSON.stringify({
            jobs: [
              {
                id: 778899,
                title: "Senior Frontend Engineer",
                company_name: "Nordic Studio",
                category: "Software Development",
                tags: ["TypeScript", "Next.js"],
                job_type: "full_time",
                candidate_required_location: "France",
                publication_date: new Date().toISOString(),
                url: "https://remotive.com/remote-jobs/778899",
              },
            ],
          }),
          { status: 200 }
        );
      }

      if (url.includes("fedafrica.com/offres")) {
        return new Response(
          `<html><body>
            <a href="/offre/101-responsable-logistique-douala" class="offre">
              <h3>Responsable Logistique Industriel</h3>
              <span>Douala, Cameroun - CDI</span>
            </a>
            <a href="/offre/102-comptable-pourvu" class="offre provided">
              <h3>Chef Comptable (Offre pourvue)</h3>
              <span>Abidjan, Côte d'Ivoire - Offre pourvue</span>
            </a>
          </body></html>`,
          { status: 200 }
        );
      }

      return new Response(JSON.stringify({ jobs: [], content: [] }), { status: 200 });
    });

    const nhs = await fetchNhsUkJobs(10);
    expect(nhs).toHaveLength(1);
    expect(nhs[0].id).toBe("ext-nhs-9001");
    expect(nhs[0].expiresAt).toContain(futureDate);
    expect(nhs[0].programSlugs).toContain("royaume-uni-skilled-worker");

    const himalayas = await fetchHimalayasJobs(10);
    expect(himalayas).toHaveLength(1);
    expect(himalayas[0].countrySlug).toBe("canada");
    expect(himalayas[0].expiresAt).toBe(new Date(futureUnix * 1000).toISOString());

    const remotive = await fetchRemotiveJobs(10);
    expect(remotive).toHaveLength(1);
    expect(remotive[0].countrySlug).toBe("france");

    const fedafrica = await fetchFedAfricaJobs(10);
    expect(fedafrica).toHaveLength(1);
    expect(fedafrica[0].countrySlug).toBe("cameroun");
    expect(fedafrica[0].jobScope).toBe("local");
  });

  it("valide l'intégrité des 22 pays, des programmes occidentaux sans 404 et du parsing FedAfrica réel", async () => {
    expect(INITIAL_COUNTRIES).toHaveLength(22);
    const validProgramSlugs = new Set(INITIAL_PROGRAMS.map((p) => p.slug));

    for (const metaSlug of Object.keys(PROGRAM_META_BY_SLUG)) {
      expect(validProgramSlugs.has(metaSlug), `Slug orphelin dans PROGRAM_META_BY_SLUG: ${metaSlug}`).toBe(true);
    }

    for (const country of INITIAL_COUNTRIES) {
      expect(CV_STANDARD_SPECS[country.cvStandardCode], `Standard CV manquant pour ${country.slug}`).toBeDefined();
      if (country.region !== "afrique") {
        const inferred = inferEligibleProgramSlugs({
          countrySlug: country.slug,
          title: "Senior Cloud Engineer",
          city: country.name,
          sector: "Informatique & Tech",
          description: "Visa sponsorship available.",
          languages: ["Français", "Anglais"],
          jobScope: "international",
        });
        expect(inferred.length, `Aucun programme inféré pour ${country.slug}`).toBeGreaterThan(0);
        for (const pSlug of inferred) {
          expect(validProgramSlugs.has(pSlug), `Programme inexistant ${pSlug} pour ${country.slug}`).toBe(true);
        }
      }
    }

    expect(mapLocationToCountrySlug("Madrid, Spain")).toBe("espagne");
    expect(mapLocationToCountrySlug("Amsterdam, Netherlands")).toBe("pays-bas");
    expect(mapLocationToCountrySlug("Dublin, Ireland")).toBe("irlande");
    expect(mapLocationToCountrySlug("Genève, Suisse")).toBe("suisse");
    expect(mapLocationToCountrySlug("Brussels, Belgium")).toBe("belgique");
    expect(mapLocationToCountrySlug("Luxembourg-Ville, Luxembourg")).toBe("luxembourg");
    expect(mapIsoCodeToCountrySlug("ES")).toBe("espagne");
    expect(mapIsoCodeToCountrySlug("NL")).toBe("pays-bas");
    expect(mapIsoCodeToCountrySlug("IE")).toBe("irlande");
    expect(mapIsoCodeToCountrySlug("CH")).toBe("suisse");
    expect(mapIsoCodeToCountrySlug("BE")).toBe("belgique");
    expect(mapIsoCodeToCountrySlug("LU")).toBe("luxembourg");

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        `<div class='offre domaine2 '><h3><a class='nom' href='/offres/responsable-commercial-abidjan'>Responsable Développement Commercial</a></h3><div class='details'>Abidjan - Côte d'Ivoire - CDI</div></div>
         <div class='offre domaine1 provided'><h3><a class='nom' href='/offres/poste-pourvu-dakar'>Comptable (Offre pourvue)</a></h3><div class='details'>Dakar - Sénégal</div></div>`,
        { status: 200 }
      )
    );
    const liveFed = await fetchFedAfricaJobs(10);
    expect(liveFed).toHaveLength(1);
    expect(liveFed[0].countrySlug).toBe("cote-divoire");
    expect(liveFed[0].applyUrl).toBe("https://www.fedafrica.com/offres/responsable-commercial-abidjan");
  });
});
