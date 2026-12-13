/**
 * Gardes d’intégrité chantier — P0.1 / P0.4.
 * Aucune écriture. Aucun rapprochement par titre / adresse / nom.
 */

export type BindingErrorCode =
  | "PROJECT_MISMATCH"
  | "ORGANIZATION_MISMATCH"
  | "AMBIGUOUS_BINDING"
  | "MISSING_BINDING"
  | "CROSS_TENANT";

export type BindingResult =
  | { ok: true }
  | { ok: false; code: BindingErrorCode; message: string };

/** Comparaison stricte d’identifiants (trim). Null ≠ null interdit si les deux requis. */
export function sameId(
  a: string | null | undefined,
  b: string | null | undefined,
): boolean {
  const x = a?.trim() || null;
  const y = b?.trim() || null;
  if (!x || !y) return false;
  return x === y;
}

/**
 * Vérifie qu’un patch / écriture vise le chantier ouvert.
 * Autorise VISIT autonome : les deux projectId absents.
 */
export function assertSameProject(input: {
  openProjectId: string | null | undefined;
  candidateProjectId: string | null | undefined;
  allowBothMissing?: boolean;
}): BindingResult {
  const open = input.openProjectId?.trim() || null;
  const cand = input.candidateProjectId?.trim() || null;
  if (!open && !cand) {
    if (input.allowBothMissing) return { ok: true };
    return {
      ok: false,
      code: "MISSING_BINDING",
      message:
        "Aucun chantier n’est associé. Reliez explicitement la visite au dossier avant de continuer.",
    };
  }
  if (!open || !cand) {
    return {
      ok: false,
      code: "PROJECT_MISMATCH",
      message:
        "Le chantier du document ne correspond pas au dossier ouvert. Vérifiez le rattachement avant d’enregistrer.",
    };
  }
  if (open !== cand) {
    return {
      ok: false,
      code: "PROJECT_MISMATCH",
      message:
        "Cette proposition concerne un autre chantier. Aucune modification n’a été enregistrée.",
    };
  }
  return { ok: true };
}

export function assertSameOrganization(input: {
  sessionOrgId: string | null | undefined;
  candidateOrgId: string | null | undefined;
}): BindingResult {
  const a = input.sessionOrgId?.trim() || null;
  const b = input.candidateOrgId?.trim() || null;
  if (!a || !b) {
    return {
      ok: false,
      code: "ORGANIZATION_MISMATCH",
      message:
        "Organisation manquante ou incohérente. Rechargez la page puis réessayez.",
    };
  }
  if (a !== b) {
    return {
      ok: false,
      code: "CROSS_TENANT",
      message:
        "Cette opération concerne une autre organisation. Aucune modification n’a été enregistrée.",
    };
  }
  return { ok: true };
}

/**
 * Plusieurs candidats liés par ID sans critère de priorité → ambigu.
 */
export function assertUniqueBinding<T>(
  candidates: T[],
  label: string,
): BindingResult & { value?: T } {
  if (candidates.length === 0) {
    return {
      ok: false,
      code: "MISSING_BINDING",
      message: `${label} : aucun élément explicitement lié. Choisissez-le manuellement.`,
    };
  }
  if (candidates.length > 1) {
    return {
      ok: false,
      code: "AMBIGUOUS_BINDING",
      message: `${label} : plusieurs éléments liés. Précisez la référence (lot ou identifiant) avant de continuer.`,
    };
  }
  return { ok: true, value: candidates[0]! };
}

/**
 * Avant écriture : une visite orpheline ne peut être rattachée via devis
 * que si le devis appartient clairement au chantier cible.
 */
export function assertOrphanVisitQuoteForProject(input: {
  visitProjectId: string | null | undefined;
  visitCommercialQuoteId: string | null | undefined;
  targetProjectId: string;
  quoteProjectId: string | null | undefined;
  quoteOrganizationId?: string | null;
  sessionOrganizationId?: string | null;
}): BindingResult {
  if (input.visitProjectId && input.visitProjectId !== input.targetProjectId) {
    return {
      ok: false,
      code: "PROJECT_MISMATCH",
      message:
        "Cette visite est déjà rattachée à un autre chantier. Déliez-la d’abord si le rattachement est volontaire.",
    };
  }
  if (!input.visitCommercialQuoteId) {
    return { ok: true };
  }
  if (
    input.quoteProjectId != null &&
    input.quoteProjectId !== input.targetProjectId
  ) {
    return {
      ok: false,
      code: "AMBIGUOUS_BINDING",
      message:
        "Le devis lié à la visite appartient à un autre chantier. Vérifiez le rattachement avant d’enregistrer.",
    };
  }
  if (
    input.quoteOrganizationId &&
    input.sessionOrganizationId &&
    input.quoteOrganizationId !== input.sessionOrganizationId
  ) {
    return {
      ok: false,
      code: "CROSS_TENANT",
      message:
        "Le devis lié à la visite n’appartient pas à votre organisation.",
    };
  }
  return { ok: true };
}
