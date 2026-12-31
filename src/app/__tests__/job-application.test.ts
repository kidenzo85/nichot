// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { sendMailMock, createTransportMock } = vi.hoisted(() => ({
  sendMailMock: vi.fn(),
  createTransportMock: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: vi.fn(() => undefined),
    set: vi.fn(),
    delete: vi.fn(),
  })),
}));

vi.mock("nodemailer", () => ({
  default: {
    createTransport: createTransportMock,
  },
}));

import { resetMemorySnapshotForTests, readLocalSnapshot, writeLocalSnapshot } from "@/db/local-store";
import {
  backfillAllJobContactEmails,
  createOrUpdateJob,
  listJobApplicationsByUser,
  listJobs,
} from "@/db/repository";
import { resolveJobContactEmail } from "@/lib/job-email";
import { resetRateLimitsForTests } from "@/lib/anti-spam";
import * as entitlementsModule from "@/lib/entitlements";
import { sendJobApplicationEmails } from "@/lib/mailer";
import { POST as applyJobPost } from "@/app/api/v1/jobs/apply/route";
import { INITIAL_JOBS } from "@/db/seed-jobs";

function makeApplyRequest(payload: Record<string, unknown>, ip = "198.51.100.42"): Request {
  return new Request("http://localhost/api/v1/jobs/apply", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": ip,
    },
    body: JSON.stringify(payload),
  });
}

