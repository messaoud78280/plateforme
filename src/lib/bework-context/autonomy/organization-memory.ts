/**
 * Niveau 2 — Mémoire entreprise (préparation Phase 8.1).
 * Aucune nouvelle table. Données autorisées existantes uniquement.
 * La bibliothèque d’ouvrages org-scopée sera branchée avant le chiffrage multi-modules.
 */
import { prisma } from "@/lib/prisma";
import type { DetailLevelPolicy } from "./detail-levels";

export type OrganizationMemorySlice = {
  included: "stub" | "summary" | "none";
  organization: {
    id: string;
    name: string;
    kind: string | null;
  } | null;
  trades_hint: string[];
  library_refs: Array<{
    id: string;
    designation: string;
    unit: string | null;
    lot: string | null;
  }>;
  preferred_units_note: string;
  pricing_params_note: string;
  integration_point: string;
  confidentiality_note: string;
};

const EMPTY_SLICE: OrganizationMemorySlice = {
  included: "none",
  organization: null,
  trades_hint: [],
  library_refs: [],
  preferred_units_note:
    "Unités à reprendre depuis le métré / bibliothèque — pas de conversion silencieuse.",
  pricing_params_note:
    "Paramètres de marge / FG entreprise : non exposés en Phase 8.1 (intégration ultérieure).",
  integration_point:
    "Point d’extension Niveau 2 : brancher bibliothèque ouvrages, rendements, équipes et coûts horaires autorisés avant Phase 8.4 (chiffrage multi-modules). Aucune nouvelle table en 8.1.",
  confidentiality_note:
    "Aucun prix d’achat, secret, IBAN ou donnée hors organisation n’est inclus.",
};

/**
 * Charge un résumé organisation (stub / summary).
 * library_refs reste vide en 8.1 (catalogue non multi-tenant direct) — prêt à brancher.
 */
export async function loadOrganizationMemorySlice(input: {
  orgId: string;
  policy: DetailLevelPolicy;
}): Promise<OrganizationMemorySlice> {
  void input.policy;
  const org = await prisma.organization.findFirst({
    where: { id: input.orgId },
    select: { id: true, name: true, kind: true },
  });
  if (!org) return { ...EMPTY_SLICE };

  return {
    ...EMPTY_SLICE,
    included: "summary",
    organization: {
      id: org.id,
      name: org.name,
      kind: org.kind ?? null,
    },
    library_refs: [],
  };
}

/** Slice synchrone pour fixtures / tests sans DB. */
export function stubOrganizationMemory(input: {
  id: string;
  name: string;
  kind?: string | null;
  trades?: string[];
  library_refs?: OrganizationMemorySlice["library_refs"];
}): OrganizationMemorySlice {
  return {
    ...EMPTY_SLICE,
    included: "summary",
    organization: {
      id: input.id,
      name: input.name,
      kind: input.kind ?? null,
    },
    trades_hint: input.trades ?? [],
    library_refs: input.library_refs ?? [],
  };
}
