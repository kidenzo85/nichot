import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import Link from "next/link";
import { JobCard } from "@/components/job-card";
import { JobApplyClient } from "@/components/job-apply-client";
import { CountryStatusBadge } from "@/components/country-status-badge";
import { GuidedStartAssistant } from "@/components/guided-start-assistant";
import { SiteHeader } from "@/components/site-header";
import { MobileBottomNav } from "@/components/mobile-bottom-nav";
import {
  NavigationFeedback,
  dispatchNavigationStart,
  resolveInternalNavTarget,
} from "@/components/navigation-feedback";
import RootLoading from "@/app/loading";
import { CvStudioClient } from "@/components/cv-studio-client";
import { AccountPortalClient } from "@/components/account-portal-client";
import { VerifyEmailClient } from "@/components/verify-email-client";
import { CostSimulatorClient } from "@/components/cost-simulator-client";
import { SiteFooter } from "@/components/site-footer";
import { AdminPanelClient } from "@/components/admin-panel-client";
import { PricingCheckoutClient } from "@/components/pricing-checkout-client";
import { ProgramCopilotClient } from "@/components/program-copilot-client";
import { WhatsAppSupportWidget } from "@/components/whatsapp-support-widget";
import { cloneDefaultPlatformPricing } from "@/lib/pricing-defaults";
import { cloneDefaultSupportSettings } from "@/lib/support-config";
import { OpportunitiesExplorerClient } from "@/components/opportunities-explorer-client";
import { OpportunityChecklistClient } from "@/components/opportunity-checklist-client";
import { ProceduresExplorerClient } from "@/components/procedures-explorer-client";
import { CountryCatalogClient } from "@/components/country-catalog-client";
import { LocaleProvider } from "@/components/locale-provider";
import { VisitorCountryProvider } from "@/components/visitor-country-provider";
import { CurrencyProvider } from "@/components/currency-provider";
import { INITIAL_JOBS } from "@/db/seed-jobs";
import { INITIAL_COUNTRIES, INITIAL_PROGRAMS } from "@/db/seed-countries";
import { INITIAL_OPPORTUNITIES } from "@/db/seed-opportunities";
import { localizeCountries, localizePrograms } from "@/lib/i18n/data-en";
import { localizeOpportunities } from "@/lib/opportunities-ui";
import { computeCvUnlockFingerprint } from "@/lib/cv-fingerprint";

const mockRefresh = vi.fn();
const mockPush = vi.fn();
const mockPrefetch = vi.fn();
let mockPathname = "/";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    refresh: mockRefresh,
    prefetch: mockPrefetch,
  }),
  usePathname: () => mockPathname,
  useSearchParams: () => new URLSearchParams(),
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  mockRefresh.mockReset();
  mockPush.mockReset();
  mockPrefetch.mockReset();
  mockPathname = "/";
});

describe("Composants UI & Accessibilité UX", () => {
  it("affiche le badge d'ouverture pays en langage clair", () => {
    const { getByText } = render(<CountryStatusBadge status="ouvert" />);
    expect(getByText("Ouvert activement")).toBeInTheDocument();
  });

  it("affiche une fiche d'offre d'emploi avec le lien direct de création de CV ciblé et l'e-mail de candidature", () => {
    const job = INITIAL_JOBS[0];
    const { getByText, getByRole } = render(<JobCard job={job} />);
    expect(getByText(job.title)).toBeInTheDocument();
    expect(getByText(job.contactEmail!)).toBeInTheDocument();
    expect(getByRole("link", { name: /Postuler ici/i })).toHaveAttribute(
      "href",
      expect.stringContaining(`/emplois/${job.slug}#postuler`)
    );
    const cvLink = getByRole("link", { name: /CV pour cette offre/i });
    expect(cvLink).toHaveAttribute(
      "href",
      expect.stringContaining(`jobId=${encodeURIComponent(job.id)}`)
    );
  });

  it("permet de postuler directement sur une offre et confirme la réception des réponses par e-mail", async () => {
    const job = INITIAL_JOBS[0];
    const fetchSpy = vi.spyOn(global, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: true,
          data: {
            application: {
              id: "app-test-1",
              recipientEmail: job.contactEmail,
              candidateEmail: "samuel.ndongo@gmail.com",
            },
            confirmationSent: true,
            mailtoUrl: `mailto:${job.contactEmail}`,
          },
        }),
        { status: 201 }
      )
    );

    const { getByText: getLockedText } = render(
      <JobApplyClient
        job={job}
        contactEmail={job.contactEmail!}
        initialUser={null}
        savedCvs={[]}
        canApplyDirect={false}
      />
    );
    expect(getLockedText(/Débloque la candidature directe/i)).toBeInTheDocument();
    cleanup();

    const { getByLabelText, getByRole, getByText } = render(
      <JobApplyClient
        job={job}
        contactEmail={job.contactEmail!}
        initialUser={{ fullName: "Samuel Ndongo", email: "samuel.ndongo@gmail.com" }}
        savedCvs={[]}
        canApplyDirect={true}
      />
    );

    expect(getByText(job.contactEmail!)).toBeInTheDocument();
    expect(getByLabelText(/Ton adresse e-mail/i)).toHaveValue("samuel.ndongo@gmail.com");

    fireEvent.click(getByRole("button", { name: /Envoyer ma candidature par e-mail/i }));

    await waitFor(() => {
      expect(getByText(/Ta candidature a bien été envoyée/i)).toBeInTheDocument();
    });
    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/v1/jobs/apply",
      expect.objectContaining({
        method: "POST",
      })
    );
    expect(
      getByText(/Surveille ta boîte e-mail \(samuel\.ndongo@gmail\.com\) : les réponses du recruteur arriveront directement/i)
    ).toBeInTheDocument();
  });

  it("affiche le guide rapide en 3 clics avec les drapeaux et libellés explicites", () => {
    const { getByText, getByRole } = render(
      <GuidedStartAssistant countries={INITIAL_COUNTRIES} />
    );
    expect(getByText(/1\. Où veux-tu travailler/i)).toBeInTheDocument();
    expect(getByText("Canada")).toBeInTheDocument();
    expect(getByText("Lituanie")).toBeInTheDocument();
    expect(getByText("Chine")).toBeInTheDocument();
    expect(getByText("Russie")).toBeInTheDocument();
    expect(getByText(/Je suis ma procédure/i)).toBeInTheDocument();
    expect(
      getByRole("button", { name: /Voir les résultats maintenant/i })
    ).toBeInTheDocument();
  });

  it("affiche Procédures au lieu de Visa sous le logo Nichot dans l'en-tête", () => {
    const { getByText, queryByText } = render(
      <SiteHeader
        syncIntervalMinutes={15}
        lastSyncLabel="à l'instant"
        userRole={null}
        userName={null}
      />
    );
    expect(getByText("Emploi · Procédures · CV")).toBeInTheDocument();
    expect(getByText("Travail, Procédures & CV sur-mesure")).toBeInTheDocument();
    expect(queryByText(/Emploi · Visa|Travail, Visa/i)).not.toBeInTheDocument();
  });

  it("affiche la liste mondiale des pays dans la liste déroulante de l'en-tête", () => {
    const { getByLabelText } = render(
      <SiteHeader
        syncIntervalMinutes={15}
        lastSyncLabel="à l'instant"
        userRole={null}
        userName={null}
      />
    );
    const select = getByLabelText("Pays du visiteur") as HTMLSelectElement;
    const optionTexts = Array.from(select.options).map((o) => o.textContent || "");

    expect(select.options.length).toBeGreaterThanOrEqual(195);
    for (const expectedCountry of [
      "Maroc",
      "Belgique",
      "États-Unis",
      "Japon",
      "Brésil",
      "Australie",
      "Cameroun",
    ]) {
      expect(optionTexts.some((txt) => txt.includes(expectedCountry))).toBe(true);
    }
  });

  it("bascule vers la saisie du code OTP à 6 chiffres après inscription et appelle verify-email", async () => {
    const fetchSpy = vi
      .spyOn(global, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            data: {
              id: "user-123",
              email: "nouveau@exemple.com",
              requiresEmailVerification: true,
              verificationMethod: "otp",
            },
          }),
          { status: 201 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: false,
            error: { message: "Code de confirmation incorrect." },
          }),
          { status: 400 }
        )
      );

    const { getByRole, getByPlaceholderText, getByText } = render(
      <AccountPortalClient
        initialUser={null}
        initialCvs={[]}
        initialOrders={[]}
        countries={INITIAL_COUNTRIES}
        programs={[]}
        jobs={[]}
      />
    );

    fireEvent.click(getByRole("button", { name: /Créer mon compte/i }));
    fireEvent.change(getByPlaceholderText("Ex : Samuel Ndongo"), {
      target: { value: "Nadine Tchoupo" },
    });
    fireEvent.change(getByPlaceholderText("nom@exemple.com"), {
      target: { value: "nouveau@exemple.com" },
    });
    fireEvent.change(getByPlaceholderText("Minimum 8 caractères à l'inscription"), {
      target: { value: "SecretPass2026!" },
    });

    fireEvent.click(getByRole("button", { name: /Créer mon compte gratuit/i }));

    await waitFor(() => {
      expect(getByText(/Saisis ton code de confirmation à 6 chiffres/i)).toBeInTheDocument();
    });
    expect(getByText("nouveau@exemple.com")).toBeInTheDocument();
    expect(getByRole("button", { name: /Renvoyer un nouveau code/i })).toBeInTheDocument();

    fireEvent.change(getByPlaceholderText("000000"), {
      target: { value: "482913" },
    });
    fireEvent.click(getByRole("button", { name: /Confirmer mon compte/i }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        "/api/v1/auth/verify-email",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ email: "nouveau@exemple.com", code: "482913" }),
        })
      );
    });
    expect(getByText("Code de confirmation incorrect.")).toBeInTheDocument();
  });

  it("valide le code OTP à 6 chiffres dans VerifyEmailClient et affiche l'état confirmé", async () => {
    const fetchSpy = vi.spyOn(global, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: true,
          message: "Adresse e-mail confirmée avec succès.",
          data: { verified: true },
        }),
        { status: 200 }
      )
    );

    const { getByPlaceholderText, getByRole, getByText } = render(
      <VerifyEmailClient initialEmail="candidat@gmail.com" />
    );

    expect(getByPlaceholderText("nom@exemple.com")).toHaveValue("candidat@gmail.com");
    fireEvent.change(getByPlaceholderText("000000"), {
      target: { value: "654321" },
    });
    fireEvent.click(getByRole("button", { name: /Confirmer mon adresse e-mail/i }));

    await waitFor(() => {
      expect(getByText("Adresse e-mail confirmée")).toBeInTheDocument();
    });
    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/v1/auth/verify-email",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ email: "candidat@gmail.com", code: "654321" }),
      })
    );
    expect(getByRole("link", { name: /Accéder à mon espace/i })).toHaveAttribute(
      "href",
      "/mon-espace"
    );
    expect(mockRefresh).toHaveBeenCalled();
  });

  it("affiche l'interface anglaise complète et le sélecteur FR / EN dans LocaleProvider locale='en'", () => {
    const job = INITIAL_JOBS[0];
    const { getByText, getByRole, getAllByRole } = render(
      <LocaleProvider locale="en">
        <div>
          <SiteHeader
            syncIntervalMinutes={15}
            lastSyncLabel="just now"
            userRole={null}
            userName={null}
          />
          <CountryStatusBadge status="ouvert" />
          <JobCard job={job} />
        </div>
      </LocaleProvider>
    );

    expect(getByText("Actively open")).toBeInTheDocument();
    expect(getAllByRole("link", { name: /^FR$/i }).length).toBeGreaterThanOrEqual(1);
    expect(getAllByRole("link", { name: /^EN$/i }).length).toBeGreaterThanOrEqual(1);
    expect(getAllByRole("link", { name: /^Countries$/i })[0]).toHaveAttribute(
      "href",
      "/en/countries"
    );
    expect(getAllByRole("link", { name: /^Jobs$/i })[0]).toHaveAttribute(
      "href",
      "/en/jobs"
    );

    const enCvLink = getByRole("link", { name: /Resume for this job|Tailor CV/i });
    expect(enCvLink).toHaveAttribute(
      "href",
      expect.stringContaining(`/en/cv-studio?jobId=${encodeURIComponent(job.id)}`)
    );
  });
});