describe("Candidature directe sur offre & routage des réponses par e-mail", () => {
  beforeEach(() => {
    resetMemorySnapshotForTests();
    resetRateLimitsForTests();
    vi.unstubAllEnvs();
    sendMailMock.mockReset();
    sendMailMock.mockResolvedValue({ messageId: "msg-apply-1" });
    createTransportMock.mockReset();
    createTransportMock.mockReturnValue({ sendMail: sendMailMock });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("envoie la candidature au recruteur avec Reply-To candidat et un accusé de réception au candidat", async () => {
    vi.stubEnv("GMAIL_USER", "nichot.platform@gmail.com");
    vi.stubEnv("GMAIL_APP_PASSWORD", "abcd efgh ijkl mnop");

    const result = await sendJobApplicationEmails({
      recipientEmail: "recrutement@nordikcloud.ca",
      jobTitle: "Développeur Full-Stack React / Next.js",
      company: "Nordik Cloud Solutions",
      city: "Montréal",
      applyUrl: "https://www.guichetemplois.gc.ca/",
      candidateName: "Samuel Ndongo",
      candidateEmail: "samuel.ndongo@gmail.com",
      candidatePhone: "+237 690000000",
      message: "Bonjour, je postule avec 4 ans d'expérience Next.js.",
      cvSummaryText: "Samuel Ndongo - Full-Stack Developer",
      cvAttachmentFilename: "cv-samuel-ndongo.txt",
      locale: "fr",
    });

    expect(result).toEqual({
      sent: true,
      confirmationSent: true,
      mode: "gmail-smtp",
    });
    expect(sendMailMock).toHaveBeenCalledTimes(2);

    const recruiterMail = sendMailMock.mock.calls[0]?.[0] as {
      to: string;
      replyTo: string;
      subject: string;
      attachments?: Array<{ filename: string; content: string }>;
    };
    expect(recruiterMail.to).toBe("recrutement@nordikcloud.ca");
    expect(recruiterMail.replyTo).toContain("samuel.ndongo@gmail.com");
    expect(recruiterMail.subject).toContain("Samuel Ndongo");
    expect(recruiterMail.attachments?.[0]?.filename).toBe("cv-samuel-ndongo.txt");

    const candidateMail = sendMailMock.mock.calls[1]?.[0] as {
      to: string;
      replyTo: string;
      text: string;
    };
    expect(candidateMail.to).toBe("samuel.ndongo@gmail.com");
    expect(candidateMail.replyTo).toBe("recrutement@nordikcloud.ca");
    expect(candidateMail.text).toContain("samuel.ndongo@gmail.com");
  });

  it("traite POST /api/v1/jobs/apply avec barrière 402 sans paiement et succès après paiement", async () => {
    const job = INITIAL_JOBS[0];

    const unpaidRes = await applyJobPost(
      makeApplyRequest({
        jobId: job.id,
        candidateName: "Nadine Tchoupo",
        candidateEmail: "nadine.tchoupo@gmail.com",
        message: "Bonjour, je suis ingénieure Next.js et je souhaite postuler.",
        formStartedAt: Date.now() - 6000,
      })
    );
    expect(unpaidRes.status).toBe(402);
    const unpaidJson = await unpaidRes.json();
    expect(unpaidJson.error?.code).toBe("PAYMENT_REQUIRED");

    vi.spyOn(entitlementsModule, "resolveViewerEntitlements").mockResolvedValue({
      user: null,
      isAdmin: false,
      hasAllAccessPass: false,
      cvCreditsRemaining: 10,
      unlockedProgramSlugs: [],
      unlockedJobRefs: [],
      unlockedSimulatorSlugs: [],
      guestPaidOrders: [],
      guestAccessHashes: [],
      canExportCv: true,
      canApplyDirect: true,
      freeActions: {
        cv_export: false,
        job_apply: false,
        simulator_breakdown: false,
        program_guides: false,
        opportunity_guides: false,
      },
    });

    const spamRes = await applyJobPost(
      makeApplyRequest({
        jobId: job.id,
        candidateName: "Bot User",
        candidateEmail: "bot@yopmail.com",
        message: "Bonjour voici ma candidature pour le poste.",
        formStartedAt: Date.now() - 5000,
      })
    );
    expect(spamRes.status).toBe(400);

    vi.stubEnv("GMAIL_USER", "nichot.platform@gmail.com");
    vi.stubEnv("GMAIL_APP_PASSWORD", "abcd efgh ijkl mnop");

    const okRes = await applyJobPost(
      makeApplyRequest({
        jobId: job.id,
        candidateName: "Nadine Tchoupo",
        candidateEmail: "nadine.tchoupo@gmail.com",
        candidatePhone: "+237 677112233",
        message: "Bonjour, je suis ingénieure Next.js et je souhaite rejoindre votre équipe à Montréal.",
        customCvSummary: "5 ans TypeScript, React, Next.js, PostgreSQL",
        locale: "fr",
        formStartedAt: Date.now() - 6000,
      })
    );

    expect(okRes.status).toBe(201);
    const json = await okRes.json();
    expect(json.success).toBe(true);
    expect(json.data.application.recipientEmail).toBe(job.contactEmail);
    expect(json.data.application.candidateEmail).toBe("nadine.tchoupo@gmail.com");
    expect(json.data.confirmationSent).toBe(true);

    const savedApps = await listJobApplicationsByUser(undefined, "nadine.tchoupo@gmail.com");
    expect(savedApps).toHaveLength(1);
    expect(savedApps[0].jobId).toBe(job.id);

    // Paiement à l'acte (job_apply_single) débloque uniquement l'offre ciblée
    const targetJob = INITIAL_JOBS[0];
    const otherJob = INITIAL_JOBS[1];
    vi.spyOn(entitlementsModule, "resolveViewerEntitlements").mockResolvedValue({
      user: null,
      isAdmin: false,
      hasAllAccessPass: false,
      cvCreditsRemaining: 0,
      unlockedProgramSlugs: [],
      unlockedJobRefs: [targetJob.slug],
      unlockedSimulatorSlugs: [],
      guestPaidOrders: [],
      guestAccessHashes: [],
      canExportCv: false,
      canApplyDirect: false,
      freeActions: {
        cv_export: false,
        job_apply: false,
        simulator_breakdown: false,
        program_guides: false,
        opportunity_guides: false,
      },
    });

    const otherJobRes = await applyJobPost(
      makeApplyRequest({
        jobId: otherJob.id,
        candidateName: "Nadine Tchoupo",
        candidateEmail: "nadine.other@gmail.com",
        message: "Bonjour je postule sur cette deuxième offre sans abonnement.",
        formStartedAt: Date.now() - 6000,
      })
    );
    expect(otherJobRes.status).toBe(402);

    vi.stubEnv("GMAIL_USER", "nichot.platform@gmail.com");
    vi.stubEnv("GMAIL_APP_PASSWORD", "abcd efgh ijkl mnop");
    const scopedJobRes = await applyJobPost(
      makeApplyRequest({
        jobId: targetJob.id,
        candidateName: "Nadine Tchoupo",
        candidateEmail: "nadine.single@gmail.com",
        message: "Bonjour, voici ma candidature unique payée à l'acte.",
        formStartedAt: Date.now() - 6000,
      })
    );
    expect(scopedJobRes.status).toBe(201);
  });

  it("met à jour toutes les offres en base sans contactEmail via backfillAllJobContactEmails", async () => {
    const customJob = {
      ...INITIAL_JOBS[0],
      id: "job-legacy-missing-email",
      slug: "legacy-missing-email-job",
      externalId: "legacy-1",
      company: "Atlas Maritime SA",
      countrySlug: "gabon",
      contactEmail: null,
    };
    // Simule une ancienne offre sans contactEmail injectée directement
    const allBefore = await listJobs();
    expect(allBefore.every((j) => Boolean(j.contactEmail))).toBe(true);

    await createOrUpdateJob(customJob);
    const backfill = await backfillAllJobContactEmails();
    expect(backfill.total).toBeGreaterThanOrEqual(INITIAL_JOBS.length);

    const refreshed = await listJobs();
    const target = refreshed.find((j) => j.id === "job-legacy-missing-email");
    expect(target?.contactEmail).toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);

    // Vérifie la montée en charge sur 1200+ offres sans contactEmail et l'exclusion des domaines ATS tiers
    expect(
      resolveJobContactEmail({
        company: "Kribi Terminal SA",
        applyUrl: "https://kribiterminal.bamboohr.com/careers/42",
        countrySlug: "cameroun",
        description: "Poste basé à Kribi",
      })
    ).toBe("recrutement@kribiterminal.cm");

    const snap = readLocalSnapshot();
    const baseJob = INITIAL_JOBS[0];
    for (let i = 0; i < 1200; i += 1) {
      snap.jobs.push({
        ...baseJob,
        id: `ext-bulk-${i}`,
        slug: `ext-bulk-${i}`,
        externalId: `bulk:${i}`,
        company: `Partner Corp ${i}`,
        contactEmail: null,
      });
    }
    writeLocalSnapshot(snap);

    const bulkResult = await backfillAllJobContactEmails();
    expect(bulkResult.updated).toBe(1200);
    expect(readLocalSnapshot().jobs.every((j) => Boolean(j.contactEmail))).toBe(true);
  });

  it("refuse les candidatures sur une offre expirée (HTTP 410 JOB_EXPIRED) et filtre par programme", async () => {
    const expiredJob = {
      ...INITIAL_JOBS[0],
      id: "job-expired-test",
      slug: "job-expired-test",
      externalId: "expired-1",
      title: "Expired Cloud Architect",
      expiresAt: "2024-01-15T12:00:00.000Z",
      programSlugs: ["canada-entree-express"],
    };
    await createOrUpdateJob(expiredJob);

    // Offre expirée masquée par défaut dans listJobs et dates normalisées
    const visibleJobs = await listJobs();
    expect(visibleJobs.some((j) => j.id === "job-expired-test")).toBe(false);
    expect(visibleJobs.every((j) => Boolean(j.expiresAt))).toBe(true);

    // Filtre par programme retourne uniquement les offres actives correspondantes
    const expressJobs = await listJobs({ programSlug: "canada-entree-express" });
    expect(expressJobs.length).toBeGreaterThan(0);
    expect(expressJobs.every((j) => (j.programSlugs ?? []).includes("canada-entree-express"))).toBe(
      true
    );

    const res = await applyJobPost(
      makeApplyRequest(
        {
          jobId: "job-expired-test",
          candidateName: "Jean Mbarga",
          candidateEmail: "jean.mbarga@gmail.com",
          message: "Je souhaite soumettre ma candidature pour ce poste.",
          locale: "fr",
          formStartedAt: Date.now() - 8000,
        },
        "10.0.0.99"
      )
    );
    expect(res.status).toBe(410);
    const json = await res.json();
    expect(json.success).toBe(false);
    expect(json.error?.code).toBe("JOB_EXPIRED");
  });
});
