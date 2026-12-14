/**
 * Scoring des suggestions de visites orphelines (Phase 7).
 * Lecture seule — aucune écriture. Confirmation humaine obligatoire.
 */

export type OrphanMatchConfidence = "HIGH" | "MEDIUM" | "LOW" | "CONTRADICTED";

export type OrphanMatchReason = {
  code: string;
  label: string;
  weight: number;
};

export type OrphanMatchContradiction = {
  code: string;
  label: string;
};

export type OrphanMatchResult = {
  visitId: string;
  score: number;
  confidence: OrphanMatchConfidence;
  reasons: OrphanMatchReason[];
  contradictions: OrphanMatchContradiction[];
  /** false si contradictions bloquantes → ne pas présenter comme fiable */
  suggestable: boolean;
};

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

function streetNameTokens(value: string): string[] {
  const f = fold(value).replace(/\b\d{5}\b/g, " ");
  return [
    ...new Set(
      f
        .split(/[^a-z0-9]+/)
        .filter(
          (w) =>
            w.length >= 4 &&
            ![
              "rue",
              "avenue",
              "av",
              "bd",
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

export type BuildingTypology = "APPARTEMENT" | "MAISON" | "UNKNOWN";

export function detectBuildingTypology(text: string | null | undefined): BuildingTypology {
  const f = fold(text);
  const isApp =
    /\bappartement\b/.test(f) ||
    /\bappart\b/.test(f) ||
    /\bt[1-5]\b/.test(f) ||
    /\bstudio\b/.test(f);
  const isMaison =
    /\bmaison\b/.test(f) ||
    /\br\s*\+\s*1\b/.test(f) ||
    /\bindividuelle\b/.test(f) ||
    /\bpavillon\b/.test(f);
  if (isApp && !isMaison) return "APPARTEMENT";
  if (isMaison && !isApp) return "MAISON";
  if (isApp && isMaison) return "UNKNOWN";
  return "UNKNOWN";
}

const TRADE_ONLY = new Set([
  "electricite",
  "electrique",
  "installation",
  "renovation",
  "construction",
  "plomberie",
  "menuiserie",
  "complete",
  "complet",
]);

export function scoreOrphanVisitMatch(input: {
  project: {
    id: string;
    title?: string | null;
    siteAddress?: string | null;
    siteCity?: string | null;
    organizationId?: string | null;
  };
  visit: {
    id: string;
    organizationId?: string | null;
    siteAddress?: string | null;
    subject?: string | null;
    clientNeed?: string | null;
    clientName?: string | null;
    commercialQuoteId?: string | null;
  };
  projectQuoteIds?: Set<string>;
  projectClientLabel?: string | null;
}): OrphanMatchResult {
  const reasons: OrphanMatchReason[] = [];
  const contradictions: OrphanMatchContradiction[] = [];
  let score = 0;

  if (
    input.visit.organizationId &&
    input.project.organizationId &&
    input.visit.organizationId !== input.project.organizationId
  ) {
    return {
      visitId: input.visit.id,
      score: 0,
      confidence: "CONTRADICTED",
      reasons: [],
      contradictions: [
        {
          code: "CROSS_ORG",
          label: "Visite d’une autre entreprise — suggestion interdite",
        },
      ],
      suggestable: false,
    };
  }

  if (
    input.visit.commercialQuoteId &&
    input.projectQuoteIds?.has(input.visit.commercialQuoteId)
  ) {
    score += 40;
    reasons.push({
      code: "QUOTE_ID",
      label: "Devis déjà lié à ce chantier",
      weight: 40,
    });
  }

  const projectAddr = `${input.project.siteAddress ?? ""} ${input.project.siteCity ?? ""}`;
  const visitAddr = input.visit.siteAddress ?? "";
  const pPostals = postals(projectAddr);
  const vPostals = postals(visitAddr);
  const postalHit =
    pPostals.length > 0 &&
    vPostals.length > 0 &&
    pPostals.some((c) => vPostals.includes(c));
  const pNo = streetNumber(input.project.siteAddress ?? "");
  const vNo = streetNumber(visitAddr);
  const numberHit = Boolean(pNo && vNo && pNo === vNo);
  const pStreet = streetNameTokens(input.project.siteAddress ?? "");
  const vStreet = streetNameTokens(visitAddr);
  const streetHit = pStreet.some((t) => vStreet.includes(t));

  if (postalHit && numberHit && streetHit) {
    score += 25;
    reasons.push({
      code: "ADDRESS_STRONG",
      label: "Même n°, voie et code postal",
      weight: 25,
    });
  } else if (postalHit && numberHit) {
    score += 18;
    reasons.push({
      code: "ADDRESS_POSTAL_NUMBER",
      label: "Même n° et code postal",
      weight: 18,
    });
  } else if (postalHit && streetHit) {
    score += 10;
    reasons.push({
      code: "ADDRESS_POSTAL_STREET",
      label: "Même voie et code postal (n° différent ou absent)",
      weight: 10,
    });
  } else if (postalHit) {
    score += 4;
    reasons.push({
      code: "POSTAL_ONLY",
      label: "Même code postal seulement",
      weight: 4,
    });
  }

  if (pPostals.length && vPostals.length && !postalHit) {
    contradictions.push({
      code: "POSTAL_MISMATCH",
      label: `Codes postaux différents (${pPostals[0]} ≠ ${vPostals[0]})`,
    });
    score -= 15;
  }

  if (
    input.project.siteCity?.trim() &&
    visitAddr &&
    !fold(visitAddr).includes(fold(input.project.siteCity)) &&
    postalHit === false
  ) {
    contradictions.push({
      code: "CITY_MISMATCH",
      label: "Commune d’intervention différente",
    });
    score -= 8;
  }

  const projectType = detectBuildingTypology(
    `${input.project.title ?? ""} ${input.project.siteAddress ?? ""}`,
  );
  const visitType = detectBuildingTypology(
    `${input.visit.subject ?? ""} ${input.visit.clientNeed ?? ""}`,
  );
  if (
    projectType !== "UNKNOWN" &&
    visitType !== "UNKNOWN" &&
    projectType !== visitType
  ) {
    contradictions.push({
      code: "TYPOLOGY_MISMATCH",
      label: `Typologie contradictoire (${projectType.toLowerCase()} vs ${visitType.toLowerCase()})`,
    });
    score -= 30;
  }

  const clientFold = fold(input.projectClientLabel);
  const visitClient = fold(input.visit.clientName);
  if (clientFold && visitClient && (visitClient.includes(clientFold) || clientFold.includes(visitClient))) {
    score += 12;
    reasons.push({
      code: "CLIENT_NAME",
      label: "Nom client visite proche du client chantier",
      weight: 12,
    });
  }

  // Métiers seuls : jamais suffisant
  const tradeBlob = fold(
    `${input.project.title ?? ""} ${input.visit.subject ?? ""} ${input.visit.clientNeed ?? ""}`,
  );
  const tradeHits = [...TRADE_ONLY].filter((t) => tradeBlob.includes(t));
  if (tradeHits.length && score < 10 && contradictions.length === 0) {
    // Score symbol uniquement — ne passe pas le seuil suggestable sans autre signal
    score += 1;
    reasons.push({
      code: "TRADE_WEAK",
      label: "Similitude métier seule (insuffisante)",
      weight: 1,
    });
  }

  const blocking = contradictions.some((c) =>
    ["TYPOLOGY_MISMATCH", "CROSS_ORG", "POSTAL_MISMATCH"].includes(c.code),
  );

  let confidence: OrphanMatchConfidence = "LOW";
  if (blocking || score <= 0) confidence = "CONTRADICTED";
  else if (score >= 30) confidence = "HIGH";
  else if (score >= 15) confidence = "MEDIUM";

  const suggestable =
    !blocking &&
    score >= 15 &&
    confidence !== "CONTRADICTED" &&
    !(reasons.length === 1 && reasons[0]?.code === "TRADE_WEAK");

  return {
    visitId: input.visit.id,
    score,
    confidence,
    reasons,
    contradictions,
    suggestable,
  };
}