describe("Studio CV : modèles modernes et conformité programme", () => {
  it("propose une galerie de modèles modernes en création libre pour le Cameroun, sans cadre photo vide", () => {
    const { getByText, queryByText } = render(
      <CvStudioClient
        jobs={INITIAL_JOBS}
        programs={INITIAL_PROGRAMS}
        initialMode="free"
        initialStandard="cameroun"
        initialJobId={null}
      />
    );
    expect(getByText("Créer un CV libre")).toBeInTheDocument();
    expect(getByText("Moderne Bicolonne")).toBeInTheDocument();
    expect(getByText("Exécutif Prestige")).toBeInTheDocument();
    expect(queryByText("Photo pro")).not.toBeInTheDocument();
  });

  it("impose le modèle Canada ATS, bloque la photo et demande le paiement à l'étape finale sans crédit", () => {
    const { getByText, getByRole, queryByText } = render(
      <CvStudioClient
        jobs={INITIAL_JOBS}
        programs={INITIAL_PROGRAMS}
        initialMode="program"
        initialStandard="canada"
        initialJobId={null}
        initialProgramSlug="canada-entree-express"
      />
    );
    expect(getByText(/Modèle officiel imposé/i)).toBeInTheDocument();
    expect(getByText(/Photo bloquée automatiquement/i)).toBeInTheDocument();
    expect(queryByText("Moderne Bicolonne")).not.toBeInTheDocument();

    fireEvent.click(
      getByRole("button", { name: /Générer & Télécharger mon CV PDF \(Étape finale\)/i })
    );
    expect(
      getByText(/Dernière étape : télécharge ton CV PDF sans filigrane/i)
    ).toBeInTheDocument();
  });

  it("adapte automatiquement l'occupation A4 >= 90 % sur 1 page et sur 2 pages selon le choix du client", () => {
    const { container, getByRole, getByText } = render(
      <CvStudioClient
        jobs={INITIAL_JOBS}
        programs={INITIAL_PROGRAMS}
        initialMode="free"
        initialStandard="cameroun"
        initialJobId={null}
      />
    );

    const sheet = container.querySelector(".cv-print-sheet") as HTMLElement;
    expect(sheet).toBeInTheDocument();
    expect(sheet.getAttribute("data-target-pages")).toBe("1");
    expect(Number(sheet.getAttribute("data-occupancy-pct"))).toBeGreaterThanOrEqual(90);

    fireEvent.click(getByRole("button", { name: /2 pages \(Aérées/i }));

    expect(sheet.getAttribute("data-target-pages")).toBe("2");
    expect(Number(sheet.getAttribute("data-occupancy-pct"))).toBeGreaterThanOrEqual(90);
    expect(getByText("Page 1 / Page 2")).toBeInTheDocument();
  });
});

describe("Simulateur de coûts : options et postes adaptés par programme", () => {
  it("masque la case test de langue et adapte le libellé pour Lituanie MIGRIS et Émirats MOFAIC", () => {
    const { getByLabelText, getByText, queryByText } = render(
      <CostSimulatorClient
        countries={INITIAL_COUNTRIES}
        programs={INITIAL_PROGRAMS}
        initialProgramSlug="lituanie-permis-travail-migris"
        initialDepartureZone="afrique_centrale"
        hasAllAccessPass={true}
      />
    );

    expect(
      getByText("Apostille / légalisation & traductions certifiées")
    ).toBeInTheDocument();
    expect(queryByText(/TEF|IELTS|WES|Anabin/i)).not.toBeInTheDocument();
    expect(
      getByText(/Mon casier judiciaire et mon diplôme sont déjà apostillés et traduits/i)
    ).toBeInTheDocument();

    fireEvent.change(getByLabelText(/Choisis le pays et le programme/i), {
      target: { value: "emirats-visa-travail-green-visa" },
    });

    expect(
      getByText("Attestation / légalisation de diplôme MOFAIC")
    ).toBeInTheDocument();
    expect(queryByText(/TEF|IELTS|WES|Anabin/i)).not.toBeInTheDocument();
  });

  it("affiche IELTS/PTE sans TEF ni WES pour Nouvelle-Zélande AEWV et réinitialise les cases au changement", () => {
    const { getByLabelText, getByText, queryByText } = render(
      <CostSimulatorClient
        countries={INITIAL_COUNTRIES}
        programs={INITIAL_PROGRAMS}
        initialProgramSlug="canada-entree-express"
        initialDepartureZone="afrique_centrale"
      />
    );

    const langCheckbox = getByLabelText(
      /J'ai déjà passé mon test de langue/i
    ) as HTMLInputElement;
    fireEvent.click(langCheckbox);
    expect(langCheckbox.checked).toBe(true);

    fireEvent.change(getByLabelText(/Choisis le pays et le programme/i), {
      target: { value: "nouvelle-zelande-aewv" },
    });

    expect(
      getByText("Test d'anglais (IELTS / PTE) & traductions certifiées")
    ).toBeInTheDocument();
    expect(queryByText(/TEF|WES|Anabin/i)).not.toBeInTheDocument();

    const nzLangCheckbox = getByLabelText(
      /J'ai déjà mon test d'anglais \(IELTS \/ PTE\)/i
    ) as HTMLInputElement;
    expect(nzLangCheckbox.checked).toBe(false);
  });
});

describe("Point discret Admin (5 clics) & Gouvernance Super Admin UI", () => {
  it("supprime tout lien public Administration du header/footer et déclenche le gate au 5e clic", async () => {
    const fetchSpy = vi.spyOn(global, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ success: true, data: { unlocked: true } }), {
        status: 200,
      })
    );

    const { queryByText, getByTestId } = render(
      <div>
        <SiteHeader
          syncIntervalMinutes={15}
          lastSyncLabel="à l'instant"
          userRole="super_admin"
          userName="Fabrice William"
        />
        <SiteFooter syncIntervalMinutes={15} lastSyncLabel="à l'instant" userRole={null} />
      </div>
    );

    expect(queryByText(/Administration & Synchro/i)).not.toBeInTheDocument();
    expect(queryByText(/^Admin$/i)).not.toBeInTheDocument();

    const dot = getByTestId("discrete-admin-dot");
    for (let i = 0; i < 4; i += 1) {
      fireEvent.click(dot);
    }
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();

    fireEvent.click(dot);
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        "/api/v1/admin/gate",
        expect.objectContaining({ method: "POST" })
      );
    });
    expect(mockPush).toHaveBeenCalledWith("/admin");
  });

  it("redirige directement vers /admin au 5e clic quand fabricewilliam73@gmail.com (super_admin) est authentifié", async () => {
    const fetchSpy = vi.spyOn(global, "fetch");
    const { getByTestId } = render(
      <SiteFooter
        syncIntervalMinutes={15}
        lastSyncLabel="à l'instant"
        userRole="super_admin"
      />
    );

    const dot = getByTestId("discrete-admin-dot");
    for (let i = 0; i < 5; i += 1) {
      fireEvent.click(dot);
    }

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith("/admin");
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("affiche l'onglet Utilisateurs & Rôles uniquement au super_admin et masque admin@nichot.com", () => {
    const { queryByPlaceholderText } = render(
      <AdminPanelClient
        isAdminAuthenticated={false}
        initialSettings={null}
        initialLogs={[]}
        initialDbHealth={null}
        initialStats={null}
        initialOrders={[]}
      />
    );
    expect(queryByPlaceholderText("admin@nichot.com")).not.toBeInTheDocument();
    cleanup();

    const sampleUsers = [
      {
        id: "u-super",
        email: "fabricewilliam73@gmail.com",
        fullName: "Fabrice William",
        role: "super_admin" as const,
        originCountry: "cameroun",
        targetCountry: "canada",
        profession: "Fondateur",
        experienceYears: 6,
        languages: ["Français"],
        cvCredits: 10,
        hasAllAccessPass: true,
        unlockedProgramSlugs: [],
        emailVerified: true,
        emailVerifiedAt: new Date().toISOString(),
        verificationSentAt: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: "u-member",
        email: "candidat@exemple.com",
        fullName: "Samuel Ndongo",
        role: "user" as const,
        originCountry: "cameroun",
        targetCountry: "canada",
        profession: "Ingénieur",
        experienceYears: 4,
        languages: ["Français"],
        cvCredits: 1,
        hasAllAccessPass: false,
        unlockedProgramSlugs: [],
        emailVerified: true,
        emailVerifiedAt: new Date().toISOString(),
        verificationSentAt: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];

    const { getByRole, getByText } = render(
      <AdminPanelClient
        isAdminAuthenticated={true}
        currentUserRole="super_admin"
        currentUserId="u-super"
        initialUsers={sampleUsers}
        initialSettings={{
          id: "default",
          intervalMinutes: 15,
          autoSyncEnabled: true,
          syncJobsEnabled: true,
          syncProgramsEnabled: true,
          syncBlogCacheEnabled: true,
          lastSyncAt: new Date().toISOString(),
          nextSyncAt: new Date(Date.now() + 900_000).toISOString(),
          lastStatus: "success",
          updatedAt: new Date().toISOString(),
        }}
        initialLogs={[]}
        initialDbHealth={null}
        initialStats={{
          countriesCount: 16,
          programsCount: 13,
          jobsCount: 10,
          blogPostsCount: 16,
          ordersCount: 0,
          totalRevenueEur: 0,
          totalRevenueXaf: 0,
        }}
        initialOrders={[]}
      />
    );

    fireEvent.click(getByRole("button", { name: /Utilisateurs & Rôles/i }));
    expect(getByText("fabricewilliam73@gmail.com")).toBeInTheDocument();
    expect(getByRole("button", { name: /Nommer Admin/i })).toBeInTheDocument();
    expect(getByRole("button", { name: /Définir Super Admin/i })).toBeInTheDocument();
  });

  it("affiche le bouton dédié d'accès admin dans AccountPortalClient uniquement pour admin et super_admin (FR & EN)", () => {
    const baseUser = {
      id: "u-portal-1",
      email: "utilisateur@exemple.com",
      fullName: "Samuel Ndongo",
      role: "user" as const,
      originCountry: "cameroun",
      targetCountry: "canada",
      profession: "Ingénieur",
      experienceYears: 4,
      languages: ["Français"],
      cvCredits: 2,
      hasAllAccessPass: false,
      unlockedProgramSlugs: [],
      emailVerified: true,
      emailVerifiedAt: new Date().toISOString(),
      verificationSentAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const { queryByRole } = render(
      <AccountPortalClient
        initialUser={baseUser}
        initialCvs={[]}
        initialOrders={[]}
        countries={INITIAL_COUNTRIES}
        programs={[]}
        jobs={[]}
      />
    );
    expect(queryByRole("link", { name: /Ouvrir Panneau Admin/i })).not.toBeInTheDocument();
    cleanup();

    const { getByRole: getAdminRole } = render(
      <AccountPortalClient
        initialUser={{ ...baseUser, role: "admin" }}
        initialCvs={[]}
        initialOrders={[]}
        countries={INITIAL_COUNTRIES}
        programs={[]}
        jobs={[]}
      />
    );
    const frAdminBtn = getAdminRole("link", { name: /Ouvrir Panneau Admin/i });
    expect(frAdminBtn).toHaveAttribute("href", "/admin");
    cleanup();

    const { getByRole: getSuperAdminEnRole } = render(
      <LocaleProvider locale="en">
        <AccountPortalClient
          initialUser={{ ...baseUser, role: "super_admin" }}
          initialCvs={[]}
          initialOrders={[]}
          countries={INITIAL_COUNTRIES}
          programs={[]}
          jobs={[]}
        />
      </LocaleProvider>
    );
    const enSuperAdminBtn = getSuperAdminEnRole("link", { name: /Open Admin Panel/i });
    expect(enSuperAdminBtn).toHaveAttribute("href", "/en/admin");
  });
});

describe("Explorateur d'opportunités (Études, Bourses, Visiteur, Affaires)", () => {
  it("filtre par catégorie Études, Bourses, Visa Visiteur, Visa d'Affaires et par pays", () => {
    const localized = localizeOpportunities(INITIAL_OPPORTUNITIES, "fr");
    const { getByRole, getByText, queryByText } = render(
      <OpportunitiesExplorerClient
        opportunities={localized}
        countries={INITIAL_COUNTRIES}
        lastWeeklySyncLabel="14 déc. 2026"
      />
    );

    expect(getByText(/Mise à jour automatique chaque semaine/i)).toBeInTheDocument();
    expect(
      getByText("Visa Visiteur Dubaï / Émirats (30 ou 60 jours) : Prospection & Installation")
    ).toBeInTheDocument();

    fireEvent.click(getByRole("button", { name: /Visa d'Affaires/i }));
    expect(
      getByText("Visa d'Affaires Chine (Visa M) : Foire de Canton, Yiwu & Sourcing")
    ).toBeInTheDocument();
    expect(
      queryByText("Bourse Gouvernementale Chinoise (CSC) 100 % Financée")
    ).not.toBeInTheDocument();
  });

  it("verrouille l'auto-suivi opportunité par défaut et permet de cocher les étapes une fois débloqué", async () => {
    const fetchSpy = vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: {} }), { status: 200 })
    );
    const dubai = INITIAL_OPPORTUNITIES.find(
      (o) => o.slug === "visa-visiteur-dubai-emirats-30-60-jours"
    )!;
    const { getByText: getLockedText } = render(
      <OpportunityChecklistClient opportunitySlug={dubai.slug} steps={dubai.steps} />
    );
    expect(getLockedText(/Débloque le suivi complet/i)).toBeInTheDocument();
    cleanup();

    const { getAllByRole, getByText } = render(
      <OpportunityChecklistClient
        opportunitySlug={dubai.slug}
        steps={dubai.steps}
        initialUnlocked={true}
      />
    );

    expect(getByText("0 %")).toBeInTheDocument();
    const buttons = getAllByRole("button", { name: /C'est fait/i });
    fireEvent.click(buttons[0]);
    expect(getByText("33 %")).toBeInTheDocument();
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        "/api/v1/opportunities/progress",
        expect.objectContaining({ method: "POST" })
      );
    });
  });

  it("évite l'impasse quand un pays sans opportunité dédiée est pré-sélectionné et filtre les procédures travail", () => {
    const localized = localizeOpportunities(INITIAL_OPPORTUNITIES, "fr");
    const { getByText } = render(
      <OpportunitiesExplorerClient
        opportunities={localized}
        countries={INITIAL_COUNTRIES}
        initialCountrySlug="gabon"
      />
    );

    expect(
      getByText(/Pas encore de parcours Études, Bourses, Visiteur ou Affaires spécifique pour Gabon/i)
    ).toBeInTheDocument();
    expect(
      getByText("Visa Visiteur Dubaï / Émirats (30 ou 60 jours) : Prospection & Installation")
    ).toBeInTheDocument();

    cleanup();

    const { getByLabelText, getByText: getProcText, queryByText } = render(
      <ProceduresExplorerClient
        programs={INITIAL_PROGRAMS}
        countries={INITIAL_COUNTRIES}
      />
    );
    expect(getProcText("Entrée Express (Travailleurs Qualifiés)")).toBeInTheDocument();
    fireEvent.change(getByLabelText(/Choisir un pays/i), {
      target: { value: "emirats" },
    });
    expect(
      getProcText("Visa de Travail Émirats & Green Visa 5 ans (Dubaï / Abou Dabi)")
    ).toBeInTheDocument();
    expect(queryByText("Entrée Express (Travailleurs Qualifiés)")).not.toBeInTheDocument();
  });

  it("simule les coûts d'un visa visiteur Dubaï dans le simulateur sans test de langue ni offre d'emploi", () => {
    const localized = localizeOpportunities(INITIAL_OPPORTUNITIES, "fr");
    const { getByText, queryByText } = render(
      <CostSimulatorClient
        countries={INITIAL_COUNTRIES}
        programs={INITIAL_PROGRAMS}
        opportunities={localized}
        initialProgramSlug="visa-visiteur-dubai-emirats-30-60-jours"
        initialDepartureZone="afrique_centrale"
      />
    );

    expect(queryByText(/J'ai une offre d'emploi/i)).not.toBeInTheDocument();
    expect(queryByText(/Test de langue/i)).not.toBeInTheDocument();
    expect(getByText(/Débloquer le détail/i)).toBeInTheDocument();
  });
});

