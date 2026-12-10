// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  extractApplicationEmailFromText,
  resolveJobContactEmail,
} from "@/lib/job-email";
import { INITIAL_JOBS } from "@/db/seed-jobs";
import {
  detectJobLanguages,
  fetchAllMultiCountryJobFeeds,
  fetchArbeitnowJobs,
  fetchAshbyJobs,
  fetchGreenhouseJobs,
  fetchJobicyJobs,
  fetchLandingJobs,
  fetchNhsUkJobs,
  fetchSmartRecruitersJobs,
  isExcludedEarlyCareerOrRestrictedTitle,
  mapIsoCodeToCountrySlug,
  mapLocationToCountrySlug,
  stripHtmlTags,
} from "@/lib/job-feeds";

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
            <postDate>2026-12-07T10:00:00Z</postDate>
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
    }
  });
});
