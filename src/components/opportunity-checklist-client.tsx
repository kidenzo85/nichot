"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { CheckCircle2, Copy } from "lucide-react";
import { useLocale } from "./locale-provider";
import type { ProgramStep } from "@/types/domain";

interface OpportunityChecklistClientProps {
  opportunitySlug: string;
  steps: ProgramStep[];
}

const OPP_STORAGE_EVENT = "nichot-opp-storage";

function subscribeToLocalStorage(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  window.addEventListener(OPP_STORAGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(OPP_STORAGE_EVENT, callback);
  };
}

export function OpportunityChecklistClient({
  opportunitySlug,
  steps,
}: OpportunityChecklistClientProps) {
  const { locale } = useLocale();
  const isEn = locale === "en";
  const storageKey = `nichot-opp-steps-${opportunitySlug}`;
  const [copiedStep, setCopiedStep] = useState<number | null>(null);

  const rawStored = useSyncExternalStore(
    subscribeToLocalStorage,
    () => {
      try {
        return window.localStorage.getItem(storageKey) ?? "[]";
      } catch {
        return "[]";
      }
    },
    () => "[]"
  );

  const completedSteps = useMemo(() => {
    try {
      const parsed = JSON.parse(rawStored) as unknown;
      if (Array.isArray(parsed)) {
        return parsed.filter((n): n is number => typeof n === "number");
      }
    } catch {
      // Ignore invalid JSON
    }
    return [];
  }, [rawStored]);

  const toggleStep = (stepNumber: number) => {
    const next = completedSteps.includes(stepNumber)
      ? completedSteps.filter((n) => n !== stepNumber)
      : [...completedSteps, stepNumber].sort((a, b) => a - b);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
      window.dispatchEvent(new Event(OPP_STORAGE_EVENT));
    } catch {
      // Ignore storage failures
    }
  };

  const handleCopy = async (stepNumber: number, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedStep(stepNumber);
      setTimeout(() => setCopiedStep(null), 2500);
    } catch {
      // Ignore clipboard failures
    }
  };

  const progressPercent = Math.round(
    (completedSteps.length / Math.max(1, steps.length)) * 100
  );

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            {isEn
              ? "100% Free Interactive Checklist"
              : "Liste d'étapes gratuite et confidentielle"}
          </span>
          <h2 className="mt-2 font-display text-2xl font-extrabold text-[#0F2A4A]">
            {isEn
              ? `Prepare your file step by step (${steps.length} steps)`
              : `Prépare ton dossier étape par étape (${steps.length} étapes)`}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {isEn
              ? "Your progress stays private on your device. Check off each step as you complete it."
              : "Ton avancement reste enregistré uniquement sur ton appareil. Coche chaque étape une fois terminée."}
          </p>
        </div>

        <div className="w-full sm:w-56">
          <div className="mb-1 flex justify-between text-xs font-bold text-[#0F2A4A]">
            <span>{isEn ? "Progress" : "Avancement"}</span>
            <span>{progressPercent} %</span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-[#0D9488] transition-all"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {steps.map((step) => {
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
                      {isEn
                        ? `Estimated duration: ~${step.estimatedDays} day(s)`
                        : `Délai conseillé : ~${step.estimatedDays} jour(s)`}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => toggleStep(step.stepNumber)}
                  className={`inline-flex min-h-[48px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
                    isDone
                      ? "bg-emerald-600 text-white"
                      : "border border-slate-300 bg-white text-[#0F2A4A] hover:bg-slate-50"
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {isDone
                      ? isEn
                        ? "Completed"
                        : "Étape faite"
                      : isEn
                        ? "Mark as done"
                        : "C'est fait"}
                  </span>
                </button>
              </div>

              <div className="mt-4 space-y-3 pl-0 sm:pl-12">
                <p className="text-sm leading-relaxed text-slate-700">{step.description}</p>
                <p className="rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-xs font-semibold text-teal-900">
                  {isEn ? "Practical tip: " : "Conseil pratique : "}
                  {step.tip}
                </p>

                {step.templateContent && (
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-bold uppercase text-[#0F2A4A]">
                        {step.templateTitle ||
                          (isEn ? "Official template" : "Modèle prêt à copier")}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleCopy(step.stepNumber, step.templateContent!)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1 text-xs font-bold text-[#0F2A4A] hover:bg-slate-200"
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {copiedStep === step.stepNumber
                            ? isEn
                              ? "Copied!"
                              : "Copié !"
                            : isEn
                              ? "Copy template"
                              : "Copier le modèle"}
                        </span>
                      </button>
                    </div>
                    <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-700">
                      {step.templateContent}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