describe("Catalogue des Pays (/pays et /en/countries) : UX mobile & filtres", () => {
  it("affiche salaires, délais, recherche par nom de visa, filtres par objectif et réinitialisation sans '0 parcours structuré(s)'", () => {
    const localizedOpps = localizeOpportunities(INITIAL_OPPORTUNITIES, "fr");
    const {
      getByLabelText,
      getByRole,
      getByText,
      queryByText,
      getAllByRole,
    } = render(
      <CountryCatalogClient
        countries={INITIAL_COUNTRIES}
        programs={INITIAL_PROGRAMS}
        opportunities={localizedOpps}
        jobCountByCountry={{ canada: 4, gabon: 2 }}
        visitorCountrySlug="gabon"
      />
    );

    expect(queryByText(/0 parcours structuré/i)).not.toBeInTheDocument();
    expect(getByText("Votre pays")).toBeInTheDocument();
    expect(getByText("Offres (4)")).toBeInTheDocument();

    // Recherche par nom de programme (Chancenkarte -> Allemagne)
    const searchInput = getByLabelText(/Chercher un pays/i);
    fireEvent.change(searchInput, { target: { value: "Chancenkarte" } });
    expect(getByText("Allemagne")).toBeInTheDocument();
    expect(queryByText("Canada")).not.toBeInTheDocument();

    // Effacer la recherche via le bouton dédié
    fireEvent.click(getByRole("button", { name: /Effacer la recherche/i }));
    expect(getByText("Canada")).toBeInTheDocument();

    // Filtre par objectif : Études, bourses & visite
    fireEvent.click(getByRole("button", { name: /Études, bourses & visite/i }));
    expect(getByText("Émirats / Dubaï")).toBeInTheDocument();
    expect(queryByText("Gabon")).not.toBeInTheDocument();

    // Réinitialiser tous les filtres
    fireEvent.click(getByRole("button", { name: /Réinitialiser/i }));
    expect(getByText("Gabon")).toBeInTheDocument();

    // Expansion des parcours cachés sur une carte comportant >2 programmes
    const expandButtons = getAllByRole("button", { name: /autre.*parcours/i });
    expect(expandButtons.length).toBeGreaterThanOrEqual(1);
    fireEvent.click(expandButtons[0]);
    expect(getByRole("button", { name: /Réduire la liste/i })).toBeInTheDocument();
  });

  it("rend l'interface anglaise complète du catalogue pays dans LocaleProvider locale='en'", () => {
    const enCountries = localizeCountries(INITIAL_COUNTRIES, "en");
    const enPrograms = localizePrograms(INITIAL_PROGRAMS, "en");
    const enOpps = localizeOpportunities(INITIAL_OPPORTUNITIES, "en");

    const { getByText, getByLabelText, queryByText } = render(
      <LocaleProvider locale="en">
        <CountryCatalogClient
          countries={enCountries}
          programs={enPrograms}
          opportunities={enOpps}
          jobCountByCountry={{ canada: 3 }}
          visitorCountrySlug="canada"
        />
      </LocaleProvider>
    );

    expect(getByText("Your country")).toBeInTheDocument();
    expect(getByText("Jobs (3)")).toBeInTheDocument();
    expect(getByLabelText(/Sort countries/i)).toBeInTheDocument();
    expect(queryByText("Fiche Pays")).not.toBeInTheDocument();
  });
});

describe("Réaction instantanée au clic, prefetch d'intention et squelette de transition", () => {
  it("filtre correctement les liens internes éligibles au prefetch instantané", () => {
    const internalAnchor = document.createElement("a");
    internalAnchor.setAttribute("href", "/pays/canada?tab=visas");
    expect(resolveInternalNavTarget(internalAnchor, "/")).toBe("/pays/canada?tab=visas");

    const sameRouteAnchor = document.createElement("a");
    sameRouteAnchor.setAttribute("href", "/");
    expect(resolveInternalNavTarget(sameRouteAnchor, "/")).toBeNull();

    const externalAnchor = document.createElement("a");
    externalAnchor.setAttribute("href", "https://example.com/offres");
    expect(resolveInternalNavTarget(externalAnchor, "/")).toBeNull();

    const adminAnchor = document.createElement("a");
    adminAnchor.setAttribute("href", "/admin");
    expect(resolveInternalNavTarget(adminAnchor, "/")).toBeNull();

    const hashAnchor = document.createElement("a");
    hashAnchor.setAttribute("href", "#postuler");
    expect(resolveInternalNavTarget(hashAnchor, "/emplois/dev")).toBeNull();
  });

  it("précharge au survol/toucher et affiche immédiatement la barre de progression au clic", async () => {
    const { getByRole, queryByRole } = render(
      <div>
        <NavigationFeedback />
        <Link href="/pays">Pays</Link>
      </div>
    );

    expect(queryByRole("progressbar")).not.toBeInTheDocument();

    const link = getByRole("link", { name: "Pays" });
    fireEvent.pointerEnter(link);
    expect(mockPrefetch).toHaveBeenCalledWith("/pays");

    fireEvent.click(link);
    await waitFor(() => {
      expect(getByRole("progressbar")).toBeInTheDocument();
    });
  });

  it("déclenche la barre de progression lors d'une navigation impérative", async () => {
    const { getByRole } = render(<NavigationFeedback />);
    dispatchNavigationStart();
    await waitFor(() => {
      expect(getByRole("progressbar")).toBeInTheDocument();
    });
  });

  it("active immédiatement l'onglet cliqué dans SiteHeader et MobileBottomNav", () => {
    const { getAllByRole } = render(
      <div>
        <SiteHeader
          syncIntervalMinutes={15}
          lastSyncLabel="à l'instant"
          userRole={null}
          userName={null}
        />
        <MobileBottomNav />
      </div>
    );

    const jobsLinks = getAllByRole("link", { name: /^Emplois$/i });
    expect(jobsLinks.length).toBeGreaterThanOrEqual(2);
    fireEvent.click(jobsLinks[0]);
    expect(jobsLinks[0].className).toContain("bg-[#0F2A4A]");
    expect(jobsLinks[0].className).toContain("text-white");
  });

  it("précharge la destination dans GuidedStartAssistant et affiche un retour immédiat à l'envoi", async () => {
    const { getByRole } = render(<GuidedStartAssistant countries={INITIAL_COUNTRIES} />);

    const submitButton = getByRole("button", { name: /Voir les résultats maintenant/i });
    fireEvent.mouseEnter(submitButton);
    expect(mockPrefetch).toHaveBeenCalledWith("/emplois?country=canada");

    fireEvent.click(submitButton);
    await waitFor(() => {
      expect(getByRole("button", { name: /Ouverture en cours/i })).toBeInTheDocument();
    });
    expect(mockPush).toHaveBeenCalledWith("/emplois?country=canada");
  });

  it("rend le squelette RootLoading immédiatement sans erreur", () => {
    const { container } = render(<RootLoading />);
    const busyEl = container.querySelector('[aria-busy="true"]');
    expect(busyEl).toBeInTheDocument();
  });
});

