"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Copy, Lock, Unlock } from "lucide-react";
import type { ImmigrationProgramRecord } from "@/types/domain";
import { evaluateProgramEligibility, type EligibilityInput } from "@/lib/eligibility";
import { useCurrency } from "./currency-provider";

interface ProgramCopilotClientProps {
  program: ImmigrationProgramRecord;
  initialUnlocked: boolean;
  initialCompletedSteps: number[];
  isLoggedIn: boolean;
}

export function ProgramCopilotClient({
  program,
  initialUnlocked,
  initialCompletedSteps,
  isLoggedIn,
}: ProgramCopilotClientProps) {
  const { formatEur } = useCurrency();
  const [unlocked, setUnlocked] = useState(initialUnlocked);
  const [completedSteps, setCompletedSteps] = useState<number[]>(initialCompletedSteps);
  const [savingStep, setSavingStep] = useState(false);
  const [copiedStep, setCopiedStep] = useState<number | null>(null);

  // Test d'éligibilité
  const [eligInput, setEligInput] = useState<EligibilityInput>({
    age: 29,
    experienceYears: 3,
    educationLevel: "licence",
    languageLevel: "courant",
    hasJobOffer: false,
  });
  const [showEligResult, setShowEligResult] = useState(false);

  // Déblocage express
  const [checkoutEmail, setCheckoutEmail] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"mobile_money" | "card">("mobile_money");
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutMessage, setCheckoutMessage] = useState<string | null>(null);

  const eligResult = evaluateProgramEligibility(program, eligInput);

  const toggleStep = async (stepNumber: number) => {
    if (!unlocked) return;
    const next = completedSteps.includes(stepNumber)
      ? completedSteps.filter((n) => n !== stepNumber)
      : [...completedSteps, stepNumber].sort((a, b) => a - b);
    setCompletedSteps(next);

    if (!isLoggedIn) return;
    setSavingStep(true);
    try {
      await fetch("/api/v1/procedures/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          programSlug: program.slug,
          completedSteps: next,
        }),
      });
    } finally {
      setSavingStep(false);
    }
  };

  const handleCopyTemplate = async (stepNumber: number, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedStep(stepNumber);
      setTimeout(() => setCopiedStep(null), 2500);
    } catch {
      // Ignoré
    }
  };

  const handleUnlockCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutLoading(true);
    setCheckoutMessage(null);
    try {
      const res = await fetch("/api/v1/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productType: "program_pack",
          productRef: program.slug,
          email: checkoutEmail || "candidat@nichot.com",
          currency: "XAF",
          paymentMethod,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setUnlocked(true);
        setCheckoutMessage(
          `Paiement confirmé (${data.data.order.referenceCode}) ! Toutes les étapes et lettres types sont débloquées.`
        );
      } else {
        setCheckoutMessage(data.error?.message || "Erreur lors du paiement.");
      }
    } finally {
      setCheckoutLoading(false);
    }
  };

  const progressPercent = Math.round(
    (completedSteps.length / Math.max(1, program.steps.length)) * 100
  );

  return (
    <div className="space-y-10">
      {/* 1. Test d'éligibilité express gratuit */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-[#0F766E]">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Test gratuit en 60 secondes
            </span>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-[#0F2A4A]">
              Suis-je éligible à ce programme ?
            </h2>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label htmlFor="elig-age" className="mb-1.5 block text-xs font-bold text-slate-700">
              Ton âge
            </label>
            <input
              id="elig-age"
              type="number"
              min={18}
              max={65}
              value={eligInput.age}
              onChange={(e) =>
                setEligInput((prev) => ({ ...prev, age: Number(e.target.value) || 25 }))
              }
              className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3 text-sm font-semibold"
            />
          </div>

          <div>
            <label htmlFor="elig-exp" className="mb-1.5 block text-xs font-bold text-slate-700">
              Années d&apos;expérience
            </label>
            <input
              id="elig-exp"
              type="number"
              min={0}
              max={40}
              value={eligInput.experienceYears}
              onChange={(e) =>
                setEligInput((prev) => ({
                  ...prev,
                  experienceYears: Number(e.target.value) || 0,
                }))
              }
              className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3 text-sm font-semibold"
            />
          </div>

          <div>
            <label htmlFor="elig-edu" className="mb-1.5 block text-xs font-bold text-slate-700">
              Niveau d&apos;études
            </label>
            <select
              id="elig-edu"
              value={eligInput.educationLevel}
              onChange={(e) =>
                setEligInput((prev) => ({
                  ...prev,
                  educationLevel: e.target.value as EligibilityInput["educationLevel"],
                }))
              }
              className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold"
            >
              <option value="secondaire">Bac / Technique</option>
              <option value="bac2">BTS / DUT (Bac+2)</option>
              <option value="licence">Licence (Bac+3)</option>
              <option value="master_plus">Master / Doctorat</option>
            </select>
          </div>

          <div>
            <label htmlFor="elig-lang" className="mb-1.5 block text-xs font-bold text-slate-700">
              Niveau de langue
            </label>
            <select
              id="elig-lang"
              value={eligInput.languageLevel}
              onChange={(e) =>
                setEligInput((prev) => ({
                  ...prev,
                  languageLevel: e.target.value as EligibilityInput["languageLevel"],
                }))
              }
              className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold"
            >
              <option value="debutant">Débutant (A1-A2)</option>
              <option value="intermediaire">Intermédiaire (B1)</option>
              <option value="courant">Courant (B2-C1)</option>
              <option value="bilingue">Bilingue FR/EN</option>
            </select>
          </div>

          <div className="flex flex-col justify-end">
            <label className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                checked={eligInput.hasJobOffer}
                onChange={(e) =>
                  setEligInput((prev) => ({ ...prev, hasJobOffer: e.target.checked }))
                }
                className="h-5 w-5 rounded border-slate-300 accent-[#0D9488]"
              />
              J&apos;ai déjà une offre d&apos;emploi
            </label>
            <button
              type="button"
              onClick={() => setShowEligResult(true)}
              className="min-h-[48px] rounded-xl bg-[#0D9488] px-4 py-2 text-sm font-bold text-white hover:bg-[#0F766E]"
            >
              Calculer mes chances
            </button>
          </div>
        </div>

        {showEligResult && (
          <div className="mt-6 rounded-2xl border border-teal-200 bg-teal-50/70 p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase text-teal-800">
                  Résultat estimatif pour {program.name}
                </p>
                <p className="font-display text-2xl font-extrabold text-[#0F2A4A]">
                  {eligResult.score} % · {eligResult.verdictLabel}
                </p>
              </div>
              <Link
                href={`/cv-studio?standard=${program.countrySlug}&program=${encodeURIComponent(
                  program.slug
                )}`}
                className="inline-flex min-h-[48px] items-center rounded-xl bg-[#0F2A4A] px-4 py-2 text-sm font-bold text-white"
              >
                Préparer mon CV pour ce pays →
              </Link>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div>
                <p className="text-xs font-bold uppercase text-emerald-900">Tes points forts :</p>
                <ul className="mt-1.5 space-y-1 text-sm text-slate-800">
                  {eligResult.strengths.map((s) => (
                    <li key={s}>✓ {s}</li>
                  ))}
                </ul>
              </div>
              {eligResult.actionItems.length > 0 && (
                <div>
                  <p className="text-xs font-bold uppercase text-amber-900">
                    Pour améliorer tes chances :
                  </p>
                  <ul className="mt-1.5 space-y-1 text-sm text-slate-800">
                    {eligResult.actionItems.map((a) => (
                      <li key={a}>→ {a}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* 2. Copilote Pas-à-Pas (Monétisation Self-Service) */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              {unlocked ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
                  <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                  Parcours complet débloqué
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  Étape 1 gratuite · Pack procédure complète :{" "}
                  {formatEur(program.guidePriceEur)}
                </span>
              )}
              {savingStep && (
                <span className="text-xs font-semibold text-slate-500">
                  Enregistrement...
                </span>
              )}
            </div>

            <h2 className="mt-2 font-display text-2xl font-extrabold text-[#0F2A4A]">
              Suivre la procédure pas à pas ({program.steps.length} étapes)
            </h2>
          </div>

          {unlocked && (
            <div className="w-full sm:w-56">
              <div className="mb-1 flex justify-between text-xs font-bold text-[#0F2A4A]">
                <span>Avancement</span>
                <span>{progressPercent} %</span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-[#0D9488] transition-all"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {checkoutMessage && (
          <div className="mb-6 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-sm font-bold text-emerald-900">
            {checkoutMessage}
          </div>
        )}

        <div className="space-y-4">
          {program.steps.map((step, index) => {
            const isFreePreview = index === 0;
            const visible = unlocked || isFreePreview;
            const isDone = completedSteps.includes(step.stepNumber);

            return (
              <div
                key={step.stepNumber}
                className={`rounded-2xl border p-5 transition ${
                  isDone
                    ? "border-emerald-300 bg-emerald-50/40"
                    : "border-slate-200 bg-[#FAF9F6]"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0F2A4A] text-sm font-extrabold text-white">
                      {step.stepNumber}
                    </span>
                    <div>
                      <h3 className="font-display text-lg font-bold text-[#0F2A4A]">
                        {step.title}
                      </h3>
                      <p className="text-xs font-semibold text-slate-500">
                        Durée moyenne estimée : ~{step.estimatedDays} jour(s)
                        {isFreePreview && !unlocked ? " · Aperçu gratuit" : ""}
                      </p>
                    </div>
                  </div>

                  {unlocked && (
                    <button
                      type="button"
                      onClick={() => toggleStep(step.stepNumber)}
                      className={`inline-flex min-h-[46px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
                        isDone
                          ? "bg-emerald-600 text-white"
                          : "border border-slate-300 bg-white text-[#0F2A4A] hover:bg-slate-50"
                      }`}
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>{isDone ? "Étape terminée" : "Marquer comme fait"}</span>
                    </button>
                  )}
                </div>

                {visible ? (
                  <div className="mt-4 space-y-3 pl-0 sm:pl-12">
                    <p className="text-sm leading-relaxed text-slate-700">{step.description}</p>
                    <p className="rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-xs font-semibold text-teal-900">
                      Conseil pratique : {step.tip}
                    </p>

                    {step.templateContent && (
                      <div className="rounded-xl border border-slate-200 bg-white p-4">
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-bold uppercase text-[#0F2A4A]">
                            {step.templateTitle || "Modèle de document officiel"}
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyTemplate(step.stepNumber, step.templateContent!)
                            }
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1 text-xs font-bold text-[#0F2A4A] hover:bg-slate-200"
                          >
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {copiedStep === step.stepNumber ? "Copié !" : "Copier le modèle"}
                            </span>
                          </button>
                        </div>
                        <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-700">
                          {step.templateContent}
                        </pre>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="mt-3 text-sm font-medium text-slate-500 sm:pl-12">
                    Étape réservée au dossier guidé : instructions exactes, pièges à éviter et
                    modèles de lettres prêts à copier.
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Formulaire de déblocage immédiat si verrouillé */}
        {!unlocked && (
          <div className="mt-8 rounded-2xl border-2 border-[#0F2A4A] bg-gradient-to-br from-[#0F2A4A] to-[#1E3A5F] p-6 text-white sm:p-8">
            <div className="grid items-center gap-6 lg:grid-cols-12">
              <div className="space-y-2 lg:col-span-7">
                <span className="inline-block rounded-full bg-amber-400 px-3 py-1 text-xs font-extrabold text-slate-900">
                  Économise des centaines d&apos;euros d&apos;agence
                </span>
                <h3 className="font-display text-2xl font-extrabold text-white">
                  Débloque le guide complet {program.name} - {formatEur(program.guidePriceEur)}
                </h3>
                <p className="text-sm text-slate-200">
                  Inclus immédiatement : toutes les étapes avec cases à cocher, modèles de lettres
                  officielles à copier + 2 crédits CV adaptés offerts.
                </p>
              </div>

              <form onSubmit={handleUnlockCheckout} className="space-y-3 lg:col-span-5">
                <input
                  type="email"
                  required
                  value={checkoutEmail}
                  onChange={(e) => setCheckoutEmail(e.target.value)}
                  placeholder="Ton adresse e-mail pour recevoir l'accès"
                  className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-900"
                />
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("mobile_money")}
                    className={`min-h-[46px] rounded-xl px-3 text-xs font-bold ${
                      paymentMethod === "mobile_money"
                        ? "bg-amber-400 text-slate-900"
                        : "bg-white/15 text-white"
                    }`}
                  >
                    Mobile Money (OM / MoMo)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("card")}
                    className={`min-h-[46px] rounded-xl px-3 text-xs font-bold ${
                      paymentMethod === "card"
                        ? "bg-amber-400 text-slate-900"
                        : "bg-white/15 text-white"
                    }`}
                  >
                    Carte Bancaire
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={checkoutLoading}
                  className="min-h-[54px] w-full rounded-xl bg-[#0D9488] px-5 py-3 text-sm font-extrabold text-white shadow-md hover:bg-[#0F766E] disabled:opacity-60"
                >
                  {checkoutLoading
                    ? "Validation en cours..."
                    : `Débloquer maintenant (${formatEur(program.guidePriceEur)})`}
                </button>
              </form>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
