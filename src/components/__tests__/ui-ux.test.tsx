import { describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { JobCard } from "@/components/job-card";
import { CountryStatusBadge } from "@/components/country-status-badge";
import { GuidedStartAssistant } from "@/components/guided-start-assistant";
import { SiteHeader } from "@/components/site-header";
import { CvStudioClient } from "@/components/cv-studio-client";
import { INITIAL_JOBS } from "@/db/seed-jobs";
import { INITIAL_COUNTRIES, INITIAL_PROGRAMS } from "@/db/seed-countries";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => "/",
}));

describe("Composants UI & Accessibilité UX", () => {
  it("affiche le badge d'ouverture pays en langage clair", () => {
    const { getByText } = render(<CountryStatusBadge status="ouvert" />);
    expect(getByText("Ouvert activement")).toBeInTheDocument();
  });

  it("affiche une fiche d'offre d'emploi avec le lien direct de création de CV ciblé", () => {
    const job = INITIAL_JOBS[0];
    const { getByText, getByRole } = render(<JobCard job={job} />);
    expect(getByText(job.title)).toBeInTheDocument();
    const cvLink = getByRole("link", { name: /CV pour cette offre/i });
    expect(cvLink).toHaveAttribute(
      "href",
      expect.stringContaining(`jobId=${encodeURIComponent(job.id)}`)
    );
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
