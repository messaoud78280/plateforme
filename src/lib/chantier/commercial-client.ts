/**
 * Source unique — identité commerciale du chantier (Phase 7 / Option B).
 *
 * Ordre de vérité :
 * 1. Project.clientExternalOrgId (explicite)
 * 2. Jamais User INTERNAL / org hôte / titre / créateur / responsable
 *
 * Les devis / visites peuvent fournir des *suggestions* distinctes, jamais un
 * rattachement silencieux.
 */

export const CLIENT_A_RENSEIGNER = "Client à renseigner";

export type CommercialOrgRef = {
  id: string;
  name: string | null;
  tradeName?: string | null;
  type?: string | null;
};

export type PortalUserRef = {
  id?: string;
  name?: string | null;
  company?: string | null;
  personType?: string | null;
  role?: string | null;
  accessStatus?: string | null;
};

export type CommercialClientSuggestion = {
  label: string;
  externalOrgId: string | null;
  provenance: "QUOTE" | "VISIT" | "FOLLOW_UP_TEXT";
  provenanceId: string | null;
  detail: string;
};

export type ResolvedCommercialClient = {
  /** Libellé d’affichage — null ⇒ afficher CLIENT_A_RENSEIGNER */
  label: string | null;
  externalOrgId: string | null;
  status: "LINKED" | "MISSING";
  displayLabel: string;
  /** Suggestions non liées (jamais auto-appliquées). */
  suggestions: CommercialClientSuggestion[];
};

export function isInternalPortalUser(u: PortalUserRef | null | undefined): boolean {
  if (!u) return false;
  if (u.accessStatus === "DISABLED" || u.accessStatus === "SUSPENDED") return false;
  if (u.personType === "CLIENT_EXT" || u.personType === "SUPPLIER") return false;
  if (u.personType === "SUBCONTRACTOR" || u.personType === "PARTNER") return false;
  if (u.personType === "INTERNAL") return true;
  if (u.role === "MANAGER" || u.role === "AGENCE" || u.role === "AGENT") return true;
  return u.personType == null || u.personType === "INTERNAL";
}

function norm(s: string | null | undefined): string | null {
  const t = s?.trim();
  return t || null;
}

function orgDisplayName(org: CommercialOrgRef | null | undefined): string | null {
  if (!org) return null;
  return norm(org.tradeName) || norm(org.name);
}

function isHostLabel(label: string | null, hostOrganizationName: string | null | undefined): boolean {
  if (!label || !hostOrganizationName?.trim()) return false;
  return label.trim().toLowerCase() === hostOrganizationName.trim().toLowerCase();
}

/**
 * Résout le client commercial du chantier.
 * Ne lit jamais le titre. N’utilise jamais un user interne comme client.
 */
export function resolveCommercialClient(input: {
  clientExternalOrg?: CommercialOrgRef | null;
  /** Compat : org déjà chargée via FK */
  linkedExternalOrgId?: string | null;
  portalUser?: PortalUserRef | null;
  hostOrganizationName?: string | null;
  quoteSuggestions?: Array<{
    id: string;
    clientExternalOrgId?: string | null;
    clientOrgName?: string | null;
    clientNameSnapshot?: string | null;
    status?: string | null;
  }>;
  visitSuggestions?: Array<{
    id: string;
    clientExternalOrgId?: string | null;
    clientName?: string | null;
  }>;
}): ResolvedCommercialClient {
  const linked =
    input.clientExternalOrg ??
    (input.linkedExternalOrgId
      ? ({ id: input.linkedExternalOrgId, name: null } satisfies CommercialOrgRef)
      : null);

  const linkedLabel = orgDisplayName(linked);
  if (linked?.id && linkedLabel && !isHostLabel(linkedLabel, input.hostOrganizationName)) {
    return {
      label: linkedLabel,
      externalOrgId: linked.id,
      status: "LINKED",
      displayLabel: linkedLabel,
      suggestions: [],
    };
  }

  // CLIENT_EXT portail uniquement (rare) — pas INTERNAL
  const portal = input.portalUser;
  if (portal && !isInternalPortalUser(portal) && portal.personType === "CLIENT_EXT") {
    const portalLabel = norm(portal.company) || norm(portal.name);
    if (portalLabel && !isHostLabel(portalLabel, input.hostOrganizationName)) {
      return {
        label: portalLabel,
        externalOrgId: null,
        status: "LINKED",
        displayLabel: portalLabel,
        suggestions: [],
      };
    }
  }

  const suggestions: CommercialClientSuggestion[] = [];
  const seen = new Set<string>();

  for (const q of input.quoteSuggestions ?? []) {
    const label =
      norm(q.clientOrgName) ||
      norm(q.clientNameSnapshot);
    if (!label || isHostLabel(label, input.hostOrganizationName)) continue;
    const key = `${q.clientExternalOrgId ?? ""}:${label.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    suggestions.push({
      label,
      externalOrgId: q.clientExternalOrgId ?? null,
      provenance: "QUOTE",
      provenanceId: q.id,
      detail: `Devis${q.status ? ` (${q.status})` : ""}`,
    });
  }

  for (const v of input.visitSuggestions ?? []) {
    const label = norm(v.clientName);
    if (!label || isHostLabel(label, input.hostOrganizationName)) continue;
    const key = `visit:${v.clientExternalOrgId ?? ""}:${label.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    suggestions.push({
      label,
      externalOrgId: v.clientExternalOrgId ?? null,
      provenance: "VISIT",
      provenanceId: v.id,
      detail: "Visite technique",
    });
  }

  return {
    label: null,
    externalOrgId: linked?.id && !linkedLabel ? linked.id : null,
    status: "MISSING",
    displayLabel: CLIENT_A_RENSEIGNER,
    suggestions,
  };
}

/** Affichage UI unique (liste, fiche, identité). */
export function commercialClientDisplayLabel(
  resolved: Pick<ResolvedCommercialClient, "label" | "displayLabel">,
): string {
  return resolved.label?.trim() || CLIENT_A_RENSEIGNER;
}