describe("Interface Admin Tarifs & Prix et affichage dynamique des tarifs", () => {
  it("permet à l'administrateur de configurer les packs globaux, taux de change, programmes et opportunités depuis Tarifs & Prix", async () => {
    const defaults = cloneDefaultPlatformPricing();
    const fetchSpy = vi.spyOn(global, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: true,
          message: "Tarifs globaux et taux de change enregistrés et appliqués immédiatement.",
          data: {
            pricing: {
              ...defaults,
              products: {
                ...defaults.products,
                cv_pro: { ...defaults.products.cv_pro, eur: 14, xaf: 8900 },
              },
            },
          },
        }),
        { status: 200 }
      )
    );

    const { getByRole, getByText, getByLabelText } = render(
      <AdminPanelClient
        isAdminAuthenticated={true}
        currentUserRole="admin"
        currentUserId="admin-1"
        initialSettings={{
          id: "default",
          intervalMinutes: 720,
          autoSyncEnabled: true,
          syncJobsEnabled: true,
          syncProgramsEnabled: true,
          syncBlogCacheEnabled: true,
          lastSyncAt: new Date().toISOString(),
          nextSyncAt: new Date(Date.now() + 3600_000).toISOString(),
          lastStatus: "success",
          updatedAt: new Date().toISOString(),
        }}
        initialLogs={[]}
        initialDbHealth={null}
        initialStats={{
          countriesCount: 16,
          programsCount: 13,
          jobsCount: 10,
          blogPostsCount: 16,
          ordersCount: 0,
          totalRevenueEur: 0,
          totalRevenueXaf: 0,
        }}
        initialOrders={[]}
        initialPricing={defaults}
        initialProgramPricing={INITIAL_PROGRAMS.slice(0, 2).map((p) => ({
          id: p.id,
          slug: p.slug,
          countrySlug: p.countrySlug,
          name: p.name,
          category: p.category,
          isPaidGuide: p.isPaidGuide,
          guidePriceEur: p.guidePriceEur,
          guidePriceXaf: p.guidePriceXaf,
          updatedAt: p.updatedAt,
        }))}
        initialOpportunityPricing={INITIAL_OPPORTUNITIES.slice(0, 2).map((o) => ({
          id: o.id,
          slug: o.slug,
          countrySlug: o.countrySlug,
          title: o.title,
          category: o.category,
          isPaidGuide: true,
          guidePriceEur: 15,
          guidePriceXaf: 9900,
          updatedAt: o.updatedAt,
        }))}
      />
    );

    fireEvent.click(getByRole("button", { name: /Tarifs & Prix/i }));
    expect(
      getByText(/Pilotage Centralisé de Tous les Tarifs/i)
    ).toBeInTheDocument();

    const cvEurInput = document.getElementById("price-eur-cv_pro") as HTMLInputElement;
    const cvXafInput = document.getElementById("price-xaf-cv_pro") as HTMLInputElement;
    expect(cvEurInput.value).toBe("8");
    expect(cvXafInput.value).toBe("4900");

    fireEvent.change(cvEurInput, { target: { value: "14" } });
    fireEvent.change(cvXafInput, { target: { value: "8900" } });

    fireEvent.click(getByRole("button", { name: /Enregistrer tous les packs globaux/i }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        "/api/v1/admin/pricing",
        expect.objectContaining({ method: "PATCH" })
      );
    });
    expect(
      getByText(/Tarifs globaux et taux de change enregistrés/i)
    ).toBeInTheDocument();

    fireEvent.click(getByRole("button", { name: /2\. Taux de change/i }));
    expect(getByLabelText(/1 EUR = \? Franc CFA/i)).toBeInTheDocument();

    fireEvent.click(getByRole("button", { name: /3\. Programmes Pays/i }));
    expect(getByText(INITIAL_PROGRAMS[0].name)).toBeInTheDocument();

    fireEvent.click(getByRole("button", { name: /4\. Opportunités/i }));
    expect(getByText(INITIAL_OPPORTUNITIES[0].title)).toBeInTheDocument();
  });

  it("affiche les tarifs configurés dynamiquement dans PricingCheckoutClient", () => {
    const customPricing = cloneDefaultPlatformPricing();
    customPricing.products.cv_pro.eur = 11;
    customPricing.products.cv_pro.xaf = 6900;
    customPricing.products.horizon_pass.eur = 45;
    customPricing.products.horizon_pass.xaf = 29000;

    const { getByText } = render(
      <PricingCheckoutClient pricing={customPricing} />
    );

    expect(getByText("6 900 FCFA")).toBeInTheDocument();
    expect(getByText("29 000 FCFA")).toBeInTheDocument();
  });

  it("adapte et met à l'échelle l'aperçu 'Voir mon CV' sur écran mobile (375px) sans débordement", () => {
    const rectSpy = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockImplementation(function (this: HTMLElement) {
        if (this.classList?.contains("cv-sheet-viewport")) {
          return {
            width: 347,
            height: 490,
            top: 0,
            left: 0,
            right: 347,
            bottom: 490,
            x: 0,
            y: 0,
            toJSON: () => ({}),
          } as DOMRect;
        }
        return {
          width: 347,
          height: 100,
          top: 0,
          left: 0,
          right: 347,
          bottom: 100,
          x: 0,
          y: 0,
          toJSON: () => ({}),
        } as DOMRect;
      });

    const { container, getByRole } = render(
      <CvStudioClient
        jobs={INITIAL_JOBS}
        programs={INITIAL_PROGRAMS}
        initialMode="free"
        initialStandard="cameroun"
        initialJobId={null}
      />
    );

    const previewTabBtn = getByRole("button", { name: /2\. Voir mon CV/i });
    fireEvent.click(previewTabBtn);

    const viewport = container.querySelector(".cv-sheet-viewport") as HTMLElement;
    const stage = container.querySelector(".cv-sheet-scale-stage") as HTMLElement;
    const printContainer = container.querySelector(".cv-print-container") as HTMLElement;
    const previewSection = printContainer?.closest("section") as HTMLElement;
    const mainGrid = previewSection?.parentElement as HTMLElement;

    expect(mainGrid.className).toContain("grid-cols-1");
    expect(previewSection.className).toContain("min-w-0");
    expect(previewSection.className).not.toContain("hidden");
    expect(printContainer.className).toContain("overflow-hidden");
    expect(viewport.className).toContain("overflow-hidden");
    expect(viewport.className).toContain("min-w-0");
    expect(stage.style.position).toBe("absolute");
    expect(stage.style.transform).toMatch(/^scale\(0\.4/);

    rectSpy.mockRestore();
  });

  it("bloque Ctrl+P et démonte la feuille CV sur desktop pendant beforeprint tant que non payé, et propose paiement à l'acte vs pack vs abonnement mensuel", async () => {
    const { container, queryByRole, getByRole, getByText } = render(
      <CvStudioClient
        jobs={INITIAL_JOBS}
        programs={INITIAL_PROGRAMS}
        initialMode="free"
        initialStandard="cameroun"
        initialJobId={null}
      />
    );

    expect(document.body.getAttribute("data-cv-export-locked")).toBe("true");
    expect(container.querySelector(".cv-print-sheet")).toBeInTheDocument();

    // 1. Ctrl+P sur desktop ouvre la barrière de paiement sans laisser imprimer
    const ctrlPEvent = new KeyboardEvent("keydown", {
      key: "p",
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    });
    await act(async () => {
      window.dispatchEvent(ctrlPEvent);
    });
    expect(ctrlPEvent.defaultPrevented).toBe(true);
    expect(
      getByRole("dialog", { name: /Débloquer l'export PDF du CV/i })
    ).toBeInTheDocument();
    expect(getByText(/Paiement unique \(ce CV seul\)/i)).toBeInTheDocument();
    expect(getByText(/Pack plusieurs CV/i)).toBeInTheDocument();
    expect(getByText(/Abonnement Mensuel Tout-Accès/i)).toBeInTheDocument();

    // 2. Menu Imprimer du navigateur (beforeprint / afterprint) démonte la feuille CV du DOM
    act(() => {
      window.dispatchEvent(new Event("beforeprint"));
    });
    expect(container.querySelector(".cv-print-sheet")).not.toBeInTheDocument();

    await act(async () => {
      window.dispatchEvent(new Event("afterprint"));
    });
    expect(container.querySelector(".cv-print-sheet")).toBeInTheDocument();

    // Fermer la modale proprement
    fireEvent.click(getByRole("button", { name: /^Fermer$/i }));
    expect(
      queryByRole("dialog", { name: /Débloquer l'export PDF du CV/i })
    ).not.toBeInTheDocument();
  });

  it("normalise une configuration tarifaire incomplète (cache ancien) sans erreur undefined .eur dans CvStudioClient, CostSimulatorClient, JobApplyClient et PricingCheckoutClient", () => {
    const defaults = cloneDefaultPlatformPricing();
    const legacyPartialPricing = {
      id: "default",
      products: {
        cv_pro: defaults.products.cv_pro,
        horizon_pass: defaults.products.horizon_pass,
        expert_review: defaults.products.expert_review,
        program_pack: defaults.products.program_pack,
        opportunity_pack: defaults.products.opportunity_pack,
      },
      exchangeRates: defaults.exchangeRates,
      updatedBy: null,
      updatedAt: defaults.updatedAt,
    } as unknown as typeof defaults;

    const { getByText: getCvText } = render(
      <CvStudioClient
        jobs={INITIAL_JOBS}
        programs={INITIAL_PROGRAMS}
        initialMode="free"
        initialStandard="cameroun"
        initialJobId={null}
        pricing={legacyPartialPricing}
      />
    );
    expect(getCvText("Créer un CV libre")).toBeInTheDocument();
    cleanup();

    const { getByText: getSimText } = render(
      <CostSimulatorClient
        countries={INITIAL_COUNTRIES}
        programs={INITIAL_PROGRAMS}
        initialProgramSlug="canada-entree-express"
        initialDepartureZone="afrique_centrale"
        pricing={legacyPartialPricing}
      />
    );
    expect(getSimText(/Débloquer le détail/i)).toBeInTheDocument();
    cleanup();

    const { getByText: getJobText } = render(
      <JobApplyClient
        job={INITIAL_JOBS[0]}
        contactEmail={INITIAL_JOBS[0].contactEmail!}
        initialUser={null}
        savedCvs={[]}
        canApplyDirect={false}
        pricing={legacyPartialPricing}
      />
    );
    expect(getJobText(/Débloque la candidature directe/i)).toBeInTheDocument();
    cleanup();

    const { getByText: getPricingText } = render(
      <PricingCheckoutClient pricing={legacyPartialPricing} />
    );
    expect(getPricingText("CV Unique à l'acte (1 CV + lettre)")).toBeInTheDocument();
  });

  it("affiche l'onglet Analytics & Statistiques dans AdminPanelClient (FR & EN) avec filtres et export CSV", async () => {
    const sampleAnalytics = {
      generatedAt: "2026-12-20T09:00:00.000Z",
      range: "7d" as const,
      localeFilter: "all" as const,
      categoryFilter: "all",
      firstParty: {
        range: "7d" as const,
        since: "2026-12-13T09:00:00.000Z",
        until: "2026-12-20T09:00:00.000Z",
        granularity: "day" as const,
        summary: {
          pageViews: 1240,
          pageViewsDeltaPct: 18.5,
          uniqueVisitors: 410,
          visitorsDeltaPct: 12,
          sessions: 520,
          totalActions: 95,
          actionsDeltaPct: 22,
          pagesPerSession: 2.38,
          bounceRatePct: 38.4,
          activeNowVisitors: 7,
        },
        series: [
          {
            bucket: "2026-12-19T00:00:00.000Z",
            label: "19 déc.",
            pageViews: 320,
            visitors: 110,
            actions: 24,
            paidOrders: 3,
            revenueXaf: 24700,
            revenueEur: 38,
          },
          {
            bucket: "2026-12-20T00:00:00.000Z",
            label: "20 déc.",
            pageViews: 410,
            visitors: 140,
            actions: 31,
            paidOrders: 5,
            revenueXaf: 41500,
            revenueEur: 64,
          },
        ],
        topPages: [
          {
            path: "/pays/canada",
            routeGroup: "countries",
            locale: "fr" as const,
            views: 380,
            visitors: 210,
            sharePct: 30.6,
          },
        ],
        routeGroups: [
          {
            routeGroup: "countries",
            views: 500,
            visitors: 280,
            sharePct: 40.3,
          },
        ],
        topActions: [
          {
            eventName: "cv_generated",
            category: "cv" as const,
            count: 34,
            uniqueVisitors: 29,
            sharePct: 35.8,
          },
        ],
        topCountries: [
          {
            countryCode: "CM",
            visits: 520,
            visitors: 190,
            sharePct: 41.9,
          },
        ],
        topReferrers: [
          { key: "google.com", count: 490, visitors: 220, sharePct: 39.5 },
        ],
        topUtmSources: [],
        devices: [{ key: "mobile", count: 800, visitors: 280, sharePct: 64.5 }],
        browsers: [{ key: "Chrome", count: 720, visitors: 250, sharePct: 58.1 }],
        operatingSystems: [{ key: "Android", count: 610, visitors: 210, sharePct: 49.2 }],
        locales: [
          { key: "fr", count: 940, visitors: 310, sharePct: 75.8 },
          { key: "en", count: 300, visitors: 100, sharePct: 24.2 },
        ],
        business: {
          newUsersCount: 42,
          verifiedUsersCount: 36,
          totalUsersAllTime: 310,
          verificationRatePct: 85.7,
          cvProfilesCount: 34,
          avgAtsScore: 82,
          jobApplicationsCount: 19,
          procedureUpdatesCount: 12,
          totalOrdersCount: 11,
          paidOrdersCount: 8,
          pendingOrdersCount: 2,
          failedOrdersCount: 1,
          checkoutConversionPct: 72.7,
          revenueXaf: 66200,
          revenueEur: 102,
          avgOrderXaf: 8275,
          revenueByProduct: [
            {
              productType: "cv_pro" as const,
              ordersCount: 5,
              revenueXaf: 24500,
              revenueEur: 40,
              sharePct: 37,
            },
          ],
          revenueByMethod: [
            { key: "mobile_money", count: 6, visitors: 6, sharePct: 75 },
          ],
          funnel: [
            { key: "visitors", count: 410, conversionFromPrevPct: null, conversionFromStartPct: 100 },
            { key: "signups", count: 42, conversionFromPrevPct: 10.2, conversionFromStartPct: 10.2 },
            { key: "verified_emails", count: 36, conversionFromPrevPct: 85.7, conversionFromStartPct: 8.8 },
            { key: "cv_generated", count: 34, conversionFromPrevPct: 94.4, conversionFromStartPct: 8.3 },
            { key: "job_applications", count: 19, conversionFromPrevPct: 55.9, conversionFromStartPct: 4.6 },
            { key: "checkout_started", count: 11, conversionFromPrevPct: 57.9, conversionFromStartPct: 2.7 },
            { key: "paid_orders", count: 8, conversionFromPrevPct: 72.7, conversionFromStartPct: 2 },
          ],
        },
        recentEvents: [
          {
            id: "evt-ui-1",
            eventType: "action" as const,
            eventName: "cv_generated",
            category: "cv" as const,
            path: "/cv-studio",
            routeGroup: "cv-studio",
            locale: "fr" as const,
            visitorHash: "vh-1",
            sessionId: "ss-1",
            userId: null,
            countryCode: "CM",
            referrerHost: "google.com",
            utmSource: null,
            utmMedium: null,
            utmCampaign: null,
            deviceType: "mobile" as const,
            browser: "Chrome",
            os: "Android",
            metadata: { standardCountry: "canada" },
            createdAt: "2026-12-20T08:45:00.000Z",
          },
        ],
      },
      vercel: {
        status: "not_configured" as const,
        configured: false,
        projectId: null,
        dashboardUrl: "https://vercel.com/dashboard",
        messageFr: "Configurez VERCEL_API_TOKEN et VERCEL_PROJECT_ID.",
        messageEn: "Configure VERCEL_API_TOKEN and VERCEL_PROJECT_ID.",
        fetchedAt: "2026-12-20T09:00:00.000Z",
        summary: { pageviews: 0, visitors: 0, customEventsCount: 0, customEventsAvailable: false },
        series: [],
        topPages: [],
        topCountries: [],
        topReferrers: [],
        devices: [],
        browsers: [],
        operatingSystems: [],
        customEvents: [],
      },
    };

    const fetchSpy = vi.spyOn(global, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: true,
          data: { ...sampleAnalytics, range: "30d" },
        }),
        { status: 200 }
      )
    );

    const { getByText, getByRole } = render(
      <AdminPanelClient
        isAdminAuthenticated={true}
        currentUserRole="super_admin"
        currentUserId="u-super"
        initialSettings={null}
        initialLogs={[]}
        initialDbHealth={null}
        initialStats={null}
        initialOrders={[]}
        initialAnalytics={sampleAnalytics}
      />
    );

    expect(getByText(/Analytics & Statistiques en Temps Réel/i)).toBeInTheDocument();
    expect(getByText(/Script Vercel Web Analytics actif/i)).toBeInTheDocument();
    expect(getByText("/pays/canada")).toBeInTheDocument();
    expect(getByText(/Entonnoir de conversion/i)).toBeInTheDocument();
    expect(getByRole("link", { name: /Exporter CSV/i })).toHaveAttribute(
      "href",
      expect.stringContaining("/api/v1/admin/analytics?range=7d")
    );
    expect(getByRole("button", { name: /Purger > 90j/i })).toBeInTheDocument();

    fireEvent.click(getByRole("button", { name: "30 jours" }));
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining("/api/v1/admin/analytics?range=30d"),
        expect.objectContaining({ cache: "no-store" })
      );
    });
    cleanup();

    const { getByText: getEnText } = render(
      <LocaleProvider locale="en">
        <AdminPanelClient
          isAdminAuthenticated={true}
          currentUserRole="admin"
          currentUserId="u-adm"
          initialSettings={null}
          initialLogs={[]}
          initialDbHealth={null}
          initialStats={null}
          initialOrders={[]}
          initialAnalytics={sampleAnalytics}
        />
      </LocaleProvider>
    );
    expect(getEnText(/Analytics & Statistics Console/i)).toBeInTheDocument();
    expect(getEnText(/Vercel Web Analytics tracker active/i)).toBeInTheDocument();
    expect(getEnText(/Conversion funnel/i)).toBeInTheDocument();
  });

  it("supprime le pied de page SiteFooter sur /admin et /en/admin", () => {
    mockPathname = "/admin";
    const { container: frAdminContainer } = render(
      <SiteFooter syncIntervalMinutes={15} lastSyncLabel="à l'instant" userRole="super_admin" />
    );
    expect(frAdminContainer.querySelector("footer")).toBeNull();
    cleanup();

    mockPathname = "/en/admin";
    const { container: enAdminContainer } = render(
      <SiteFooter syncIntervalMinutes={15} lastSyncLabel="just now" userRole="admin" />
    );
    expect(enAdminContainer.querySelector("footer")).toBeNull();
  });

  it("permet de consulter en un clic les visiteurs uniques du jour, de la semaine ou sur une période custom", async () => {
    const customSample = {
      generatedAt: "2026-12-20T09:00:00.000Z",
      range: "7d" as const,
      localeFilter: "all" as const,
      categoryFilter: "all",
      firstParty: {
        range: "7d" as const,
        since: "2026-12-13T00:00:00.000Z",
        until: "2026-12-20T09:00:00.000Z",
        granularity: "day" as const,
        quickVisitors: { today: 18, week: 142 },
        summary: {
          pageViews: 420,
          pageViewsDeltaPct: 12,
          uniqueVisitors: 142,
          visitorsDeltaPct: 8,
          sessions: 190,
          totalActions: 35,
          actionsDeltaPct: 5,
          pagesPerSession: 2.2,
          bounceRatePct: 35,
          activeNowVisitors: 4,
        },
        series: [],
        topPages: [],
        routeGroups: [],
        topActions: [],
        topCountries: [],
        topReferrers: [],
        topUtmSources: [],
        devices: [],
        browsers: [],
        operatingSystems: [],
        locales: [],
        business: {
          newUsersCount: 10,
          verifiedUsersCount: 8,
          totalUsersAllTime: 100,
          verificationRatePct: 80,
          cvProfilesCount: 5,
          avgAtsScore: 80,
          jobApplicationsCount: 3,
          procedureUpdatesCount: 4,
          totalOrdersCount: 2,
          paidOrdersCount: 2,
          pendingOrdersCount: 0,
          failedOrdersCount: 0,
          checkoutConversionPct: 100,
          revenueXaf: 15000,
          revenueEur: 23,
          avgOrderXaf: 7500,
          revenueByProduct: [],
          revenueByMethod: [],
          funnel: [],
        },
        recentEvents: [],
      },
      vercel: {
        status: "not_configured" as const,
        configured: false,
        projectId: null,
        dashboardUrl: "https://vercel.com/dashboard",
        messageFr: "Non configuré",
        messageEn: "Not configured",
        fetchedAt: "2026-12-20T09:00:00.000Z",
        summary: { pageviews: 0, visitors: 0, customEventsCount: 0, customEventsAvailable: false },
        series: [],
        topPages: [],
        topCountries: [],
        topReferrers: [],
        devices: [],
        browsers: [],
        operatingSystems: [],
        customEvents: [],
      },
    };

    const fetchSpy = vi
      .spyOn(global, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            data: {
              ...customSample,
              range: "today",
              firstParty: {
                ...customSample.firstParty,
                range: "today",
                summary: { ...customSample.firstParty.summary, uniqueVisitors: 18 },
              },
            },
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            data: {
              ...customSample,
              range: "week",
              firstParty: {
                ...customSample.firstParty,
                range: "week",
                summary: { ...customSample.firstParty.summary, uniqueVisitors: 142 },
              },
            },
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            data: {
              ...customSample,
              range: "custom",
              customFrom: "2026-12-01",
              customTo: "2026-12-10",
              firstParty: {
                ...customSample.firstParty,
                range: "custom",
                customFrom: "2026-12-01",
                customTo: "2026-12-10",
                summary: { ...customSample.firstParty.summary, uniqueVisitors: 77 },
              },
            },
          }),
          { status: 200 }
        )
      );

    const { getByLabelText, getByRole, getByTestId } = render(
      <AdminPanelClient
        isAdminAuthenticated={true}
        currentUserRole="super_admin"
        currentUserId="u-super"
        initialSettings={null}
        initialLogs={[]}
        initialDbHealth={null}
        initialStats={null}
        initialOrders={[]}
        initialAnalytics={customSample}
      />
    );

    // 1 click on Today's visitors
    fireEvent.click(getByRole("button", { name: /Visiteurs du jour/i }));
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining("/api/v1/admin/analytics?range=today"),
        expect.objectContaining({ cache: "no-store" })
      );
    });
    expect(getByTestId("quick-unique-visitors-count")).toHaveTextContent("18");

    // 1 click on This week's visitors
    fireEvent.click(getByRole("button", { name: /Visiteurs de la semaine/i }));
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining("/api/v1/admin/analytics?range=week"),
        expect.objectContaining({ cache: "no-store" })
      );
    });
    expect(getByTestId("quick-unique-visitors-count")).toHaveTextContent("142");

    // 1 click to open Custom period, set dates and apply
    fireEvent.click(getByRole("button", { name: /Période personnalisée/i }));
    fireEvent.change(getByLabelText("Date de début"), { target: { value: "2026-12-01" } });
    fireEvent.change(getByLabelText("Date de fin"), { target: { value: "2026-12-10" } });
    fireEvent.click(getByRole("button", { name: /Appliquer la période/i }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining("range=custom"),
        expect.objectContaining({ cache: "no-store" })
      );
    });
    expect(fetchSpy).toHaveBeenLastCalledWith(
      expect.stringContaining("from=2026-12-01&to=2026-12-10"),
      expect.objectContaining({ cache: "no-store" })
    );
    expect(getByTestId("quick-unique-visitors-count")).toHaveTextContent("77");
  });
});

