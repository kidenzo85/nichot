"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Copy, Printer } from "lucide-react";
import type {
  CvCountryStandard,
  CvEducationItem,
  CvExperienceItem,
  CvLanguageItem,
  JobRecord,
} from "@/types/domain";
import { buildTailoredCv, getCvStandardSpecs } from "@/lib/cv-engine";
import { useLocale } from "./locale-provider";
import { localizedHref } from "@/lib/i18n/routes";

interface CvStudioClientProps {
  jobs: JobRecord[];
  initialStandard: CvCountryStandard;
  initialJobId: string | null;
}

const STANDARD_KEYS: CvCountryStandard[] = [
  "canada",
  "lituanie",
  "france",
  "cameroun",
  "allemagne",
  "australie",
  "royaume-uni",
  "portugal",
  "emirats",
  "chine",
  "russie",
  "usa",
];

const STANDARD_SHORT_LABELS: Record<CvCountryStandard, { fr: string; en: string }> = {
  canada: { fr: "Canada", en: "Canada" },
  lituanie: { fr: "Lituanie", en: "Lithuania" },
  france: { fr: "France", en: "France" },
  cameroun: { fr: "Cameroun", en: "Cameroon" },
  allemagne: { fr: "Allemagne", en: "Germany" },
  australie: { fr: "Australie", en: "Australia" },
  "royaume-uni": { fr: "UK", en: "UK" },
  portugal: { fr: "Portugal", en: "Portugal" },
  emirats: { fr: "Dubaï", en: "Dubai" },
  chine: { fr: "Chine", en: "China" },
  russie: { fr: "Russie", en: "Russia" },
  usa: { fr: "USA", en: "USA" },
};

