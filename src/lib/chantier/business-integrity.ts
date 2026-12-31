/**
 * Phase 9.1 — contrôle d’intégrité métier centralisé.
 * Lecture seule. Aucune déduction d’identité client depuis un nom ou une adresse.
 * Une donnée absente n’est jamais considérée comme cohérente.
 */

import {
  assertSameOrganization,
  assertSameProject,
} from "@/lib/chantier/project-binding";
import { detectBuildingTypology } from "@/lib/chantier/orphan-visit-matching";
import {
  diagnoseProjectIdentityCoherence,
  type CoherenceDiagnosticInput,
} from "@/lib/chantier/project-identity-coherence";

export type IntegrityStatus =
  | "COHERENT"
  | "INCOMPLET"
  | "A_VERIFIER"
  | "INCOMPATIBLE"
  | "OBSOLETE";

export type IntegrityFinding = {
  id: string;
  status: IntegrityStatus;
  code: string;
  title: string;
  explanation: string;
  field: string;
  sources: Array<{ label: string; value: string | null; sourceId?: string | null }>;
  blocksAction: string | null;
};

export type IntegrityReport = {
  overall: IntegrityStatus;
  findings: IntegrityFinding[];
  /** true seulement si overall === COHERENT */
  coherent: boolean;
};

const STATUS_RANK: Record<IntegrityStatus, number> = {
  COHERENT: 0,
  INCOMPLET: 1,
  A_VERIFIER: 2,
  OBSOLETE: 3,
  INCOMPATIBLE: 4,
};

export function worseIntegrityStatus(
  a: IntegrityStatus,
  b: IntegrityStatus,
): IntegrityStatus {
  return STATUS_RANK[a] >= STATUS_RANK[b] ? a : b;
}

export function overallIntegrityStatus(
  findings: IntegrityFinding[],
): IntegrityStatus {
  if (findings.length === 0) return "COHERENT";
  return findings.reduce<IntegrityStatus>(
    (acc, f) => worseIntegrityStatus(acc, f.status),
    "COHERENT",
  );
}

function finding(
  partial: Omit<IntegrityFinding, "blocksAction"> & { blocksAction?: string | null },
): IntegrityFinding {
  return { ...partial, blocksAction: partial.blocksAction ?? null };
}