describe("Couverture complète des 15 pays occidentaux & auto-détection du pays visiteur", () => {
  const WESTERN_SLUGS = [
    "canada",
    "france",
    "allemagne",
    "royaume-uni",
    "usa",
    "suisse",
    "belgique",
    "luxembourg",
    "espagne",
    "pays-bas",
    "irlande",
    "portugal",
    "lituanie",
    "australie",
    "nouvelle-zelande",
  ];

  it("expose les 15 pays occidentaux dans GuidedStartAssistant et redirige vers le pays sélectionné", async () => {
    const { getByLabelText, getByRole } = render(
      <GuidedStartAssistant countries={INITIAL_COUNTRIES} />
    );

    const countrySelect = getByLabelText(/Toutes les destinations/i) as HTMLSelectElement;
    const optionValues = Array.from(countrySelect.options).map((o) => o.value);
    for (const slug of WESTERN_SLUGS) {
      expect(optionValues, `Manquant dans GuidedStartAssistant: ${slug}`).toContain(slug);
    }

    fireEvent.change(countrySelect, { target: { value: "suisse" } });
    expect(countrySelect.closest("form")?.textContent).toMatch(/Prochaine étape.*Suisse/i);
    fireEvent.click(getByRole("button", { name: /Voir les résultats maintenant/i }));
    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith("/emplois?country=suisse");
    });
  });

  it("affiche les liens vers les 18 pays à programmes et le lien vers les 22 pays dans SiteFooter", () => {
    const { container } = render(
      <SiteFooter syncIntervalMinutes={720} lastSyncLabel="à l'instant" userRole={null} />
    );

    const hrefs = Array.from(container.querySelectorAll("a")).map((a) =>
      a.getAttribute("href")
    );
    for (const slug of [...WESTERN_SLUGS, "emirats", "chine", "russie"]) {
      expect(hrefs, `Lien manquant dans SiteFooter: /pays/${slug}`).toContain(`/pays/${slug}`);
    }
    expect(hrefs).toContain("/pays");
  });

  it("détecte automatiquement le pays côté client (initialSource='default'), met à jour le sélecteur et adapte la devise sans écraser un choix manuel", async () => {
    window.sessionStorage.clear();
    window.localStorage.clear();

    const fetchSpy = vi.spyOn(global, "fetch").mockImplementation(async (input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/api/v1/preferences/country") && (!init?.method || init.method === "GET")) {
        return new Response(
          JSON.stringify({
            success: true,
            data: { visitorCountry: "france", source: "geo-header", isoCode: "FR" },
          }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({ success: true, data: { visitorCountry: "france" } }), {
        status: 200,
      });
    });

    const { getByLabelText } = render(
      <VisitorCountryProvider initialCountrySlug="gabon" initialSource="default">
        <CurrencyProvider defaultCurrency="XAF">
          <SiteHeader
            syncIntervalMinutes={720}
            lastSyncLabel="à l'instant"
            userRole={null}
            userName={null}
          />
        </CurrencyProvider>
      </VisitorCountryProvider>
    );

    const countrySelect = getByLabelText(/Pays du visiteur/i) as HTMLSelectElement;
    const currencySelect = getByLabelText(/Devise d'affichage/i) as HTMLSelectElement;

    await waitFor(() => {
      expect(countrySelect.value).toBe("france");
      expect(currencySelect.value).toBe("EUR");
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/v1/preferences/country",
      expect.objectContaining({ method: "GET" })
    );

    // Préserve le choix manuel de devise
    cleanup();
    window.sessionStorage.clear();
    window.localStorage.setItem("nichot_currency", "CAD");

    const { getByLabelText: getByLabelManual } = render(
      <VisitorCountryProvider initialCountrySlug="gabon" initialSource="default">
        <CurrencyProvider defaultCurrency="XAF">
          <SiteHeader
            syncIntervalMinutes={720}
            lastSyncLabel="à l'instant"
            userRole={null}
            userName={null}
          />
        </CurrencyProvider>
      </VisitorCountryProvider>
    );

    await waitFor(() => {
      expect((getByLabelManual(/Pays du visiteur/i) as HTMLSelectElement).value).toBe("france");
    });
    expect((getByLabelManual(/Devise d'affichage/i) as HTMLSelectElement).value).toBe("CAD");
  });
});

describe("Sécurité Studio CV : filigrane embarqué, empreinte par CV et anti-manipulation", () => {
  it("affiche un filigrane intégré dans .cv-print-sheet sur desktop et mobile tant que non payé", () => {
    const { container, getAllByRole } = render(
      <CvStudioClient
        jobs={INITIAL_JOBS}
        programs={INITIAL_PROGRAMS}
        initialMode="free"
        initialStandard="cameroun"
        initialJobId={null}
      />
    );

    const sheet = container.querySelector(".cv-print-sheet");
    expect(sheet).not.toBeNull();
    expect(sheet?.getAttribute("data-cv-sheet-locked")).toBe("true");
    expect(sheet?.querySelector('[data-cv-watermark="true"]')).not.toBeNull();
    expect(document.body.getAttribute("data-cv-export-locked")).toBe("true");

    const previewTabBtn = getAllByRole("button").find((b) =>
      /Voir mon CV/i.test(b.textContent || "")
    );
    expect(previewTabBtn).toBeDefined();
    if (previewTabBtn) {
      fireEvent.click(previewTabBtn);
    }

    const mobileSheet = container.querySelector(".cv-print-sheet");
    expect(mobileSheet?.getAttribute("data-cv-sheet-locked")).toBe("true");
    expect(mobileSheet?.querySelector('[data-cv-watermark="true"]')).not.toBeNull();
  });

  it("retire le filigrane après confirmation serveur puis le réapplique dès que l'utilisateur modifie un champ après un achat unitaire", async () => {
    const originalFetch = globalThis.fetch;
    const originalPrint = window.print;
    const originalCreateObjectURL = URL.createObjectURL;
    const originalRevokeObjectURL = URL.revokeObjectURL;
    const mockPrint = vi.fn();
    let pdfDownloadCalls = 0;
    window.print = mockPrint;
    URL.createObjectURL = vi.fn(() => "blob:mock-cv-pdf");
    URL.revokeObjectURL = vi.fn();

    globalThis.fetch = vi.fn(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/api/v1/cv/generate")) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              cvProfileId: "cv-unit-1",
              profile: {
                id: "cv-unit-1",
                userId: "user-1",
                fullName: "Jean Kamga",
                email: "jean.kamga@exemple.com",
                phone: "+237690000001",
                headline: "Ingénieur Civil",
                summary: "Profil vérifié",
                location: "Douala",
                standardCountry: "cameroun",
                targetCountry: "Canada",
                targetJobTitle: "Conducteur de travaux",
                skills: ["AutoCAD"],
                languages: [{ name: "Français", level: "Courant" }],
                experiences: [
                  {
                    role: "Chef chantier",
                    company: "BTP Cameroun",
                    location: "Douala",
                    period: "2021 - 2026",
                    achievements: ["Pilotage des chantiers BTP"],
                  },
                ],
                education: [
                  {
                    degree: "Master Génie Civil",
                    school: "ENSP Yaoundé",
                    year: "2019",
                  },
                ],
                generatedCoverLetter: "Lettre",
                atsScore: 91,
                isPaidExport: true,
                fingerprint: "fp-unit-1",
                createdAt: "2026-12-28T09:00:00.000Z",
                updatedAt: "2026-12-28T09:00:00.000Z",
              },
              remainingCredits: 0,
              hasAllAccessPass: false,
              analysis: { atsScore: 91 },
              exportStatus: { isLocked: false, label: "unlocked" },
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.includes("/api/v1/cv/pdf")) {
        pdfDownloadCalls += 1;
        return new Response(new Uint8Array([37, 80, 68, 70, 45, 49, 46, 52]), {
          status: 200,
          headers: { "Content-Type": "application/pdf" },
        });
      }
      return new Response(JSON.stringify({ success: true, data: {} }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }) as typeof fetch;

    try {
      const { container, getByRole, getByDisplayValue } = render(
        <CvStudioClient
          jobs={INITIAL_JOBS}
          programs={INITIAL_PROGRAMS}
          initialMode="free"
          initialStandard="cameroun"
          initialJobId={null}
          initialAccess={{
            canExportCv: true,
            hasAllAccessPass: false,
            cvCredits: 1,
            isLoggedIn: true,
          }}
        />
      );

      expect(
        container.querySelector('.cv-print-sheet [data-cv-watermark="true"]')
      ).not.toBeNull();

      const generateBtn = getByRole("button", {
        name: /Générer mon CV PDF & Lettre/i,
      });
      fireEvent.click(generateBtn);

      await waitFor(() => {
        expect(document.body.getAttribute("data-cv-export-locked")).toBe("false");
        expect(pdfDownloadCalls).toBe(1);
      });
      expect(mockPrint).not.toHaveBeenCalled();
      expect(
        container.querySelector(".cv-print-sheet")?.getAttribute("data-cv-sheet-locked")
      ).toBe("false");
      expect(
        container.querySelector('.cv-print-sheet [data-cv-watermark="true"]')
      ).toBeNull();

      // Même un CV débloqué masque la feuille DOM sur beforeprint (l'export officiel passe par PDF serveur)
      fireEvent(window, new Event("beforeprint"));
      await waitFor(() => {
        expect(container.querySelector(".cv-print-sheet")).toBeNull();
      });
      fireEvent(window, new Event("afterprint"));
      await waitFor(() => {
        expect(container.querySelector(".cv-print-sheet")).not.toBeNull();
      });

      const emailInput = getByDisplayValue(/marie\.ndongo|jean\.kamga|@/i);
      fireEvent.change(emailInput, { target: { value: "autre.candidat@exemple.com" } });

      await waitFor(() => {
        expect(document.body.getAttribute("data-cv-export-locked")).toBe("true");
      });
      expect(
        container.querySelector(".cv-print-sheet")?.getAttribute("data-cv-sheet-locked")
      ).toBe("true");
      expect(
        container.querySelector('.cv-print-sheet [data-cv-watermark="true"]')
      ).not.toBeNull();
    } finally {
      globalThis.fetch = originalFetch;
      window.print = originalPrint;
      URL.createObjectURL = originalCreateObjectURL;
      URL.revokeObjectURL = originalRevokeObjectURL;
    }
  });

  it("restaure un CV visiteur débloqué après rechargement sans compte via initialSavedCvs", async () => {
    const { computeCvUnlockFingerprint } = await import("@/lib/cv-fingerprint");
    const experiences = [
      {
        role: "Infirmière",
        company: "CHU Fann",
        location: "Dakar",
        period: "2020 - 2026",
        achievements: ["Soins intensifs et triage d'urgence"],
      },
    ];
    const education = [
      {
        degree: "Licence en sciences infirmières",
        school: "UCAD Dakar",
        year: "2019",
      },
    ];
    const languages = [{ name: "Français", level: "Maternel" }];
    const restoredFingerprint = computeCvUnlockFingerprint({
      standardCountry: "canada",
      mode: "free",
      templateId: "epure-suisse",
      targetJobId: null,
      targetProgramSlug: null,
      cvLanguage: "fr",
      fullName: "Mariam Bâ",
      email: "mariam.ba@exemple.com",
      phone: "+221770001122",
      location: "Dakar",
      headline: "Infirmière diplômée d'État",
      summary: "6 ans d'expérience hospitalière",
      experiences,
      education,
      skills: ["Soins d'urgence"],
      certifications: [],
      languages,
      programMeta: {},
    });

    const restoredCvs: React.ComponentProps<typeof CvStudioClient>["initialSavedCvs"] = [
      {
        id: "cv-guest-restored",
        userId: null,
        orderId: "ord-guest-1",
        title: "CV Format CANADA",
        fullName: "Mariam Bâ",
        email: "mariam.ba@exemple.com",
        phone: "+221770001122",
        headline: "Infirmière diplômée d'État",
        summary: "6 ans d'expérience hospitalière",
        location: "Dakar",
        mode: "free",
        standardCountry: "canada",
        targetJobId: null,
        targetJobTitle: "Infirmière auxiliaire",
        targetProgramSlug: null,
        templateId: "epure-suisse",
        accentColor: "navy",
        cvLanguage: "fr",
        targetPages: 1,
        skills: ["Soins d'urgence"],
        languages,
        experiences,
        education,
        certifications: [],
        programMeta: {},
        showReferencesFooter: false,
        coverLetter: "Lettre restaurée",
        atsScore: 93,
        isPaidExport: true,
        fingerprint: restoredFingerprint,
        revisionsUsed: 0,
        isLocked: false,
        createdAt: "2026-12-28T08:00:00.000Z",
        updatedAt: "2026-12-28T08:00:00.000Z",
      },
    ];

    const { container, getByText, getByDisplayValue } = render(
      <CvStudioClient
        jobs={INITIAL_JOBS}
        programs={INITIAL_PROGRAMS}
        initialMode="free"
        initialStandard="canada"
        initialJobId={null}
        initialAccess={{
          canExportCv: true,
          hasAllAccessPass: false,
          cvCredits: 0,
          isLoggedIn: false,
        }}
        initialSavedCvs={restoredCvs}
        initialActiveCvId="cv-guest-restored"
      />
    );

    await waitFor(() => {
      expect(document.body.getAttribute("data-cv-export-locked")).toBe("false");
    });
    expect(getByText(/Mes CV débloqués et sauvegardés \(1\)/i)).toBeTruthy();
    expect(getByDisplayValue("Mariam Bâ")).toBeTruthy();
    expect(
      container.querySelector('.cv-print-sheet [data-cv-watermark="true"]')
    ).toBeNull();
  });

  it("permet au visiteur non authentifié d'ouvrir QuickAuthModal optionnellement sans perdre son brouillon", async () => {
    const { getByRole, getByPlaceholderText, getByDisplayValue, getByText } = render(
      <CvStudioClient
        jobs={INITIAL_JOBS}
        programs={INITIAL_PROGRAMS}
        initialMode="free"
        initialStandard="cameroun"
        initialJobId={null}
        initialAccess={{
          canExportCv: false,
          hasAllAccessPass: false,
          cvCredits: 0,
          isLoggedIn: false,
        }}
      />
    );

    const nameInput = getByPlaceholderText("Ex : Brice Martial Foming");
    fireEvent.change(nameInput, { target: { value: "Amadou Diallo" } });

    const optionalAuthBtn = getByRole("button", {
      name: /Me connecter \/ Créer un compte \(optionnel\)/i,
    });
    fireEvent.click(optionalAuthBtn);

    await waitFor(() => {
      expect(getByText(/Connexion à ton espace/i)).toBeTruthy();
    });
    expect(getByDisplayValue("Amadou Diallo")).toBeTruthy();
  });

  it("détecte la suppression manuelle du filigrane dans le DOM, masque la feuille et ouvre la barrière de paiement", async () => {
    const { container, queryByRole, getByRole } = render(
      <CvStudioClient
        jobs={INITIAL_JOBS}
        programs={INITIAL_PROGRAMS}
        initialMode="free"
        initialStandard="cameroun"
        initialJobId={null}
      />
    );

    const watermarkNode = container.querySelector('[data-cv-watermark="true"]');
    expect(watermarkNode).not.toBeNull();
    expect(queryByRole("dialog")).toBeNull();

    await act(async () => {
      watermarkNode?.parentNode?.removeChild(watermarkNode);
    });

    await waitFor(() => {
      expect(container.querySelector(".cv-print-sheet")).toBeNull();
      expect(getByRole("dialog")).toBeInTheDocument();
    });

    const restoreBtn = getByRole("button", { name: /Réafficher l'aperçu filigrané/i });
    fireEvent.click(restoreBtn);

    await waitFor(() => {
      expect(
        container.querySelector('.cv-print-sheet [data-cv-watermark="true"]')
      ).not.toBeNull();
    });
  });

  it("maintient le filigrane verrouillé si ?payment_ref= retourne 402 depuis l'API", async () => {
    const originalFetch = globalThis.fetch;
    const prevSearch = window.location.pathname + window.location.search;
    window.history.replaceState(null, "", "/cv-studio?payment_ref=NCH-2026-FAKE");

    globalThis.fetch = vi.fn(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/api/v1/checkout/verify")) {
        return new Response(
          JSON.stringify({
            success: true,
            data: { status: "paid", unlocked: true, order: { referenceCode: "NCH-2026-FAKE" } },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.includes("/api/v1/cv/generate")) {
        return new Response(
          JSON.stringify({
            success: false,
            error: { code: "PAYMENT_REQUIRED", message: "Paiement requis." },
          }),
          { status: 402, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(JSON.stringify({ success: true, data: {} }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }) as typeof fetch;

    try {
      const { container, getByRole } = render(
        <CvStudioClient
          jobs={INITIAL_JOBS}
          programs={INITIAL_PROGRAMS}
          initialMode="free"
          initialStandard="cameroun"
          initialJobId={null}
        />
      );

      await waitFor(() => {
        expect(getByRole("dialog")).toBeInTheDocument();
      });

      expect(window.location.search).not.toContain("payment_ref");
      expect(document.body.getAttribute("data-cv-export-locked")).toBe("true");
      expect(
        container.querySelector('.cv-print-sheet [data-cv-watermark="true"]')
      ).not.toBeNull();
    } finally {
      globalThis.fetch = originalFetch;
      window.history.replaceState(null, "", prevSearch || "/");
    }
  });

  it("verrouille l'aperçu par défaut même pour un compte admin tant que le déblocage admin n'est pas activé manuellement", async () => {
    const { container, getByRole, queryByRole } = render(
      <CvStudioClient
        jobs={INITIAL_JOBS}
        programs={INITIAL_PROGRAMS}
        initialMode="free"
        initialStandard="cameroun"
        initialJobId={null}
        initialAccess={{
          canExportCv: false,
          hasAllAccessPass: false,
          cvCredits: 0,
          isLoggedIn: true,
          isAdmin: true,
        }}
      />
    );

    expect(document.body.getAttribute("data-cv-export-locked")).toBe("true");
    expect(
      container.querySelector('.cv-print-sheet [data-cv-watermark="true"]')
    ).not.toBeNull();

    fireEvent.click(
      getByRole("button", { name: /Générer & Télécharger mon CV PDF \(Étape finale\)/i })
    );
    expect(getByRole("dialog")).toBeInTheDocument();

    fireEvent.click(getByRole("button", { name: /Activer déblocage Admin/i }));
    await waitFor(() => {
      expect(document.body.getAttribute("data-cv-export-locked")).toBe("false");
    });
    expect(queryByRole("dialog")).toBeNull();
    expect(
      container.querySelector('.cv-print-sheet [data-cv-watermark="true"]')
    ).toBeNull();

    fireEvent.click(getByRole("button", { name: /Tester en mode visiteur/i }));
    await waitFor(() => {
      expect(document.body.getAttribute("data-cv-export-locked")).toBe("true");
    });
    expect(
      container.querySelector('.cv-print-sheet [data-cv-watermark="true"]')
    ).not.toBeNull();

    fireEvent.click(
      getByRole("button", { name: /Générer & Télécharger mon CV PDF \(Étape finale\)/i })
    );
    expect(getByRole("dialog")).toBeInTheDocument();
  });
});

describe("Popup unifiée des moyens de paiement", () => {
  it("ouvre la popup unique depuis Tarifs, sélectionne Carte Bancaire et envoie paymentMethod='card'", async () => {
    const fetchSpy = vi.spyOn(global, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: true,
          data: { checkoutUrl: "#checkout-card-ok" },
        }),
        { status: 201, headers: { "Content-Type": "application/json" } }
      )
    );

    const { getByRole, queryByRole } = render(
      <PricingCheckoutClient pricing={cloneDefaultPlatformPricing()} />
    );

    expect(queryByRole("radiogroup")).not.toBeInTheDocument();

    fireEvent.click(getByRole("button", { name: /Payer et activer/i }));

    const dialog = getByRole("dialog", { name: /Choisis ton moyen de paiement/i });
    const radios = within(dialog);
    const mobileMoneyRadio = radios.getByRole("radio", { name: /Mobile Money/i });
    const cardRadio = radios.getByRole("radio", { name: /Carte Bancaire/i });
    const paypalRadio = radios.getByRole("radio", { name: /PayPal/i });

    expect(radios.getByRole("radiogroup", { name: /Moyens de paiement disponibles/i })).toBeInTheDocument();
    expect(mobileMoneyRadio).toBeInTheDocument();
    expect(cardRadio).toBeInTheDocument();
    expect(paypalRadio).toBeInTheDocument();

    fireEvent.click(cardRadio);
    expect(cardRadio).toHaveAttribute("aria-checked", "true");
    expect(mobileMoneyRadio).toHaveAttribute("aria-checked", "false");

    fireEvent.change(radios.getByPlaceholderText(/nom@exemple\.com/i), {
      target: { value: "client@nichot.com" },
    });
    fireEvent.click(radios.getByRole("button", { name: /Poursuivre le paiement/i }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });

    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe("/api/v1/checkout");
    const payload = JSON.parse(String(init?.body || "{}")) as Record<string, unknown>;
    expect(payload.paymentMethod).toBe("card");
    expect(payload.email).toBe("client@nichot.com");
  });

  it("enchaîne la modale de formule du Studio CV vers la popup de paiement avec retour possible", async () => {
    const fetchSpy = vi.spyOn(global, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: true,
          data: { checkoutUrl: "#checkout-studio-ok" },
        }),
        { status: 201, headers: { "Content-Type": "application/json" } }
      )
    );

    const { getByRole, queryByRole } = render(
      <CvStudioClient
        jobs={INITIAL_JOBS}
        programs={INITIAL_PROGRAMS}
        initialMode="free"
        initialStandard="cameroun"
        initialJobId={null}
      />
    );

    fireEvent.click(
      getByRole("button", { name: /Générer & Télécharger mon CV PDF \(Étape finale\)/i })
    );

    expect(
      getByRole("dialog", { name: /Débloquer l'export PDF du CV/i })
    ).toBeInTheDocument();
    expect(queryByRole("radiogroup")).not.toBeInTheDocument();

    fireEvent.click(getByRole("button", { name: /Payer .* et télécharger mon CV/i }));

    const paymentDialog = getByRole("dialog", { name: /Choisis ton moyen de paiement/i });
    expect(
      within(paymentDialog).getByRole("button", { name: /Changer de formule/i })
    ).toBeInTheDocument();

    fireEvent.click(
      within(paymentDialog).getByRole("button", { name: /Changer de formule/i })
    );
    expect(
      getByRole("dialog", { name: /Débloquer l'export PDF du CV/i })
    ).toBeInTheDocument();

    fireEvent.click(getByRole("button", { name: /Payer .* et télécharger mon CV/i }));

    const activePaymentDialog = getByRole("dialog", {
      name: /Choisis ton moyen de paiement/i,
    });
    const scoped = within(activePaymentDialog);
    fireEvent.change(scoped.getByPlaceholderText(/nom@exemple\.com/i), {
      target: { value: "studio@nichot.com" },
    });
    fireEvent.click(scoped.getByRole("radio", { name: /PayPal/i }));
    fireEvent.click(scoped.getByRole("button", { name: /Poursuivre le paiement/i }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });

    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe("/api/v1/checkout");
    const payload = JSON.parse(String(init?.body || "{}")) as Record<string, unknown>;
    expect(payload.paymentMethod).toBe("paypal");
    expect(payload.email).toBe("studio@nichot.com");
  });

  it("présente la même popup à 3 moyens de paiement pour Simulateur, Emploi, Programme et Opportunité", () => {
    const dubai =
      INITIAL_OPPORTUNITIES.find((item) => item.slug.includes("dubai")) ??
      INITIAL_OPPORTUNITIES[0];

    const scenarios: Array<{
      name: string;
      renderScenario: () => ReturnType<typeof render>;
      triggerRegex: RegExp;
    }> = [
      {
        name: "CostSimulatorClient",
        renderScenario: () =>
          render(
            <CostSimulatorClient
              countries={INITIAL_COUNTRIES}
              programs={INITIAL_PROGRAMS}
              initialProgramSlug="canada-entree-express"
              initialDepartureZone="afrique_centrale"
            />
          ),
        triggerRegex: /Débloquer le détail/i,
      },
      {
        name: "JobApplyClient",
        renderScenario: () =>
          render(
            <JobApplyClient
              job={INITIAL_JOBS[0]}
              contactEmail={INITIAL_JOBS[0].contactEmail!}
              initialUser={null}
              savedCvs={[]}
              canApplyDirect={false}
            />
          ),
        triggerRegex: /Débloquer la candidature/i,
      },
      {
        name: "ProgramCopilotClient",
        renderScenario: () =>
          render(
            <ProgramCopilotClient
              program={INITIAL_PROGRAMS[0]}
              initialUnlocked={false}
              initialCompletedSteps={[]}
              isLoggedIn={false}
            />
          ),
        triggerRegex: /Débloquer maintenant/i,
      },
      {
        name: "OpportunityChecklistClient",
        renderScenario: () =>
          render(
            <OpportunityChecklistClient
              opportunitySlug={dubai.slug}
              opportunityTitle={dubai.title}
              steps={dubai.steps}
              priceEur={12}
              priceXaf={7500}
            />
          ),
        triggerRegex: /Débloquer l'auto-suivi/i,
      },
    ];

    for (const scenario of scenarios) {
      const { getByRole, queryByRole } = scenario.renderScenario();
      expect(queryByRole("radiogroup")).not.toBeInTheDocument();

      fireEvent.click(getByRole("button", { name: scenario.triggerRegex }));

      const dialog = getByRole("dialog", { name: /Choisis ton moyen de paiement/i });
      const scoped = within(dialog);
      const radioGroup = scoped.getByRole("radiogroup", {
        name: /Moyens de paiement disponibles/i,
      });
      expect(within(radioGroup).getAllByRole("radio")).toHaveLength(3);
      expect(scoped.getByRole("radio", { name: /Mobile Money/i })).toBeInTheDocument();
      expect(scoped.getByRole("radio", { name: /Carte Bancaire/i })).toBeInTheDocument();
      expect(scoped.getByRole("radio", { name: /PayPal/i })).toBeInTheDocument();
      expect(
        scoped.getByRole("button", { name: /Poursuivre le paiement/i })
      ).toBeInTheDocument();

      fireEvent.click(scoped.getByRole("button", { name: /^Fermer$/i }));
      cleanup();
    }
  });
});

describe("Support WhatsApp persistant & Configuration Admin", () => {
  it("masque le widget WhatsApp quand désactivé, sans numéro valide ou sur /admin", () => {
    const disabledConfig = {
      ...cloneDefaultSupportSettings(),
      whatsappEnabled: false,
      whatsappPhone: "+237699123456",
    };
    const { queryByTestId } = render(<WhatsAppSupportWidget config={disabledConfig} />);
    expect(queryByTestId("whatsapp-support-widget")).not.toBeInTheDocument();
    cleanup();

    mockPathname = "/admin";
    const activeConfig = {
      ...cloneDefaultSupportSettings(),
      whatsappEnabled: true,
      whatsappPhone: "+237699123456",
    };
    const { queryByTestId: queryOnAdmin } = render(
      <WhatsAppSupportWidget config={activeConfig} />
    );
    expect(queryOnAdmin("whatsapp-support-widget")).not.toBeInTheDocument();
  });

  it("affiche le bouton WhatsApp persistant en bas à droite, ouvre la carte interactive FR/EN et compose le lien wa.me", () => {
    mockPathname = "/cv-studio";
    const activeConfig = {
      ...cloneDefaultSupportSettings(),
      whatsappEnabled: true,
      whatsappPhone: "+237699123456",
    };

    const { getByTestId, getByRole, getByPlaceholderText, queryByRole } = render(
      <WhatsAppSupportWidget config={activeConfig} />
    );

    const trigger = getByTestId("whatsapp-floating-trigger");
    expect(trigger).toBeInTheDocument();
    expect(queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(trigger);

    const dialog = getByRole("dialog", { name: /Contacter le support Nichot sur WhatsApp/i });
    expect(dialog).toBeInTheDocument();

    fireEvent.click(getByRole("button", { name: /CV & PDF/i }));
    fireEvent.change(getByPlaceholderText(/Décris brièvement ta question/i), {
      target: { value: "Je souhaite vérifier mon export PDF" },
    });

    const launchLink = getByTestId("whatsapp-launch-link");
    const href = launchLink.getAttribute("href") || "";
    expect(href).toContain("https://wa.me/237699123456?text=");
    expect(decodeURIComponent(href)).toContain("CV PDF");
    expect(decodeURIComponent(href)).toContain("Je souhaite vérifier mon export PDF");
    expect(decodeURIComponent(href)).toContain("/cv-studio");

    fireEvent.keyDown(document, { key: "Escape" });
    expect(queryByRole("dialog")).not.toBeInTheDocument();
    cleanup();

    mockPathname = "/en/pricing";
    const { getByTestId: getEnTestId, getByRole: getEnRole } = render(
      <LocaleProvider locale="en">
        <WhatsAppSupportWidget config={activeConfig} />
      </LocaleProvider>
    );
    fireEvent.click(getEnTestId("whatsapp-floating-trigger"));
    expect(
      getEnRole("dialog", { name: /Contact Nichot Support on WhatsApp/i })
    ).toBeInTheDocument();
    expect(getEnRole("link", { name: /Start WhatsApp Chat/i })).toHaveAttribute(
      "href",
      expect.stringContaining("https://wa.me/237699123456?text=")
    );
  });

  it("permet à l'administrateur de configurer le numéro WhatsApp depuis l'onglet Support WhatsApp", async () => {
    const fetchSpy = vi.spyOn(global, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: true,
          message: "Support WhatsApp activé et appliqué immédiatement sur le site.",
          data: {
            support: {
              ...cloneDefaultSupportSettings(),
              whatsappEnabled: true,
              whatsappPhone: "+237699123456",
              updatedBy: "admin@nichot.com",
              updatedAt: new Date().toISOString(),
            },
          },
        }),
        { status: 200 }
      )
    );

    const { getByRole, getByLabelText, getByTestId, getByText } = render(
      <AdminPanelClient
        isAdminAuthenticated={true}
        currentUserRole="admin"
        currentUserId="admin-1"
        initialSettings={{
          id: "default",
          intervalMinutes: 720,
          autoSyncEnabled: true,
          syncJobsEnabled: true,
          syncProgramsEnabled: true,
          syncBlogCacheEnabled: true,
          lastSyncAt: new Date().toISOString(),
          nextSyncAt: new Date(Date.now() + 900_000).toISOString(),
          lastStatus: "success",
          updatedAt: new Date().toISOString(),
        }}
        initialLogs={[]}
        initialDbHealth={null}
        initialStats={{
          countriesCount: 22,
          programsCount: 15,
          jobsCount: 10,
          blogPostsCount: 16,
          ordersCount: 0,
          totalRevenueEur: 0,
          totalRevenueXaf: 0,
        }}
        initialOrders={[]}
        initialSupport={{
          ...cloneDefaultSupportSettings(),
          whatsappEnabled: false,
          whatsappPhone: "",
        }}
      />
    );

    fireEvent.click(getByRole("button", { name: /Support WhatsApp/i }));
    expect(getByTestId("admin-support-status-badge")).toHaveTextContent("Masqué sur le site");

    fireEvent.click(getByRole("switch", { name: /Activer le bouton de support WhatsApp/i }));
    fireEvent.change(getByLabelText(/Numéro de téléphone WhatsApp officiel/i), {
      target: { value: "+237 6 99 12 34 56" },
    });

    fireEvent.click(getByRole("button", { name: /Enregistrer la configuration/i }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        "/api/v1/admin/support",
        expect.objectContaining({
          method: "PATCH",
        })
      );
    });

    await waitFor(() => {
      expect(getByTestId("admin-support-status-badge")).toHaveTextContent("Actif sur le site");
    });
    expect(getByText(/Support WhatsApp activé et appliqué immédiatement/i)).toBeInTheDocument();
  });

  it("débloque immédiatement le CV après ?payment_ref= même si les champs de boundCvProfile ont été optimisés et affiche la bannière de téléchargement en haut", async () => {
    const originalFetch = globalThis.fetch;
    const prevSearch = window.location.pathname + window.location.search;

    const rawFingerprint = computeCvUnlockFingerprint({
      standardCountry: "cameroun",
      mode: "free",
      templateId: "epure-suisse",
      targetJobId: null,
      targetProgramSlug: null,
      cvLanguage: "fr",
      fullName: "Nadine Kamga",
      email: "nadine.kamga@exemple.com",
      phone: "+237690112233",
      location: "Douala, Cameroun",
      headline: "comptable",
      summary: "comptable confirmee",
      experiences: [],
      education: [],
      skills: ["sage saari"],
      certifications: [],
      languages: [],
      programMeta: {},
    });

    globalThis.fetch = vi.fn(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/api/v1/checkout/verify")) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              status: "paid",
              unlocked: true,
              browserUnlocked: true,
              order: { referenceCode: "NCH-2026-OPT1", productType: "cv_single" },
              boundCvProfile: {
                id: "cv-ord-opt-1",
                userId: null,
                orderId: "ord-opt-1",
                title: "CV Format CAMEROUN",
                standardCountry: "cameroun",
                mode: "free",
                templateId: "epure-suisse",
                accentColor: "navy",
                cvLanguage: "fr",
                targetPages: 1,
                targetJobId: null,
                targetJobTitle: null,
                targetProgramSlug: null,
                atsScore: 96,
                fullName: "Nadine Kamga",
                email: "nadine.kamga@exemple.com",
                phone: "+237690112233",
                location: "Douala, Cameroun",
                headline: "Comptable Confirmée | Finance & Reporting",
                summary: "Professionnelle expérimentée en comptabilité et reporting financier.",
                experiences: [],
                education: [],
                skills: ["Sage Saari", "Reporting Financier"],
                certifications: [],
                languages: [],
                programMeta: {},
                showReferencesFooter: false,
                coverLetter: "Lettre prête",
                isPaidExport: true,
                fingerprint: rawFingerprint,
                revisionsUsed: 0,
                isLocked: false,
                createdAt: "2026-12-31T10:00:00.000Z",
                updatedAt: "2026-12-31T10:00:00.000Z",
              },
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(JSON.stringify({ success: true, data: {} }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }) as typeof fetch;

    try {
      window.history.replaceState(null, "", "/cv-studio?payment_ref=NCH-2026-OPT1");

      const { container, getAllByRole, queryByRole } = render(
        <CvStudioClient
          jobs={INITIAL_JOBS}
          programs={INITIAL_PROGRAMS}
          initialMode="free"
          initialStandard="cameroun"
          initialJobId={null}
        />
      );

      await waitFor(() => {
        expect(document.body.getAttribute("data-cv-export-locked")).toBe("false");
      });

      expect(queryByRole("dialog")).not.toBeInTheDocument();
      expect(
        container.querySelector('.cv-print-sheet [data-cv-watermark="true"]')
      ).toBeNull();
      const paidBanner = getAllByRole("status").find((el) =>
        /Paiement confirmé ! Ton CV PDF sans filigrane est débloqué/i.test(
          el.textContent ?? ""
        )
      );
      expect(paidBanner).toBeDefined();
      expect(
        within(paidBanner!).getByRole("button", { name: /Télécharger en PDF/i })
      ).toBeInTheDocument();
    } finally {
      globalThis.fetch = originalFetch;
      window.history.replaceState(null, "", prevSearch || "/");
    }
  });

  it("ferme la modale de paiement et vérifie la commande en sessionStorage après retour BFCache (pageshow)", async () => {
    const originalFetch = globalThis.fetch;

    globalThis.fetch = vi.fn(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/api/v1/checkout/verify")) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              status: "pending",
              unlocked: false,
              order: { referenceCode: "NCH-2026-BFC1" },
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(JSON.stringify({ success: true, data: {} }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }) as typeof fetch;

    try {
      window.sessionStorage.setItem("nichot-cv-pending-checkout-ref-v1", "NCH-2026-BFC1");

      const { queryByRole, getByRole, getAllByText } = render(
        <CvStudioClient
          jobs={INITIAL_JOBS}
          programs={INITIAL_PROGRAMS}
          initialMode="free"
          initialStandard="cameroun"
          initialJobId={null}
        />
      );

      await waitFor(
        () => {
          expect(getAllByText(/NCH-2026-BFC1/i).length).toBeGreaterThan(0);
          expect(getByRole("button", { name: /Vérifier à nouveau/i })).toBeInTheDocument();
        },
        { timeout: 3500 }
      );

      expect(queryByRole("dialog")).not.toBeInTheDocument();
      expect(getByRole("button", { name: /Vérifier à nouveau/i })).toBeInTheDocument();
    } finally {
      window.sessionStorage.removeItem("nichot-cv-pending-checkout-ref-v1");
      globalThis.fetch = originalFetch;
    }
  });

  it("active hasAllAccessPass sur le simulateur après retour SasPay ?payment_ref= pour monthly_pass même sans simPlan pré-sélectionné", async () => {
    const originalFetch = globalThis.fetch;
    const prevSearch = window.location.pathname + window.location.search;

    globalThis.fetch = vi.fn(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/api/v1/checkout/verify")) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              status: "paid",
              unlocked: true,
              browserUnlocked: true,
              hasAllAccessPass: true,
              cvCreditsRemaining: 20,
              order: {
                referenceCode: "NCH-2026-SUB1",
                productType: "monthly_pass",
                productRef: "monthly_pass",
              },
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(JSON.stringify({ success: true, data: {} }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }) as typeof fetch;

    try {
      window.history.replaceState(null, "", "/simulateur?payment_ref=NCH-2026-SUB1");

      const { getByText, queryByText } = render(
        <CostSimulatorClient
          countries={INITIAL_COUNTRIES}
          programs={INITIAL_PROGRAMS}
          opportunities={INITIAL_OPPORTUNITIES}
          initialDepartureZone="afrique_centrale"
          unlockedSlugs={[]}
          hasAllAccessPass={false}
        />
      );

      await waitFor(() => {
        expect(getByText(/Paiement confirmé \(NCH-2026-SUB1\)/i)).toBeInTheDocument();
      });

      expect(window.location.search).not.toContain("payment_ref");
      expect(queryByText(/Débloquer le détail/i)).not.toBeInTheDocument();
    } finally {
      globalThis.fetch = originalFetch;
      window.history.replaceState(null, "", prevSearch || "/");
    }
  });

  it("met à jour hasAllAccessPass et creditsRemaining après achat monthly_pass sur Studio CV pour débloquer sans rechargement un 2e CV modifié", async () => {
    const originalFetch = globalThis.fetch;
    const prevSearch = window.location.pathname + window.location.search;

    const firstFp = computeCvUnlockFingerprint({
      standardCountry: "cameroun",
      mode: "free",
      templateId: "epure-suisse",
      targetJobId: null,
      targetProgramSlug: null,
      cvLanguage: "fr",
      fullName: "Paul Biya Test",
      email: "paul.test@exemple.com",
      phone: "+237690000000",
      location: "Douala",
      headline: "Ingénieur Réseau",
      summary: "Profil réseau senior.",
      experiences: [],
      education: [],
      skills: ["Cisco"],
      certifications: [],
      languages: [],
      programMeta: {},
    });

    globalThis.fetch = vi.fn(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/api/v1/checkout/verify")) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              status: "paid",
              unlocked: true,
              browserUnlocked: true,
              hasAllAccessPass: true,
              cvCreditsRemaining: 20,
              order: {
                referenceCode: "NCH-2026-PASSCV",
                productType: "monthly_pass",
                productRef: "monthly_pass",
              },
              boundCvProfile: {
                id: "cv-ord-pass-1",
                userId: null,
                orderId: "ord-pass-1",
                title: "CV Format CAMEROUN",
                standardCountry: "cameroun",
                mode: "free",
                templateId: "epure-suisse",
                accentColor: "navy",
                cvLanguage: "fr",
                targetPages: 1,
                targetJobId: null,
                targetJobTitle: null,
                targetProgramSlug: null,
                atsScore: 95,
                fullName: "Paul Biya Test",
                email: "paul.test@exemple.com",
                phone: "+237690000000",
                location: "Douala",
                headline: "Ingénieur Réseau Senior",
                summary: "Profil réseau senior.",
                experiences: [],
                education: [],
                skills: ["Cisco"],
                certifications: [],
                languages: [],
                programMeta: {},
                showReferencesFooter: false,
                coverLetter: "Lettre prête",
                isPaidExport: true,
                fingerprint: firstFp,
                revisionsUsed: 0,
                isLocked: false,
                createdAt: "2026-12-31T10:00:00.000Z",
                updatedAt: "2026-12-31T10:00:00.000Z",
              },
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(JSON.stringify({ success: true, data: {} }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }) as typeof fetch;

    try {
      window.history.replaceState(null, "", "/cv-studio?payment_ref=NCH-2026-PASSCV");

      const { container, getByPlaceholderText, queryByRole } = render(
        <CvStudioClient
          jobs={INITIAL_JOBS}
          programs={INITIAL_PROGRAMS}
          initialMode="free"
          initialStandard="cameroun"
          initialJobId={null}
        />
      );

      await waitFor(() => {
        expect(document.body.getAttribute("data-cv-export-locked")).toBe("false");
      });

      const nameInput = getByPlaceholderText("Ex : Brice Martial Foming");
      fireEvent.change(nameInput, { target: { value: "Autre Candidat Pass" } });

      await waitFor(() => {
        expect(document.body.getAttribute("data-cv-export-locked")).toBe("false");
      });
      expect(
        container.querySelector('.cv-print-sheet [data-cv-watermark="true"]')
      ).toBeNull();
      expect(queryByRole("dialog")).not.toBeInTheDocument();
    } finally {
      globalThis.fetch = originalFetch;
      window.history.replaceState(null, "", prevSearch || "/");
    }
  });
});

