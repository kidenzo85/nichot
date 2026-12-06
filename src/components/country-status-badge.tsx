import type { OpenStatus } from "@/types/domain";

export function CountryStatusBadge({ status }: { status: OpenStatus }) {
  if (status === "ouvert") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
        <span className="h-2 w-2 rounded-full bg-emerald-600" aria-hidden="true" />
        Ouvert activement
      </span>
    );
  }
  if (status === "selectif") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
        <span className="h-2 w-2 rounded-full bg-amber-600" aria-hidden="true" />
        Sélectif sur dossier
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-900">
      <span className="h-2 w-2 rounded-full bg-blue-600" aria-hidden="true" />
      Sur quota / HQS
    </span>
  );
}
