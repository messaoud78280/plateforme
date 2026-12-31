/**
 * Types + resolve visite/devis — partagés par le moteur d’état et le snapshot.
 * Pas de dépendance vers project-preparation-state (évite les cycles).
 */
import { isGlobalStudySources } from "@/lib/chantier/resolve-workspace-entities";
import {
  type PlanLike,
  type ScopeLike,
  type StudyLike,
} from "@/lib/chantier/resolve-workspace-entities";
import { normalizePrepSources } from "@/lib/preparation/plan-source-pure";
import { scoreOrphanVisitMatch } from "@/lib/chantier/orphan-visit-matching";

export type PreparationEntryMode = "visite" | "plan" | "mixte" | "devis" | "vide";

export type PreparationVisit = {
  id: string;
  status: string;
  projectId: string | null;
  commercialQuoteId: string | null;
  siteAddress: string | null;
  subject: string | null;
  clientNeed: string | null;
};

export type PreparationQuote = {
  id: string;
  status: string;
  isDemonstration: boolean;
  projectId: string | null;
  sourcePrepStudyId: string | null;
  subject: string | null;
  updatedAt?: Date | string | null;
  versionNumber?: number | null;
};

export type PreparationStudy = StudyLike & {
  projectId?: string;
  dossierStatus: string | null;
  lineCount: number;
  version?: number | null;
};

export type PreparationPlan = PlanLike & {
  projectId?: string;
  studyVersionAtGeneration?: number | null;
  startDateLabel?: string | null;
  quoteId?: string | null;
  /** Version devis figée dans le snapshot de génération, si connue. */
  quoteVersionAtGeneration?: number | null;
};

export type PreparationQuoteSync = {
  quoteId: string;
  hasMetreProvenance: boolean;
  currentStudyVersion: number | null;
  transferStudyVersion: number | null;
  hasSignificantQuantityDiffs?: boolean | null;
};

const VISIT_RANK = [
  "TRANSMITTED",
  "READY_TO_QUOTE",
  "IN_PROGRESS",
  "INCOMPLETE",
  "SCHEDULED",
  "TO_PLAN",
] as const;

const WORK_STOP = new Set([
  "construction",
  "renovation",
  "maison",
  "individuelle",
  "complete",
  "complet",
  "completes",
  "projet",
  "chantier",
  "travaux",
  "installation",
  "individuelle",
]);

