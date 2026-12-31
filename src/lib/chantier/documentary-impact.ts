/**
 * Phase 9.3 — dépendances documentaires.
 * Identifie les documents réellement impactés. N’écrase aucun snapshot.
 * La préparation anticipée (devis / planning / appro) reste possible avant acceptation.
 */

export type DocumentaryNode =
  | "VISIT"
  | "TAKEOFF"
  | "QUOTE"
  | "PLANNING"
  | "SUPPLY"
  | "FOLLOW_UP"
  | "DOCUMENTS"
  | "INVOICING"
  | "PROFITABILITY";

export type SourceChangeKind =
  | "CLIENT"
  | "ADDRESS"
  | "NATURE"
  | "LOT"
  | "QUANTITY"
  | "VERSION"
  | "PLAN_REVISION"
  | "QUOTE_STATUS";

export type ImpactedDocument = {
  node: DocumentaryNode;
  status: "A_VERIFIER" | "OBSOLETE";
  reason: string;
  preserveHistorical: boolean;
};

const CHAIN: DocumentaryNode[] = [
  "VISIT",
  "TAKEOFF",
  "QUOTE",
  "PLANNING",
  "SUPPLY",
  "FOLLOW_UP",
  "DOCUMENTS",
  "INVOICING",
  "PROFITABILITY",
];

const DOWNSTREAM: Record<DocumentaryNode, DocumentaryNode[]> = {
  VISIT: ["TAKEOFF", "QUOTE", "PLANNING", "SUPPLY", "FOLLOW_UP", "DOCUMENTS"],
  TAKEOFF: ["QUOTE", "PLANNING", "SUPPLY", "FOLLOW_UP"],
  QUOTE: ["PLANNING", "SUPPLY", "INVOICING", "PROFITABILITY"],
  PLANNING: ["SUPPLY", "FOLLOW_UP"],
  SUPPLY: ["PROFITABILITY"],
  FOLLOW_UP: [],
  DOCUMENTS: [],
  INVOICING: ["PROFITABILITY"],
  PROFITABILITY: [],
};

export function identifyImpactedDocuments(input: {
  source: DocumentaryNode;
  change: SourceChangeKind;
  quoteStatus?: string | null;
}): ImpactedDocument[] {
  const significant =
    input.change === "CLIENT" ||
    input.change === "ADDRESS" ||
    input.change === "NATURE" ||
    input.change === "QUANTITY" ||
    input.change === "VERSION" ||
    input.change === "PLAN_REVISION";

  const downstream = DOWNSTREAM[input.source] ?? [];
  return downstream.map((node) => {
    const contractual =
      node === "QUOTE" &&
      ["SENT", "VIEWED", "ACCEPTED"].includes(input.quoteStatus ?? "");
    const obsolete =
      input.change === "PLAN_REVISION" ||
      input.change === "VERSION" ||
      input.change === "NATURE";
    return {
      node,
      status: obsolete ? "OBSOLETE" : "A_VERIFIER",
      reason: significant
        ? `Modification ${input.change} sur ${input.source} — ${node} à réévaluer.`
        : `Évolution ${input.change} sur ${input.source}.`,
      preserveHistorical: contractual || node === "INVOICING" || node === "DOCUMENTS",
    };
  });
}

export function documentaryChain(): DocumentaryNode[] {
  return [...CHAIN];
}

export function proposeFollowUpReconciliation(input: {
  followUpPlanId: string | null;
  currentPlanId: string | null;
  followUpPlanStatus: string | null;
}): {
  stale: boolean;
  historicalPreserved: true;
  proposedPlanId: string | null;
  action: "NONE" | "PROPOSE_RECONCILE";
  message: string;
} {
  const stale =
    Boolean(input.followUpPlanId) &&
    Boolean(input.currentPlanId) &&
    input.followUpPlanId !== input.currentPlanId;
  if (!stale) {
    return {
      stale: false,
      historicalPreserved: true,
      proposedPlanId: input.currentPlanId,
      action: "NONE",
      message: "Le suivi est aligné sur le planning actif, ou aucun planning n’est lié.",
    };
  }
  return {
    stale: true,
    historicalPreserved: true,
    proposedPlanId: input.currentPlanId,
    action: "PROPOSE_RECONCILE",
    message:
      "La fiche de suivi référence une révision qui n’est plus active. L’historique est conservé. Une réconciliation vers le planning actif nécessite une confirmation.",
  };
}