export function foldIntegrityText(value: string | null | undefined): string {
  return (value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function postals(value: string): string[] {
  return [...value.matchAll(/\b\d{5}\b/g)].map((m) => m[0]);
}

function streetNumber(value: string): string | null {
  const m = foldIntegrityText(value).match(/\b(\d{1,4})\b/);
  return m?.[1] ?? null;
}

function streetTokens(value: string): string[] {
  return [
    ...new Set(
      foldIntegrityText(value)
        .replace(/\b\d{5}\b/g, " ")
        .split(/[^a-z0-9]+/)
        .filter(
          (w) =>
            w.length >= 4 &&
            ![
              "rue",
              "avenue",
              "boulevard",
              "allee",
              "chemin",
              "impasse",
              "place",
              "route",
            ].includes(w),
        ),
    ),
  ];
}

export type AddressCompare = "MATCH" | "DIVERGE" | "UNKNOWN";

/**
 * Comparaison d’adresses d’intervention.
 * MATCH n’établit jamais une identité client.
 */
export function compareSiteAddresses(
  a: string | null | undefined,
  b: string | null | undefined,
): AddressCompare {
  const left = a?.trim() || "";
  const right = b?.trim() || "";
  if (!left || !right) return "UNKNOWN";

  const pa = postals(left);
  const pb = postals(right);
  if (pa.length && pb.length && pa[0] !== pb[0]) return "DIVERGE";

  const na = streetNumber(left);
  const nb = streetNumber(right);
  if (na && nb && na !== nb) return "DIVERGE";

  const fa = foldIntegrityText(left);
  const fb = foldIntegrityText(right);
  if (fa === fb) return "MATCH";
  if (fa.includes(fb) || fb.includes(fa)) return "MATCH";

  const ta = streetTokens(left);
  const tb = streetTokens(right);
  if (ta.length && tb.length) {
    const overlap = ta.filter((t) => tb.includes(t));
    if (overlap.length === 0) return "DIVERGE";
    if (overlap.length >= Math.min(ta.length, tb.length) && (!na || !nb || na === nb)) {
      return "MATCH";
    }
  }
  return "UNKNOWN";
}

export type ClientIdentityCompare =
  | "SAME_ID"
  | "DIFFERENT_ID"
  | "NAMES_ONLY"
  | "UNKNOWN";

/**
 * Identité client : uniquement par identifiant commercial explicite.
 * Les noms seuls restent NAMES_ONLY — jamais SAME_ID.
 */
export function compareCommercialClientIdentity(input: {
  leftClientExternalOrgId?: string | null;
  rightClientExternalOrgId?: string | null;
  leftName?: string | null;
  rightName?: string | null;
}): ClientIdentityCompare {
  const a = input.leftClientExternalOrgId?.trim() || null;
  const b = input.rightClientExternalOrgId?.trim() || null;
  if (a && b) return a === b ? "SAME_ID" : "DIFFERENT_ID";
  const na = foldIntegrityText(input.leftName);
  const nb = foldIntegrityText(input.rightName);
  if (na && nb) return "NAMES_ONLY";
  return "UNKNOWN";
}

export type IntegrityAction =
  | "CONSULT"
  | "IMPORT_ATTACH"
  | "QUOTE_SEND"
  | "PREPARE_PLANNING"
  | "PREPARE_SUPPLY";

export type ProjectIntegritySnapshot = {
  organizationId: string | null;
  sessionOrganizationId?: string | null;
  projectId: string | null;
  clientExternalOrgId: string | null;
  commercialClientName: string | null;
  siteAddress: string | null;
  siteCity: string | null;
  projectTitle: string | null;
  visit?: {
    id: string;
    projectId: string | null;
    clientName: string | null;
    siteAddress: string | null;
    subject?: string | null;
  } | null;
  quote?: {
    id: string;
    projectId: string | null;
    status: string;
    clientExternalOrgId?: string | null;
    clientNameSnapshot: string | null;
    siteAddressSnapshot: string | null;
  } | null;
  followUp?: {
    id: string;
    title?: string | null;
    prepSchedulePlanId: string | null;
    planIsCurrent: boolean | null;
  } | null;
  studyVersion?: number | null;
  planStudyVersionAtGeneration?: number | null;
  linkedVisitCount?: number;
  orphanSuggestionsCount?: number;
  ambiguousQuotes?: boolean;
};

function siteLabel(snapshot: ProjectIntegritySnapshot): string | null {
  return (
    snapshot.siteAddress?.trim() ||
    snapshot.siteCity?.trim() ||
    null
  );
}

function mapCoherenceSeverity(
  severity: "INFORMATION" | "A_COMPLETER" | "A_VERIFIER" | "BLOQUANT",
  code: string,
): IntegrityStatus {
  if (code === "FOLLOW_UP_STALE_PLAN" || code === "PLAN_STALE_STUDY_VERSION") {
    return "OBSOLETE";
  }
  if (severity === "BLOQUANT") return "INCOMPATIBLE";
  if (severity === "A_VERIFIER") return "A_VERIFIER";
  if (severity === "A_COMPLETER") return "INCOMPLET";
  if (severity === "INFORMATION") return "INCOMPLET";
  return "A_VERIFIER";
}

/**
 * Évalue un dossier déjà chargé. Réutilise le diagnostic Phase 5/7.
 * overall COHERENT seulement si les identifiants et le client commercial sont présents
 * et qu’aucun écart n’est détecté.
 */
export function evaluateProjectBusinessIntegrity(
  snapshot: ProjectIntegritySnapshot,
  action: IntegrityAction = "CONSULT",
): IntegrityReport {
  const findings: IntegrityFinding[] = [];

  if (snapshot.sessionOrganizationId) {
    const org = assertSameOrganization({
      sessionOrgId: snapshot.sessionOrganizationId,
      candidateOrgId: snapshot.organizationId,
    });
    if (!org.ok) {
      findings.push(
        finding({
          id: "org-mismatch",
          status: "INCOMPATIBLE",
          code: "ORGANIZATION_MISMATCH",
          title: "Organisation incohérente",
          explanation: org.message,
          field: "organizationId",
          sources: [
            { label: "Session", value: snapshot.sessionOrganizationId },
            { label: "Chantier", value: snapshot.organizationId },
          ],
          blocksAction: "any_write",
        }),
      );
    }
  }

  if (!snapshot.projectId?.trim()) {
    findings.push(
      finding({
        id: "project-missing",
        status: "INCOMPLET",
        code: "PROJECT_ID_MISSING",
        title: "Chantier non identifié",
        explanation:
          "Aucun projectId explicite n’est disponible. Un nom ou une adresse ne suffit pas à identifier le dossier.",
        field: "projectId",
        sources: [{ label: "Chantier", value: null }],
        blocksAction: action === "CONSULT" ? null : "bind_document",
      }),
    );
  }

  if (!snapshot.clientExternalOrgId?.trim()) {
    findings.push(
      finding({
        id: "client-missing",
        status: "INCOMPLET",
        code: "CLIENT_EXTERNAL_ORG_MISSING",
        title: "Client commercial à renseigner",
        explanation:
          "Project.clientExternalOrgId est absent. Un nom, une adresse ou le compte portail ne remplacent pas le client commercial.",
        field: "clientExternalOrgId",
        sources: [
          { label: "Client commercial", value: snapshot.commercialClientName },
        ],
        blocksAction: action === "QUOTE_SEND" ? "quote_send" : null,
      }),
    );
  }

  if (!siteLabel(snapshot)) {
    findings.push(
      finding({
        id: "address-missing",
        status: "INCOMPLET",
        code: "SITE_ADDRESS_MISSING",
        title: "Adresse d’intervention absente",
        explanation: "Le lieu des travaux n’est pas renseigné sur le chantier.",
        field: "siteAddress",
        sources: [{ label: "Chantier", value: null }],
      }),
    );
  }

  if (snapshot.visit?.projectId && snapshot.projectId) {
    const bind = assertSameProject({
      openProjectId: snapshot.projectId,
      candidateProjectId: snapshot.visit.projectId,
    });
    if (!bind.ok) {
      findings.push(
        finding({
          id: "visit-foreign",
          status: "INCOMPATIBLE",
          code: "VISIT_FOREIGN_PROJECT",
          title: "Visite rattachée à un autre chantier",
          explanation: bind.message,
          field: "visit",
          sources: [
            { label: "Chantier", value: snapshot.projectId },
            {
              label: "Visite",
              value: snapshot.visit.projectId,
              sourceId: snapshot.visit.id,
            },
          ],
          blocksAction: "takeoff_from_visit",
        }),
      );
    }
  }

  if (snapshot.visit && !snapshot.visit.projectId) {
    findings.push(
      finding({
        id: "visit-orphan",
        status: "A_VERIFIER",
        code: "VISIT_ORPHAN",
        title: "Visite orpheline",
        explanation:
          "La visite n’a pas de projectId. Un rapprochement par nom ou adresse ne constitue pas un rattachement.",
        field: "visit",
        sources: [{ label: "Visite", value: snapshot.visit.id, sourceId: snapshot.visit.id }],
        blocksAction: "takeoff_from_visit",
      }),
    );
  }

  if (snapshot.quote?.projectId && snapshot.projectId) {
    const bind = assertSameProject({
      openProjectId: snapshot.projectId,
      candidateProjectId: snapshot.quote.projectId,
    });
    if (!bind.ok) {
      findings.push(
        finding({
          id: "quote-foreign",
          status: "INCOMPATIBLE",
          code: "QUOTE_FOREIGN_PROJECT",
          title: "Devis rattaché à un autre chantier",
          explanation: bind.message,
          field: "quote",
          sources: [
            { label: "Chantier", value: snapshot.projectId },
            {
              label: "Devis",
              value: snapshot.quote.projectId,
              sourceId: snapshot.quote.id,
            },
          ],
          blocksAction: "quote_edit",
        }),
      );
    }
  }

  const clientCmp = compareCommercialClientIdentity({
    leftClientExternalOrgId: snapshot.clientExternalOrgId,
    rightClientExternalOrgId: snapshot.quote?.clientExternalOrgId,
    leftName: snapshot.commercialClientName,
    rightName: snapshot.quote?.clientNameSnapshot,
  });
  if (clientCmp === "DIFFERENT_ID") {
    findings.push(
      finding({
        id: "client-quote-id",
        status: "INCOMPATIBLE",
        code: "CLIENT_QUOTE_ID_DIVERGENCE",
        title: "Client du devis distinct du client chantier",
        explanation:
          "Les identifiants commerciaux du chantier et du devis sont différents. Un nom similaire ne suffit pas à les fusionner.",
        field: "clientExternalOrgId",
        sources: [
          { label: "Chantier", value: snapshot.clientExternalOrgId },
          {
            label: "Devis",
            value: snapshot.quote?.clientExternalOrgId ?? null,
            sourceId: snapshot.quote?.id,
          },
        ],
        blocksAction: "quote_send",
      }),
    );
  } else if (clientCmp === "NAMES_ONLY") {
    const left = foldIntegrityText(snapshot.commercialClientName);
    const right = foldIntegrityText(snapshot.quote?.clientNameSnapshot);
    if (left && right && left !== right && !left.includes(right) && !right.includes(left)) {
      findings.push(
        finding({
          id: "client-quote-names",
          status: "A_VERIFIER",
          code: "CLIENT_NAMES_UNCONFIRMED",
          title: "Noms clients divergents — identité non confirmée",
          explanation:
            "Les libellés diffèrent. Sans identifiant commercial commun, BeWork ne déduit pas qu’il s’agit du même client.",
          field: "client",
          sources: [
            { label: "Chantier", value: snapshot.commercialClientName },
            {
              label: "Devis",
              value: snapshot.quote?.clientNameSnapshot ?? null,
              sourceId: snapshot.quote?.id,
            },
          ],
          blocksAction: action === "QUOTE_SEND" ? "quote_send" : null,
        }),
      );
    }
  }

  const quoteAddr = compareSiteAddresses(
    siteLabel(snapshot),
    snapshot.quote?.siteAddressSnapshot,
  );
  if (quoteAddr === "DIVERGE") {
    findings.push(
      finding({
        id: "address-quote",
        status: "INCOMPATIBLE",
        code: "ADDRESS_QUOTE_DIVERGENCE",
        title: "Adresse devis ≠ adresse chantier",
        explanation:
          "L’adresse d’intervention du devis diverge de celle du chantier. Une adresse de facturation distincte reste autorisée si elle est identifiée comme telle.",
        field: "siteAddress",
        sources: [
          { label: "Chantier", value: siteLabel(snapshot) },
          {
            label: "Devis",
            value: snapshot.quote?.siteAddressSnapshot ?? null,
            sourceId: snapshot.quote?.id,
          },
        ],
        blocksAction: "quote_send",
      }),
    );
  } else if (quoteAddr === "UNKNOWN" && snapshot.quote?.siteAddressSnapshot) {
    findings.push(
      finding({
        id: "address-quote-unknown",
        status: "A_VERIFIER",
        code: "ADDRESS_QUOTE_UNCONFIRMED",
        title: "Adresse devis à confirmer",
        explanation:
          "La comparaison d’adresses est incomplète. L’absence de contradiction n’est pas une preuve de cohérence.",
        field: "siteAddress",
        sources: [
          { label: "Chantier", value: siteLabel(snapshot) },
          { label: "Devis", value: snapshot.quote.siteAddressSnapshot },
        ],
      }),
    );
  }

  const visitAddr = compareSiteAddresses(
    siteLabel(snapshot),
    snapshot.visit?.siteAddress,
  );
  if (visitAddr === "DIVERGE") {
    findings.push(
      finding({
        id: "address-visit",
        status: "INCOMPATIBLE",
        code: "ADDRESS_VISIT_DIVERGENCE",
        title: "Adresse visite ≠ adresse chantier",
        explanation: "La visite concerne un autre lieu d’intervention.",
        field: "siteAddress",
        sources: [
          { label: "Chantier", value: siteLabel(snapshot) },
          {
            label: "Visite",
            value: snapshot.visit?.siteAddress ?? null,
            sourceId: snapshot.visit?.id,
          },
        ],
      }),
    );
  }

  const projectTypology = detectBuildingTypology(snapshot.projectTitle);
  const visitTypology = detectBuildingTypology(snapshot.visit?.subject);
  if (
    projectTypology !== "UNKNOWN" &&
    visitTypology !== "UNKNOWN" &&
    projectTypology !== visitTypology
  ) {
    findings.push(
      finding({
        id: "typology-visit",
        status: "INCOMPATIBLE",
        code: "NATURE_VISIT_DIVERGENCE",
        title: "Nature d’opération divergente",
        explanation:
          "Le type de bien décrit par la visite ne correspond pas à celui du chantier.",
        field: "nature",
        sources: [
          { label: "Chantier", value: snapshot.projectTitle },
          {
            label: "Visite",
            value: snapshot.visit?.subject ?? null,
            sourceId: snapshot.visit?.id,
          },
        ],
      }),
    );
  }

  if (snapshot.followUp?.prepSchedulePlanId && snapshot.followUp.planIsCurrent === false) {
    findings.push(
      finding({
        id: "followup-obsolete",
        status: "OBSOLETE",
        code: "FOLLOW_UP_STALE_PLAN",
        title: "Suivi lié à un planning archivé",
        explanation:
          "La fiche de suivi opérationnelle référence une révision qui n’est plus active. L’historique est conservé.",
        field: "followUp",
        sources: [
          { label: "Fiche suivi", value: snapshot.followUp.id, sourceId: snapshot.followUp.id },
          { label: "Planning lié", value: snapshot.followUp.prepSchedulePlanId },
        ],
        blocksAction: "follow_up_progress",
      }),
    );
  }

  if (
    snapshot.studyVersion != null &&
    snapshot.planStudyVersionAtGeneration != null &&
    snapshot.planStudyVersionAtGeneration < snapshot.studyVersion
  ) {
    findings.push(
      finding({
        id: "plan-obsolete-study",
        status: "OBSOLETE",
        code: "PLAN_STALE_STUDY_VERSION",
        title: "Planning généré sur un métré antérieur",
        explanation:
          "Le planning actif ne reflète pas la version actuelle du métré.",
        field: "plan",
        sources: [
          { label: "Métré actuel", value: String(snapshot.studyVersion) },
          {
            label: "Version à la génération",
            value: String(snapshot.planStudyVersionAtGeneration),
          },
        ],
      }),
    );
  }

  const coherenceInput: CoherenceDiagnosticInput = {
    projectId: snapshot.projectId ?? "",
    clientLabel: snapshot.commercialClientName,
    responsibleLabel: "—",
    siteAddress: snapshot.siteAddress,
    siteCity: snapshot.siteCity,
    visit: snapshot.visit
      ? {
          id: snapshot.visit.id,
          clientName: snapshot.visit.clientName,
          siteAddress: snapshot.visit.siteAddress,
          projectId: snapshot.visit.projectId,
        }
      : null,
    linkedVisitCount: snapshot.linkedVisitCount ?? (snapshot.visit ? 1 : 0),
    orphanSuggestionsCount: snapshot.orphanSuggestionsCount ?? 0,
    quote: snapshot.quote
      ? {
          id: snapshot.quote.id,
          status: snapshot.quote.status,
          clientNameSnapshot: snapshot.quote.clientNameSnapshot,
          siteAddressSnapshot: snapshot.quote.siteAddressSnapshot,
          validUntil: null,
          projectId: snapshot.quote.projectId,
        }
      : null,
    ambiguousQuotes: snapshot.ambiguousQuotes ?? false,
    followUp: snapshot.followUp
      ? {
          id: snapshot.followUp.id,
          title: snapshot.followUp.title,
          prepSchedulePlanId: snapshot.followUp.prepSchedulePlanId,
          clientName: null,
        }
      : null,
    followUpPlanIsCurrent: snapshot.followUp?.planIsCurrent ?? null,
    projectTitle: snapshot.projectTitle,
    studyVersion: snapshot.studyVersion ?? null,
    planStudyVersionAtGeneration: snapshot.planStudyVersionAtGeneration ?? null,
  };

  for (const issue of diagnoseProjectIdentityCoherence(coherenceInput)) {
    if (findings.some((f) => f.code === issue.code || f.id === issue.id)) continue;
    if (issue.code === "RESPONSIBLE_MISSING") continue;
    if (issue.severity === "INFORMATION") continue;
    findings.push(
      finding({
        id: issue.id,
        status: mapCoherenceSeverity(issue.severity, issue.code),
        code: issue.code,
        title: issue.title,
        explanation: issue.explanation,
        field: issue.field,
        sources: issue.sources,
        blocksAction: issue.blocksAction,
      }),
    );
  }

  const hasCoreIdentity =
    Boolean(snapshot.projectId?.trim()) &&
    Boolean(snapshot.clientExternalOrgId?.trim()) &&
    Boolean(siteLabel(snapshot));
  const overall = hasCoreIdentity
    ? overallIntegrityStatus(findings)
    : worseIntegrityStatus(overallIntegrityStatus(findings), "INCOMPLET");

  return {
    overall,
    findings,
    coherent: overall === "COHERENT",
  };
}

export type ImportAttachSnapshot = {
  sessionOrganizationId: string;
  target: ProjectIntegritySnapshot;
  incoming: {
    clientExternalOrgId?: string | null;
    clientName: string | null;
    siteAddress: string | null;
    siteCity?: string | null;
    title: string | null;
    lot?: string | null;
  };
};

export type ImportAttachDecision = {
  report: IntegrityReport;
  requiresHumanConfirmation: boolean;
  recommendedActions: Array<
    "CREATE_NEW_PROJECT" | "ADD_LOT" | "CORRECT_INFORMATION" | "CANCEL"
  >;
  majorIncompatibility: boolean;
};

/**
 * Cohérence d’un rattachement d’import vers un projectId déjà fourni.
 * Un projectId techniquement valide peut rester métier incompatible.
 */
export function evaluateImportAttachIntegrity(
  input: ImportAttachSnapshot,
): ImportAttachDecision {
  const findings: IntegrityFinding[] = [];
  const target = {
    ...input.target,
    sessionOrganizationId: input.sessionOrganizationId,
  };

  const base = evaluateProjectBusinessIntegrity(target, "IMPORT_ATTACH");
  // Un client commercial manquant reste INCOMPLET : ce n’est pas une incompatibilité
  // et cela ne crée pas d’étape obligatoire sur un rattachement par ailleurs cohérent.
  findings.push(
    ...base.findings.filter((f) => f.code !== "CLIENT_EXTERNAL_ORG_MISSING"),
  );

  const org = assertSameOrganization({
    sessionOrgId: input.sessionOrganizationId,
    candidateOrgId: input.target.organizationId,
  });
  if (!org.ok && !findings.some((f) => f.code === "ORGANIZATION_MISMATCH")) {
    findings.push(
      finding({
        id: "import-org",
        status: "INCOMPATIBLE",
        code: "ORGANIZATION_MISMATCH",
        title: "Rattachement interorganisation refusé",
        explanation: org.message,
        field: "organizationId",
        sources: [
          { label: "Session", value: input.sessionOrganizationId },
          { label: "Chantier", value: input.target.organizationId },
        ],
        blocksAction: "any_write",
      }),
    );
  }

  const addr = compareSiteAddresses(
    siteLabel(input.target),
    input.incoming.siteAddress || input.incoming.siteCity || null,
  );
  if (addr === "DIVERGE") {
    findings.push(
      finding({
        id: "import-address",
        status: "INCOMPATIBLE",
        code: "IMPORT_ADDRESS_DIVERGENCE",
        title: "Adresse d’import incompatible avec le chantier",
        explanation:
          "Le document importé vise un autre lieu d’intervention. Créez un nouveau chantier ou corrigez les informations.",
        field: "siteAddress",
        sources: [
          { label: "Chantier", value: siteLabel(input.target) },
          { label: "Import", value: input.incoming.siteAddress },
        ],
        blocksAction: "import_attach",
      }),
    );
  } else if (addr === "UNKNOWN") {
    findings.push(
      finding({
        id: "import-address-unknown",
        status: "INCOMPLET",
        code: "IMPORT_ADDRESS_INCOMPLETE",
        title: "Adresse insuffisante pour confirmer le rattachement",
        explanation:
          "Une adresse manquante n’est pas une adresse identique. Vérifiez le lieu avant de rattacher.",
        field: "siteAddress",
        sources: [
          { label: "Chantier", value: siteLabel(input.target) },
          { label: "Import", value: input.incoming.siteAddress },
        ],
      }),
    );
  }

  const clientCmp = compareCommercialClientIdentity({
    leftClientExternalOrgId: input.target.clientExternalOrgId,
    rightClientExternalOrgId: input.incoming.clientExternalOrgId,
    leftName: input.target.commercialClientName,
    rightName: input.incoming.clientName,
  });
  if (clientCmp === "DIFFERENT_ID") {
    findings.push(
      finding({
        id: "import-client-id",
        status: "INCOMPATIBLE",
        code: "IMPORT_CLIENT_ID_DIVERGENCE",
        title: "Clients commerciaux distincts",
        explanation:
          "Le client de l’import n’est pas le client commercial du chantier. Deux clients peuvent partager une adresse.",
        field: "clientExternalOrgId",
        sources: [
          { label: "Chantier", value: input.target.clientExternalOrgId },
          { label: "Import", value: input.incoming.clientExternalOrgId ?? null },
        ],
        blocksAction: "import_attach",
      }),
    );
  } else if (clientCmp === "NAMES_ONLY") {
    const left = foldIntegrityText(input.target.commercialClientName);
    const right = foldIntegrityText(input.incoming.clientName);
    if (left && right && left !== right && !left.includes(right) && !right.includes(left)) {
      findings.push(
        finding({
          id: "import-client-names",
          status: "A_VERIFIER",
          code: "IMPORT_CLIENT_NAMES_UNCONFIRMED",
          title: "Noms clients différents — identité non déduite",
          explanation:
            "BeWork ne considère pas deux noms comme le même client sans identifiant commercial.",
          field: "client",
          sources: [
            { label: "Chantier", value: input.target.commercialClientName },
            { label: "Import", value: input.incoming.clientName },
          ],
        }),
      );
    }
  } else if (clientCmp === "UNKNOWN") {
    findings.push(
      finding({
        id: "import-client-unknown",
        status: "INCOMPLET",
        code: "IMPORT_CLIENT_UNCONFIRMED",
        title: "Identité client non confirmée",
        explanation:
          "Le client commercial n’est pas établi des deux côtés. Un nom seul ne suffit pas.",
        field: "client",
        sources: [
          { label: "Chantier", value: input.target.commercialClientName },
          { label: "Import", value: input.incoming.clientName },
        ],
      }),
    );
  }

  const targetTypology = detectBuildingTypology(input.target.projectTitle);
  const incomingTypology = detectBuildingTypology(input.incoming.title);
  if (
    targetTypology !== "UNKNOWN" &&
    incomingTypology !== "UNKNOWN" &&
    targetTypology !== incomingTypology
  ) {
    findings.push(
      finding({
        id: "import-typology",
        status: "INCOMPATIBLE",
        code: "IMPORT_NATURE_DIVERGENCE",
        title: "Nature d’opération incompatible",
        explanation:
          "Le type de bien de l’import diffère de celui du chantier cible.",
        field: "nature",
        sources: [
          { label: "Chantier", value: input.target.projectTitle },
          { label: "Import", value: input.incoming.title },
        ],
        blocksAction: "import_attach",
      }),
    );
  }

  const unique = new Map<string, IntegrityFinding>();
  for (const f of findings) unique.set(f.id, f);
  const merged = [...unique.values()];
  const overall = overallIntegrityStatus(merged);
  const report: IntegrityReport = {
    overall,
    findings: merged,
    coherent: overall === "COHERENT",
  };

  const incompatible = merged.some((f) => f.status === "INCOMPATIBLE");
  const identityConflict = merged.some(
    (f) =>
      f.code === "IMPORT_ADDRESS_DIVERGENCE" ||
      f.code === "IMPORT_CLIENT_ID_DIVERGENCE" ||
      f.code === "IMPORT_NATURE_DIVERGENCE" ||
      f.code === "ORGANIZATION_MISMATCH",
  );
  const majorIncompatibility = isMajorImportIncompatibility(merged);

  const recommendedActions: ImportAttachDecision["recommendedActions"] =
    majorIncompatibility
      ? ["CREATE_NEW_PROJECT", "CANCEL"]
      : incompatible
        ? identityConflict
          ? ["CREATE_NEW_PROJECT", "CORRECT_INFORMATION", "CANCEL"]
          : ["CREATE_NEW_PROJECT", "ADD_LOT", "CORRECT_INFORMATION", "CANCEL"]
        : ["ADD_LOT", "CORRECT_INFORMATION", "CANCEL"];

  return {
    report,
    requiresHumanConfirmation: incompatible,
    recommendedActions,
    majorIncompatibility,
  };
}

export function isMajorImportIncompatibility(
  findings: IntegrityFinding[],
): boolean {
  const codes = new Set(findings.map((f) => f.code));
  if (codes.has("ORGANIZATION_MISMATCH")) return true;
  const address = codes.has("IMPORT_ADDRESS_DIVERGENCE");
  const nature = codes.has("IMPORT_NATURE_DIVERGENCE");
  const clientId = codes.has("IMPORT_CLIENT_ID_DIVERGENCE");
  const clientNames = codes.has("IMPORT_CLIENT_NAMES_UNCONFIRMED");
  if (address && nature) return true;
  if (address && clientId) return true;
  if (address && nature && clientNames) return true;
  if (clientId && nature) return true;
  return false;
}

export function canConfirmImportAttach(input: {
  decision: ImportAttachDecision;
  confirmIncompatibleAttach?: boolean;
  justification?: string | null;
}): { ok: true } | { ok: false; code: string; message: string } {
  const hardOrg = input.decision.report.findings.some(
    (f) => f.code === "ORGANIZATION_MISMATCH",
  );
  if (hardOrg) {
    return {
      ok: false,
      code: "ORGANIZATION_MISMATCH",
      message:
        "Cette opération concerne une autre organisation. Aucune confirmation ne peut contourner ce contrôle.",
    };
  }
  if (input.decision.majorIncompatibility) {
    return {
      ok: false,
      code: "IMPORT_MAJOR_INCOMPATIBILITY",
      message:
        "Client, adresse et nature d’opération divergent. Créez un chantier indépendant. Une confirmation générique ne peut pas rattacher cette opération.",
    };
  }
  if (!input.decision.requiresHumanConfirmation) return { ok: true };
  if (!input.confirmIncompatibleAttach) {
    return {
      ok: false,
      code: "IMPORT_CONFIRMATION_REQUIRED",
      message:
        "Le chantier choisi est techniquement valide mais métier incompatible. Créez un nouveau chantier, corrigez les informations, ou confirmez explicitement le rattachement.",
    };
  }
  if ((input.justification?.trim().length ?? 0) < 8) {
    return {
      ok: false,
      code: "IMPORT_JUSTIFICATION_REQUIRED",
      message:
        "Indiquez une justification d’au moins 8 caractères pour confirmer ce rattachement incompatible.",
    };
  }
  return { ok: true };
}