function fold(value: string | null | undefined): string {
  return (value ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function postals(value: string): string[] {
  return [...value.matchAll(/\b\d{5}\b/g)].map((m) => m[0]);
}

function streetNumber(value: string): string | null {
  const m = fold(value).match(/\b(\d{1,4})\b/);
  return m?.[1] ?? null;
}

export function studyHasPlanSource(sourcesJson: unknown): boolean {
  if (isGlobalStudySources(sourcesJson)) return false;
  return normalizePrepSources(sourcesJson).some(
    (s) => Boolean(s.chantierFileId || s.filename || s.planNumber),
  );
}

function visitRank(status: string): number {
  const i = VISIT_RANK.indexOf(status as (typeof VISIT_RANK)[number]);
  return i === -1 ? 99 : i;
}

function bestVisit(list: PreparationVisit[]): PreparationVisit | null {
  const alive = list.filter((v) => v.status !== "CANCELLED");
  if (alive.length === 0) return null;
  return (
    [...alive].sort((a, b) => visitRank(a.status) - visitRank(b.status))[0] ??
    null
  );
}

function workTokens(text: string): string[] {
  return [
    ...new Set(
      fold(text)
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length >= 6 && !WORK_STOP.has(w)),
    ),
  ];
}

/**
 * Similarité adresse / code postal — **suggestion UI uniquement**.
 * Ne jamais utiliser pour écrire `projectId` ni pour un rattachement définitif.
 */
export function visitSharesSite(
  project: { siteAddress?: string | null; siteCity?: string | null },
  visit: { siteAddress?: string | null },
): boolean {
  const projectText = `${project.siteAddress ?? ""} ${project.siteCity ?? ""}`;
  const visitText = visit.siteAddress ?? "";
  const projectPostals = postals(projectText);
  const visitPostals = postals(visitText);
  if (!projectPostals.length || !visitPostals.length) return false;
  if (!projectPostals.some((c) => visitPostals.includes(c))) return false;
  const projectNo = streetNumber(project.siteAddress ?? "");
  const visitNo = streetNumber(visitText);
  return Boolean(projectNo && visitNo && projectNo === visitNo);
}

/**
 * Visite de référence — **identifiants explicites uniquement** (P0.1).
 *
 * Priorité :
 * 1. `visit.projectId === projectId`
 * 2. visite orpheline (`projectId` null) liée via `commercialQuoteId` à un devis du chantier
 *
 * Pas de fallback adresse / titre / « dernière visite ».
 * Une visite orpheline sans lien devis reste orpheline jusqu’à rattachement manuel.
 */
export function resolveProjectVisit(input: {
  projectId: string;
  /** Conservés pour compat signature / suggestions — ignorés pour le rattachement. */
  siteAddress?: string | null;
  siteCity?: string | null;
  title?: string | null;
  quotes: PreparationQuote[];
  visits: PreparationVisit[];
}): PreparationVisit | null {
  void input.siteAddress;
  void input.siteCity;
  void input.title;

  const quoteById = new Map(input.quotes.map((q) => [q.id, q]));
  const linked = input.visits.filter((v) => {
    if (v.projectId === input.projectId) return true;
    if (v.projectId != null) return false;
    // Lien devis : non ambigu — le devis doit appartenir à ce chantier.
    if (!v.commercialQuoteId) return false;
    const quote = quoteById.get(v.commercialQuoteId);
    if (!quote) return false;
    if (quote.projectId != null && quote.projectId !== input.projectId) {
      return false;
    }
    return true;
  });
  return bestVisit(linked);
}

export type OrphanVisitSuggestion = PreparationVisit & {
  matchScore: number;
  matchConfidence: string;
  matchReasons: string[];
  matchContradictions: string[];
};

/**
 * Propositions de visites orphelines pour aide à la sélection humaine.
 * Ne constitue **pas** un rattachement. Aucune écriture.
 * Phase 7 : scoring renforcé — typologie / CP contradictoires exclus.
 */
export function suggestOrphanVisitsForProject(input: {
  projectId: string;
  organizationId?: string | null;
  siteAddress?: string | null;
  siteCity?: string | null;
  title?: string | null;
  projectClientLabel?: string | null;
  quotes: PreparationQuote[];
  visits: Array<
    PreparationVisit & {
      organizationId?: string | null;
      clientName?: string | null;
    }
  >;
  limit?: number;
}): OrphanVisitSuggestion[] {
  const limit = input.limit ?? 8;
  const quoteIds = new Set(input.quotes.map((q) => q.id));
  const orphans = input.visits.filter(
    (v) =>
      !v.projectId &&
      v.status !== "CANCELLED" &&
      !(v.commercialQuoteId != null && quoteIds.has(v.commercialQuoteId)),
  );

  const scored = orphans
    .map((v) => {
      const match = scoreOrphanVisitMatch({
        project: {
          id: input.projectId,
          title: input.title,
          siteAddress: input.siteAddress,
          siteCity: input.siteCity,
          organizationId: input.organizationId,
        },
        visit: {
          id: v.id,
          organizationId: v.organizationId,
          siteAddress: v.siteAddress,
          subject: v.subject,
          clientNeed: v.clientNeed,
          clientName: v.clientName ?? null,
          commercialQuoteId: v.commercialQuoteId,
        },
        projectQuoteIds: quoteIds,
        projectClientLabel: input.projectClientLabel,
      });
      return { v, match };
    })
    .filter((x) => x.match.suggestable)
    .sort(
      (a, b) =>
        b.match.score - a.match.score ||
        visitRank(a.v.status) - visitRank(b.v.status),
    );

  return scored.slice(0, limit).map(({ v, match }) => ({
    ...v,
    matchScore: match.score,
    matchConfidence: match.confidence,
    matchReasons: match.reasons.map((r) => r.label),
    matchContradictions: match.contradictions.map((c) => c.label),
  }));
}

/**
 * Devis de référence — références de scope d’abord.
 * Si aucune référence de lot : un seul devis non annulé du chantier, sinon null
 * (pas de choix arbitraire du « premier » devis).
 */
export function resolveProjectQuote<T extends PreparationQuote>(input: {
  quotes: T[];
  scopes: ScopeLike[];
}): T | null {
  const byId = new Map(input.quotes.map((q) => [q.id, q]));
  for (const scope of input.scopes) {
    const hit = scope.referenceQuoteId
      ? byId.get(scope.referenceQuoteId)
      : undefined;
    if (hit && hit.status !== "CANCELLED") return hit;
  }
  const active = input.quotes.filter((q) => q.status !== "CANCELLED");
  if (active.length === 1) return active[0]!;
  if (active.length === 0) return input.quotes[0] ?? null;
  return null;
}