export function CvStudioClient({
  jobs,
  initialStandard,
  initialJobId,
}: CvStudioClientProps) {
  const { locale } = useLocale();
  const isEn = locale === "en";
  const specsMap = useMemo(() => getCvStandardSpecs(locale), [locale]);

  const [standardCountry, setStandardCountry] =
    useState<CvCountryStandard>(initialStandard);
  const [selectedJobId, setSelectedJobId] = useState<string>(initialJobId || "");
  const [fullName, setFullName] = useState("Samuel Ndongo");
  const [email, setEmail] = useState(
    isEn ? "samuel.ndongo@example.com" : "samuel.ndongo@exemple.com"
  );
  const [phone, setPhone] = useState("+237 6 90 12 34 56");
  const [location, setLocation] = useState(
    isEn ? "Douala, Cameroon (Open to Relocation)" : "Douala, Cameroun (Mobilité ouverte)"
  );
  const [headline, setHeadline] = useState(
    isEn
      ? "Full-Stack Software Engineer & Technical Coordinator"
      : "Développeur Full-Stack & Coordinateur Projets"
  );
  const [summary, setSummary] = useState(
    isEn
      ? "Software professional with 4+ years building scalable web applications, digital workflows, and cross-functional delivery teams."
      : "Professionnel expérimenté avec 4 ans d'expérience dans le déploiement d'applications web modernes, la gestion de flux digitaux et la coordination d'équipes."
  );
  const [skillsText, setSkillsText] = useState(
    isEn
      ? "Next.js, TypeScript, React, PostgreSQL, REST APIs, Project Delivery, English, French"
      : "Next.js, TypeScript, React, PostgreSQL, API REST, Gestion de projet, Français, Anglais"
  );
  const [experiences, setExperiences] = useState<CvExperienceItem[]>(
    isEn
      ? [
          {
            role: "Full-Stack Web Developer",
            company: "Wouri Digital Services",
            location: "Douala",
            period: "Jan 2023 - Present",
            achievements: [
              "Built Next.js and PostgreSQL platforms serving 15,000+ active users.",
              "Cut critical page load latency by 35% through query tuning.",
            ],
          },
          {
            role: "Operations & Support Analyst",
            company: "Afrique Transit Logistique",
            location: "Douala",
            period: "Mar 2021 - Dec 2022",
            achievements: [
              "Managed daily import/export shipping records and carrier scheduling.",
            ],
          },
        ]
      : [
          {
            role: "Développeur Web Full-Stack",
            company: "Wouri Digital Services",
            location: "Douala",
            period: "Jan. 2023 - Présent",
            achievements: [
              "Conception de plateformes Next.js et PostgreSQL utilisées par plus de 15 000 clients.",
              "Réduction de 35 % du temps de chargement des pages critiques.",
            ],
          },
          {
            role: "Analyste Support & Opérations",
            company: "Afrique Transit Logistique",
            location: "Douala",
            period: "Mars 2021 - Déc. 2022",
            achievements: [
              "Suivi quotidien des dossiers d'import-export et coordination transport.",
            ],
          },
        ]
  );
  const [education, setEducation] = useState<CvEducationItem[]>(
    isEn
      ? [
          {
            degree: "BSc in Software Engineering",
            school: "University of Douala",
            year: "2020",
          },
        ]
      : [
          {
            degree: "Licence Professionnelle en Génie Logiciel",
            school: "Université de Douala",
            year: "2020",
          },
        ]
  );
  const [languages, setLanguages] = useState<CvLanguageItem[]>(
    isEn
      ? [
          { name: "English", level: "Fluent (CEFR B2-C1)" },
          { name: "French", level: "Native / C2 (NCLC 9)" },
        ]
      : [
          { name: "Français", level: "Courant (C1 / NCLC 9)" },
          { name: "Anglais", level: "Professionnel (B2)" },
        ]
  );

  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [copiedLetter, setCopiedLetter] = useState(false);
  const [mobilePanel, setMobilePanel] = useState<"edit" | "preview">("edit");

  const selectedJob = useMemo(
    () => jobs.find((j) => j.id === selectedJobId) ?? null,
    [jobs, selectedJobId]
  );

  const spec = specsMap[standardCountry];

  const skills = useMemo(
    () =>
      skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    [skillsText]
  );

  const generated = useMemo(
    () =>
      buildTailoredCv({
        standardCountry,
        fullName,
        email,
        phone,
        location,
        headline,
        summary,
        experiences,
        education,
        skills,
        languages,
        targetJob: selectedJob,
        locale,
      }),
    [
      standardCountry,
      fullName,
      email,
      phone,
      location,
      headline,
      summary,
      experiences,
      education,
      skills,
      languages,
      selectedJob,
      locale,
    ]
  );

  const handleSelectJob = (jobId: string) => {
    setSelectedJobId(jobId);
    const job = jobs.find((j) => j.id === jobId);
    if (job && STANDARD_KEYS.includes(job.countrySlug as CvCountryStandard)) {
      setStandardCountry(job.countrySlug as CvCountryStandard);
    }
  };

  const addExperience = () => {
    setExperiences((prev) => [
      ...prev,
      {
        role: isEn ? "New role" : "Nouveau poste",
        company: isEn ? "Company name" : "Nom de l'entreprise",
        location: isEn ? "City" : "Ville",
        period: "2022 - 2024",
        achievements: [
          isEn
            ? "Describe one quantified deliverable or achievement."
            : "Décris un résultat concret et chiffré.",
        ],
      },
    ]);
  };

  const handleSaveToServer = async () => {
    setSavedNotice(null);
    const res = await fetch("/api/v1/cv/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        standardCountry,
        targetJobId: selectedJob?.id ?? null,
        fullName,
        email,
        phone,
        location,
        headline,
        summary,
        experiences,
        education,
        skills,
        languages,
        saveAndUnlockExport: false,
      }),
    });
    const payload = await res.json();
    if (payload.success) {
      setSavedNotice(
        isEn
          ? `Resume verified (ATS Score: ${payload.data.analysis.atsScore}%). You can now export as PDF.`
          : `CV généré (Score ATS : ${payload.data.analysis.atsScore} %). Tu peux maintenant l'enregistrer en PDF.`
      );
    } else {
      setSavedNotice(
        payload.error?.message ||
          (isEn ? "Unable to save right now." : "Impossible de sauvegarder pour l'instant.")
      );
    }
  };

  const handlePrintPdf = () => {
    window.print();
  };

  const handleCopyLetter = async () => {
    try {
      await navigator.clipboard.writeText(generated.coverLetter);
      setCopiedLetter(true);
      setTimeout(() => setCopiedLetter(false), 2500);
    } catch {
      // Ignoré
    }
  };

  return (
    <div className="space-y-8">
      {/* Barre de choix standard pays & offre ciblée (masquée à l'impression) */}
      <section className="no-print rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7">
        <div className="mb-5">
          <p className="text-sm font-bold text-[#0F2A4A]">
            {isEn
              ? "1. Select target destination resume standard:"
              : "1. Choisis le format du pays souhaité :"}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
            {STANDARD_KEYS.map((key) => {
              const s = specsMap[key];
              const active = standardCountry === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStandardCountry(key)}
                  className={`flex min-h-[54px] items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-bold transition ${
                    active
                      ? "border-[#0F2A4A] bg-[#0F2A4A] text-white shadow-sm"
                      : "border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100"
                  }`}
                >
                  <span className="text-lg" aria-hidden="true">
                    {s.flag}
                  </span>
                  <span>
                    {isEn ? STANDARD_SHORT_LABELS[key].en : STANDARD_SHORT_LABELS[key].fr}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Cibler une offre précise */}
        <div className="grid gap-4 border-t border-slate-100 pt-5 md:grid-cols-12">
          <div className="md:col-span-7">
            <label
              htmlFor="target-job-select"
              className="mb-1.5 block text-sm font-bold text-[#0F2A4A]"
            >
              {isEn
                ? "2. (Optional) Match keywords against a live job posting:"
                : "2. (Optionnel) Fabriquer un CV aligné sur une offre précise :"}
            </label>
            <select
              id="target-job-select"
              value={selectedJobId}
              onChange={(e) => handleSelectJob(e.target.value)}
              className="min-h-[50px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold"
            >
              <option value="">
                {isEn
                  ? "-- General resume matching country rules --"
                  : "-- CV Général selon le format du pays --"}
              </option>
              {jobs.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.title} - {job.company} ({job.countrySlug.toUpperCase()})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col justify-end md:col-span-5">
            <div className="rounded-xl border border-teal-200 bg-teal-50 p-3.5 text-xs text-teal-900">
              <p className="font-bold">
                {isEn ? `Rule ${spec.flag} ${spec.label}:` : `Règle ${spec.flag} ${spec.label} :`}
              </p>
              <p className="mt-0.5">{spec.photoGuidance}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Onglets rapides sur mobile (< lg) pour éviter un défilement long */}
      <div className="no-print sticky top-[92px] z-30 grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-white/95 p-1.5 shadow-sm backdrop-blur-md lg:hidden">
        <button
          type="button"
          onClick={() => setMobilePanel("edit")}
          className={`min-h-[48px] rounded-xl px-3 py-2 text-xs font-extrabold transition ${
            mobilePanel === "edit"
              ? "bg-[#0F2A4A] text-white"
              : "text-slate-700 hover:bg-slate-100"
          }`}
        >
          {isEn ? "Edit my details" : "Remplir mes infos"}
        </button>
        <button
          type="button"
          onClick={() => setMobilePanel("preview")}
          className={`min-h-[48px] rounded-xl px-3 py-2 text-xs font-extrabold transition ${
            mobilePanel === "preview"
              ? "bg-[#0D9488] text-white"
              : "text-slate-700 hover:bg-slate-100"
          }`}
        >
          {isEn ? `Preview (${generated.atsScore}%)` : `Voir mon CV (${generated.atsScore}%)`}
        </button>
      </div>

      {/* Grille éditeur + Aperçu temps réel */}
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Colonne Formulaire */}
        <section
          className={`no-print space-y-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 lg:col-span-5 lg:block ${
            mobilePanel === "edit" ? "block" : "hidden"
          }`}
        >
          <h2 className="font-display text-xl font-extrabold text-[#0F2A4A]">
            {isEn ? "Your details" : "Tes informations"}
          </h2>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {isEn ? "Full name" : "Nom complet"}
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="min-h-[46px] w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {isEn ? "Phone" : "Téléphone"}
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="min-h-[46px] w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {isEn ? "Email" : "E-mail"}
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="min-h-[46px] w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                {isEn ? "City & Country" : "Ville & Pays"}
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="min-h-[46px] w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {isEn ? "Target job title" : "Titre du poste recherché"}
            </label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="min-h-[46px] w-full rounded-xl border border-slate-300 px-3 text-sm font-semibold"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {isEn ? "Professional summary" : "Présentation courte"}
            </label>
            <textarea
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-3 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {isEn ? "Core skills (comma-separated)" : "Compétences (séparées par une virgule)"}
            </label>
            <textarea
              rows={2}
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-3 text-sm"
            />
          </div>

          <div className="space-y-3 border-t border-slate-100 pt-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold text-[#0F2A4A]">
                {isEn ? "Work Experience" : "Expériences professionnelles"}
              </p>
              <button
                type="button"
                onClick={addExperience}
                className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-[#0F2A4A] hover:bg-slate-200"
              >
                {isEn ? "+ Add role" : "+ Ajouter un poste"}
              </button>
            </div>

            {experiences.map((exp, idx) => (
              <div key={idx} className="space-y-2 rounded-xl bg-[#FAF9F6] p-3">
                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    value={exp.role}
                    onChange={(e) => {
                      const val = e.target.value;
                      setExperiences((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, role: val } : item))
                      );
                    }}
                    placeholder={isEn ? "Job title" : "Intitulé du poste"}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold"
                  />
                  <input
                    type="text"
                    value={exp.company}
                    onChange={(e) => {
                      const val = e.target.value;
                      setExperiences((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, company: val } : item))
                      );
                    }}
                    placeholder={isEn ? "Company" : "Entreprise"}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={exp.location}
                    onChange={(e) => {
                      const val = e.target.value;
                      setExperiences((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, location: val } : item))
                      );
                    }}
                    placeholder={isEn ? "City" : "Ville"}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={exp.period}
                    onChange={(e) => {
                      const val = e.target.value;
                      setExperiences((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, period: val } : item))
                      );
                    }}
                    placeholder={isEn ? "Dates" : "Période"}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                  />
                </div>
                <textarea
                  rows={2}
                  value={exp.achievements.join("\n")}
                  onChange={(e) => {
                    const lines = e.target.value.split("\n");
                    setExperiences((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, achievements: lines } : item
                      )
                    );
                  }}
                  placeholder={isEn ? "One achievement per line" : "Une réalisation par ligne"}
                  className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs"
                />
              </div>
            ))}
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-4">
            <p className="text-sm font-bold text-[#0F2A4A]">
              {isEn ? "Education & Languages" : "Formation & Langues"}
            </p>
            {education.map((edu, idx) => (
              <div key={idx} className="grid gap-2 sm:grid-cols-3">
                <input
                  type="text"
                  value={edu.degree}
                  onChange={(e) => {
                    const val = e.target.value;
                    setEducation((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, degree: val } : item))
                    );
                  }}
                  placeholder={isEn ? "Degree" : "Diplôme"}
                  className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs sm:col-span-2"
                />
                <input
                  type="text"
                  value={edu.school}
                  onChange={(e) => {
                    const val = e.target.value;
                    setEducation((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, school: val } : item))
                    );
                  }}
                  placeholder={isEn ? "University / Year" : "École / Année"}
                  className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                />
              </div>
            ))}

            <div className="grid gap-2 sm:grid-cols-2">
              {languages.map((lang, idx) => (
                <div key={idx} className="flex gap-1.5">
                  <input
                    type="text"
                    value={lang.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setLanguages((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, name: val } : item))
                      );
                    }}
                    className="w-1/2 rounded-lg border border-slate-300 px-2.5 py-2 text-xs font-semibold"
                  />
                  <input
                    type="text"
                    value={lang.level}
                    onChange={(e) => {
                      const val = e.target.value;
                      setLanguages((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, level: val } : item))
                      );
                    }}
                    className="w-1/2 rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              onClick={handleSaveToServer}
              className="min-h-[52px] flex-1 rounded-xl bg-[#0F2A4A] px-4 py-3 text-sm font-bold text-white hover:bg-[#1E3A5F]"
            >
              {isEn ? "Save & Verify ATS Score" : "Enregistrer & Vérifier Score"}
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 py-3 text-sm font-extrabold text-white hover:bg-[#0F766E]"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>{isEn ? "Export PDF" : "Enregistrer en PDF"}</span>
            </button>
          </div>

          {savedNotice && (
            <p className="rounded-xl bg-emerald-50 p-3 text-xs font-bold text-emerald-900">
              {savedNotice}
            </p>
          )}
        </section>

        {/* Colonne Analyse ATS + Aperçu CV Imprimable */}
        <section
          className={`space-y-6 lg:col-span-7 lg:block print:block ${
            mobilePanel === "preview" ? "block" : "hidden"
          }`}
        >
          {/* Analyse ATS */}
          <div className="no-print rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-[#0F766E]">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {isEn
                    ? `ATS Check & Standard ${spec.flag}`
                    : `Analyse ATS & Compatibilité ${spec.flag}`}
                </span>
                <p className="font-display text-2xl font-extrabold text-[#0F2A4A]">
                  {isEn
                    ? `Match score: ${generated.atsScore}%`
                    : `Score d'adéquation : ${generated.atsScore} %`}
                </p>
              </div>
              <Link
                href={localizedHref("pricing", locale)}
                className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-900"
              >
                {isEn ? "Resume Pro Pass · Unlimited PDF" : "Pass CV Pro · Export illimité"}
              </Link>
            </div>

            {selectedJob && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-emerald-50 p-3 text-xs">
                  <p className="font-bold text-emerald-900">
                    {isEn
                      ? `Matched job keywords (${generated.matchedKeywords.length}):`
                      : `Mots-clés de l'offre présents (${generated.matchedKeywords.length}) :`}
                  </p>
                  <p className="mt-1 text-emerald-800">
                    {generated.matchedKeywords.join(", ") ||
                      (isEn ? "Add keywords from the posting." : "Ajoutez des mots-clés de l'offre.")}
                  </p>
                </div>
                <div className="rounded-xl bg-amber-50 p-3 text-xs">
                  <p className="font-bold text-amber-900">
                    {isEn
                      ? `Suggested keywords to add (${generated.missingKeywords.length}):`
                      : `Mots-clés conseillés à ajouter (${generated.missingKeywords.length}) :`}
                  </p>
                  <p className="mt-1 text-amber-800">
                    {generated.missingKeywords.join(", ") ||
                      (isEn ? "Every posting keyword matched!" : "Tous les mots-clés sont couverts !")}
                  </p>
                </div>
              </div>
            )}

            <ul className="mt-4 space-y-1 text-xs text-slate-600">
              {spec.atsTips.map((tip) => (
                <li key={tip} className="flex items-start gap-1.5">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0D9488]" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Feuille CV Rendue (Format imprimable A4 / Lettre US) */}
          <div className="cv-print-sheet rounded-2xl border border-slate-300 bg-white p-7 shadow-md sm:p-10">
            <div className="flex items-start justify-between gap-4 border-b-2 border-[#0F2A4A] pb-5">
              <div>
                <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight text-[#0F2A4A]">
                  {fullName}
                </h2>
                <p className="mt-1 text-sm font-bold text-[#0D9488]">
                  {generated.optimizedHeadline}
                </p>
                <p className="mt-2 text-xs text-slate-600">
                  {location} · {phone} · {email}
                </p>
              </div>

              {spec.photoAllowed && (
                <div className="flex h-20 w-16 shrink-0 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-center text-[10px] font-semibold text-slate-500">
                  {isEn ? "Photo" : "Photo"}
                  <br />
                  pro
                </div>
              )}
            </div>

            <div className="mt-5 space-y-5 text-sm text-slate-800">
              <div>
                <h3 className="border-b border-slate-200 pb-1 text-xs font-extrabold uppercase tracking-wider text-[#0F2A4A]">
                  {isEn ? "Professional Summary" : "Profil Professionnel"}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-700">
                  {generated.optimizedSummary}
                </p>
              </div>

              <div>
                <h3 className="border-b border-slate-200 pb-1 text-xs font-extrabold uppercase tracking-wider text-[#0F2A4A]">
                  {isEn ? "Core Skills" : "Compétences Clés"}
                </h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {generated.prioritizedSkills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="border-b border-slate-200 pb-1 text-xs font-extrabold uppercase tracking-wider text-[#0F2A4A]">
                  {isEn ? "Work Experience" : "Expériences Professionnelles"}
                </h3>
                <div className="mt-2.5 space-y-3">
                  {experiences.map((exp, idx) => (
                    <div key={idx}>
                      <div className="flex flex-wrap justify-between gap-1 text-xs">
                        <strong className="text-[#0F2A4A]">
                          {exp.role} - {exp.company}
                        </strong>
                        <span className="font-semibold text-slate-500">
                          {exp.location} | {exp.period}
                        </span>
                      </div>
                      <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-slate-700">
                        {exp.achievements.filter(Boolean).map((a, aIdx) => (
                          <li key={aIdx}>{a}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <h3 className="border-b border-slate-200 pb-1 text-xs font-extrabold uppercase tracking-wider text-[#0F2A4A]">
                    {isEn ? "Education" : "Formation"}
                  </h3>
                  <ul className="mt-2 space-y-1 text-xs text-slate-700">
                    {education.map((edu, idx) => (
                      <li key={idx}>
                        <strong>{edu.degree}</strong> - {edu.school} ({edu.year})
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="border-b border-slate-200 pb-1 text-xs font-extrabold uppercase tracking-wider text-[#0F2A4A]">
                    {isEn ? "Languages" : "Langues"}
                  </h3>
                  <ul className="mt-2 space-y-1 text-xs text-slate-700">
                    {languages.map((lang, idx) => (
                      <li key={idx}>
                        <strong>{lang.name}</strong> : {lang.level}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {standardCountry === "cameroun" && (
                <p className="border-t border-slate-100 pt-2 text-[11px] italic text-slate-500">
                  {isEn
                    ? "Professional references available upon request."
                    : "Références professionnelles disponibles sur demande."}
                </p>
              )}
            </div>
          </div>

          {/* Lettre d'accompagnement générée */}
          <div className="no-print rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="font-display text-lg font-bold text-[#0F2A4A]">
                {isEn
                  ? "Ready-to-send Cover Letter / Recruiter Note"
                  : "Lettre d'accompagnement / Message recruteur prêt à envoyer"}
              </h3>
              <button
                type="button"
                onClick={handleCopyLetter}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-bold text-[#0F2A4A] hover:bg-slate-200"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {copiedLetter
                    ? isEn
                      ? "Copied!"
                      : "Copié !"
                    : isEn
                      ? "Copy letter"
                      : "Copier la lettre"}
                </span>
              </button>
            </div>
            <pre className="whitespace-pre-wrap rounded-xl bg-[#FAF9F6] p-4 font-sans text-xs leading-relaxed text-slate-700">
              {generated.coverLetter}
            </pre>
          </div>
        </section>
      </div>
    </div>
  );
}
