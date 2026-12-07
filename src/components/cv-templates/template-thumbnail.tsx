"use client";

import type { CvAccentColorId } from "@/types/domain";
import { CV_ACCENT_COLORS, type CvTemplateSpec } from "@/lib/cv-standards";

interface TemplateThumbnailProps {
  template: CvTemplateSpec;
  accentColor: CvAccentColorId;
}

export function TemplateThumbnail({ template, accentColor }: TemplateThumbnailProps) {
  const palette = CV_ACCENT_COLORS[accentColor];
  const primary = template.supportsAccentColor ? palette.primary : "#0F2A4A";
  const secondary = template.supportsAccentColor ? palette.secondary : "#0D9488";
  const softBg = template.supportsAccentColor ? palette.softBg : "#F1F5F9";

  if (template.previewKind === "sidebar-left") {
    return (
      <div
        aria-hidden="true"
        className="flex aspect-[3/4] w-full overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xs"
      >
        <div className="flex w-[34%] flex-col gap-1.5 p-2" style={{ backgroundColor: primary }}>
          <div className="mx-auto h-5 w-5 rounded-full bg-white/85" />
          <div className="h-1 w-full rounded bg-white/50" />
          <div className="mt-1 space-y-1">
            <div className="h-1 w-4/5 rounded bg-white/75" />
            <div className="h-1 w-full rounded bg-white/40" />
            <div className="h-1 w-3/4 rounded bg-white/40" />
          </div>
          <div className="mt-auto space-y-1">
            <div className="h-1 w-4/5 rounded bg-white/70" />
            <div className="h-1 w-full rounded bg-white/40" />
          </div>
        </div>
        <div className="flex w-[66%] flex-col gap-1.5 p-2">
          <div className="h-2 w-4/5 rounded" style={{ backgroundColor: primary }} />
          <div className="h-1 w-3/5 rounded" style={{ backgroundColor: secondary }} />
          <div className="mt-1 h-px w-full bg-slate-200" />
          <div className="space-y-1">
            <div className="h-1 w-full rounded bg-slate-200" />
            <div className="h-1 w-5/6 rounded bg-slate-200" />
          </div>
          <div className="mt-1 space-y-1.5 border-l-2 pl-1.5" style={{ borderColor: secondary }}>
            <div className="h-1.5 w-3/4 rounded bg-slate-300" />
            <div className="h-1 w-full rounded bg-slate-200" />
            <div className="h-1.5 w-2/3 rounded bg-slate-300" />
            <div className="h-1 w-5/6 rounded bg-slate-200" />
          </div>
        </div>
      </div>
    );
  }

  if (template.previewKind === "banner-top") {
    return (
      <div
        aria-hidden="true"
        className="flex aspect-[3/4] w-full flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xs"
      >
        <div className="flex items-center justify-between gap-2 p-2.5" style={{ backgroundColor: primary }}>
          <div className="space-y-1 flex-1">
            <div className="h-2 w-4/5 rounded bg-white" />
            <div className="h-1 w-3/5 rounded bg-white/75" />
          </div>
          <div className="h-5 w-4 shrink-0 rounded bg-white/85" />
        </div>
        <div className="flex flex-1 flex-col gap-1.5 p-2.5">
          <div className="h-1 w-full rounded bg-slate-200" />
          <div className="h-1 w-4/5 rounded bg-slate-200" />
          <div className="mt-1 flex gap-1">
            <div className="h-2 w-8 rounded" style={{ backgroundColor: softBg }} />
            <div className="h-2 w-8 rounded" style={{ backgroundColor: softBg }} />
            <div className="h-2 w-8 rounded" style={{ backgroundColor: softBg }} />
          </div>
          <div className="mt-1 space-y-1">
            <div className="h-1.5 w-1/2 rounded" style={{ backgroundColor: primary }} />
            <div className="h-1 w-full rounded bg-slate-200" />
            <div className="h-1 w-5/6 rounded bg-slate-200" />
          </div>
        </div>
      </div>
    );
  }

  if (template.previewKind === "soft-sidebar") {
    return (
      <div
        aria-hidden="true"
        className="flex aspect-[3/4] w-full overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xs"
      >
        <div className="flex w-[64%] flex-col gap-1.5 p-2">
          <div className="h-2 w-4/5 rounded" style={{ backgroundColor: primary }} />
          <div className="h-1 w-2/3 rounded" style={{ backgroundColor: secondary }} />
          <div className="mt-1 h-1 w-full rounded bg-slate-200" />
          <div className="h-1 w-5/6 rounded bg-slate-200" />
          <div className="mt-1 space-y-1.5">
            <div className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: primary }} />
              <div className="h-1.5 w-3/4 rounded bg-slate-300" />
            </div>
            <div className="h-1 w-full rounded bg-slate-200" />
            <div className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: primary }} />
              <div className="h-1.5 w-2/3 rounded bg-slate-300" />
            </div>
            <div className="h-1 w-4/5 rounded bg-slate-200" />
          </div>
        </div>
        <div className="flex w-[36%] flex-col gap-1.5 p-2" style={{ backgroundColor: softBg }}>
          <div className="mx-auto h-5 w-5 rounded-lg bg-white shadow-2xs" />
          <div className="h-1 w-full rounded" style={{ backgroundColor: primary }} />
          <div className="h-1.5 w-full rounded bg-white" />
          <div className="h-1.5 w-4/5 rounded bg-white" />
          <div className="h-1.5 w-full rounded bg-white" />
        </div>
      </div>
    );
  }

  if (template.previewKind === "swiss-minimal") {
    return (
      <div
        aria-hidden="true"
        className="flex aspect-[3/4] w-full flex-col gap-1.5 rounded-lg border border-slate-200 bg-white p-2.5 shadow-2xs"
      >
        <div className="flex items-center justify-between border-l-4 pl-2" style={{ borderColor: primary }}>
          <div className="flex-1 space-y-1">
            <div className="h-2 w-4/5 rounded bg-slate-900" />
            <div className="h-1 w-1/2 rounded" style={{ backgroundColor: secondary }} />
          </div>
          <div className="h-4 w-4 rounded-full bg-slate-200" />
        </div>
        <div className="mt-1 h-1 w-full rounded bg-slate-200" />
        <div className="h-1 w-5/6 rounded bg-slate-200" />
        <div className="mt-1 flex gap-1">
          <div className="h-2 w-1/4 rounded-full" style={{ backgroundColor: softBg }} />
          <div className="h-2 w-1/4 rounded-full" style={{ backgroundColor: softBg }} />
          <div className="h-2 w-1/4 rounded-full" style={{ backgroundColor: softBg }} />
        </div>
        <div className="mt-1 space-y-1">
          <div className="h-1.5 w-2/3 rounded bg-slate-800" />
          <div className="h-1 w-full rounded bg-slate-200" />
          <div className="h-1 w-4/5 rounded bg-slate-200" />
        </div>
      </div>
    );
  }

  if (template.previewKind === "europass") {
    return (
      <div
        aria-hidden="true"
        className="flex aspect-[3/4] w-full flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xs"
      >
        <div className="flex items-center justify-between bg-[#003399] px-2.5 py-2">
          <div className="space-y-1">
            <div className="h-1 w-8 rounded bg-amber-300" />
            <div className="h-2 w-20 rounded bg-white" />
          </div>
          <div className="h-4 w-4 rounded bg-white/85" />
        </div>
        <div className="space-y-1.5 p-2.5">
          <div className="h-1.5 w-2/5 rounded bg-[#003399]" />
          <div className="h-1 w-full rounded bg-slate-200" />
          <div className="h-1 w-4/5 rounded bg-slate-200" />
          <div className="mt-1 grid grid-cols-3 gap-1 border border-slate-200 p-1">
            <div className="h-1 rounded bg-slate-300" />
            <div className="h-1 rounded bg-[#003399]/30" />
            <div className="h-1 rounded bg-[#003399]/30" />
          </div>
        </div>
      </div>
    );
  }

  if (template.previewKind === "lebenslauf") {
    return (
      <div
        aria-hidden="true"
        className="flex aspect-[3/4] w-full flex-col gap-1.5 rounded-lg border border-slate-200 bg-white p-2.5 shadow-2xs"
      >
        <div className="flex items-start justify-between border-b-2 pb-1.5" style={{ borderColor: primary }}>
          <div className="space-y-1">
            <div className="h-1 w-10 rounded" style={{ backgroundColor: secondary }} />
            <div className="h-2 w-20 rounded bg-slate-900" />
          </div>
          <div className="h-5 w-4 rounded bg-slate-200" />
        </div>
        <div className="mt-1 space-y-1.5">
          <div className="grid grid-cols-4 gap-1">
            <div className="h-1 rounded bg-slate-400" />
            <div className="col-span-3 space-y-1">
              <div className="h-1.5 w-4/5 rounded bg-slate-700" />
              <div className="h-1 w-full rounded bg-slate-200" />
            </div>
          </div>
          <div className="grid grid-cols-4 gap-1">
            <div className="h-1 rounded bg-slate-400" />
            <div className="col-span-3 space-y-1">
              <div className="h-1.5 w-3/4 rounded bg-slate-700" />
              <div className="h-1 w-5/6 rounded bg-slate-200" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (template.previewKind === "intl-visa") {
    return (
      <div
        aria-hidden="true"
        className="flex aspect-[3/4] w-full flex-col gap-1.5 rounded-lg border border-slate-200 bg-white p-2.5 shadow-2xs"
      >
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex-1 space-y-1">
            <div className="h-2 w-4/5 rounded" style={{ backgroundColor: primary }} />
            <div className="h-1 w-3/5 rounded" style={{ backgroundColor: secondary }} />
          </div>
          <div className="h-5 w-4 rounded bg-slate-200" />
        </div>
        <div className="grid grid-cols-2 gap-1 rounded p-1" style={{ backgroundColor: softBg }}>
          <div className="h-1 w-4/5 rounded bg-slate-400" />
          <div className="h-1 w-4/5 rounded bg-slate-400" />
        </div>
        <div className="space-y-1">
          <div className="h-1 w-full rounded bg-slate-200" />
          <div className="h-1.5 w-3/4 rounded bg-slate-700" />
          <div className="h-1 w-5/6 rounded bg-slate-200" />
        </div>
      </div>
    );
  }

  // single-ats, us-executive, uk-clean : 1 colonne stricte sans photo
  return (
    <div
      aria-hidden="true"
      className="flex aspect-[3/4] w-full flex-col gap-1.5 rounded-lg border border-slate-200 bg-white p-2.5 shadow-2xs"
    >
      <div
        className={`space-y-1 border-b-2 pb-1.5 ${
          template.previewKind === "us-executive" ? "text-center" : ""
        }`}
        style={{ borderColor: primary }}
      >
        <div
          className={`h-2 w-3/4 rounded bg-slate-900 ${
            template.previewKind === "us-executive" ? "mx-auto" : ""
          }`}
        />
        <div
          className={`h-1 w-1/2 rounded ${
            template.previewKind === "us-executive" ? "mx-auto" : ""
          }`}
          style={{ backgroundColor: secondary }}
        />
      </div>
      <div className="h-1 w-full rounded bg-slate-200" />
      <div className="h-1 w-5/6 rounded bg-slate-200" />
      <div className="mt-0.5 h-px w-full bg-slate-200" />
      <div className="space-y-1">
        <div className="h-1.5 w-2/3 rounded bg-slate-700" />
        <div className="h-1 w-full rounded bg-slate-200" />
        <div className="h-1 w-4/5 rounded bg-slate-200" />
      </div>
      <div className="mt-0.5 h-px w-full bg-slate-200" />
      <div className="space-y-1">
        <div className="h-1.5 w-1/2 rounded bg-slate-700" />
        <div className="h-1 w-5/6 rounded bg-slate-200" />
      </div>
    </div>
  );
}
