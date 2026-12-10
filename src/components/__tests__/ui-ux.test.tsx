import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { JobCard } from "@/components/job-card";
import { JobApplyClient } from "@/components/job-apply-client";
import { CountryStatusBadge } from "@/components/country-status-badge";
import { GuidedStartAssistant } from "@/components/guided-start-assistant";
import { SiteHeader } from "@/components/site-header";
import { CvStudioClient } from "@/components/cv-studio-client";
import { AccountPortalClient } from "@/components/account-portal-client";
import { VerifyEmailClient } from "@/components/verify-email-client";
import { LocaleProvider } from "@/components/locale-provider";
import { INITIAL_JOBS } from "@/db/seed-jobs";
import { INITIAL_COUNTRIES, INITIAL_PROGRAMS } from "@/db/seed-countries";

const mockRefresh = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: mockRefresh,
  }),
  usePathname: () => "/",
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  mockRefresh.mockReset();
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

    const { getByLabelText, getByRole, getByText } = render(
      <JobApplyClient
        job={job}
        contactEmail={job.contactEmail!}
        initialUser={{ fullName: "Samuel Ndongo", email: "samuel.ndongo@gmail.com" }}
        savedCvs={[]}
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

  it("impose le modèle Canada ATS et bloque la photo pour Entrée Express", () => {
    const { getByText, queryByText } = render(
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
  });
});
