/**
 * Carte d’identité chantier — vue métier commune (Phase 5 / P0.2).
 * Aucune écriture. Aucune invention de donnée. Sources explicites + statut.
 */

export type IdentityFieldStatus =
  | "CONFIRMED"
  | "MISSING"
  | "HYPOTHESIS"
  | "CONFLICT"
  | "HISTORICAL";

export type IdentityFieldSource =
  | "project"
  | "project_client_user"
  | "external_org"
  | "site_visit"
  | "commercial_quote"
  | "follow_up"
  | "prep_study"
  | "prep_plan"
  | "project_scope"
  | "project_budget"
  | "manual"
  | "unknown";

export type IdentityField<T = string | null> = {
  value: T;
  source: IdentityFieldSource;
  sourceId: string | null;
  status: IdentityFieldStatus;
  label: string;
  modules: string[];
};

export type IdentityPartyRole =
  | "CLIENT_REF"
  | "ORDERER"
  | "OWNER"
  | "PAYER"
  | "QUOTE_RECIPIENT"
  | "SITE_CONTACT"
  | "PORTAL_USER";

export type IdentityParty = {
  role: IdentityPartyRole;
  displayName: string | null;
  partyType: "PERSON" | "ORGANIZATION" | "UNKNOWN";
  isProfessional: boolean | null;
  company: string | null;
  phone: string | null;
  email: string | null;
  source: IdentityFieldSource;
  sourceId: string | null;
  status: IdentityFieldStatus;
  /** true si ce rôle peut légitimement différer du client de référence. */
  mayDifferFromClientRef: boolean;
};

export type IdentityCoherenceSeverity =
  | "INFORMATION"
  | "A_COMPLETER"
  | "A_VERIFIER"
  | "BLOQUANT";

export type IdentityCoherenceIssue = {
  id: string;
  severity: IdentityCoherenceSeverity;
  code: string;
  title: string;
  explanation: string;
  field: string;
  sources: Array<{ label: string; value: string | null; sourceId?: string | null }>;
  consequence: string;
  resolutionAction: string;
  /** Action métier bloquée (null = consultation libre). */
  blocksAction: string | null;
};

export type ProjectIdentityCard = {
  identification: {
    projectId: IdentityField<string>;
    readableRef: IdentityField<string>;
    title: IdentityField<string>;
    displayTitle: IdentityField<string>;
    status: IdentityField<string | null>;
    chantierStatus: IdentityField<string | null>;
    description: IdentityField<string | null>;
    natureTravaux: IdentityField<string | null>;
    corpsEtat: IdentityField<string[]>;
    lots: IdentityField<Array<{ id: string; code: string | null; name: string | null }>>;
  };
  parties: IdentityParty[];
  localization: {
    siteAddress: IdentityField<string | null>;
    siteCity: IdentityField<string | null>;
    billingAddress: IdentityField<string | null>;
    billingSameAsSite: IdentityField<boolean | null>;
    accessNotes: IdentityField<string | null>;
  };
  responsibilities: {
    commercial: IdentityField<string | null>;
    chargeEtude: IdentityField<string | null>;
    conducteur: IdentityField<string | null>;
    chefChantier: IdentityField<string | null>;
    principal: IdentityField<string | null>;
  };
  documents: {
    visitId: IdentityField<string | null>;
    visitLabel: IdentityField<string | null>;
    studyId: IdentityField<string | null>;
    studyVersion: IdentityField<number | null>;
    quoteId: IdentityField<string | null>;
    quoteStatus: IdentityField<string | null>;
    planId: IdentityField<string | null>;
    planRevision: IdentityField<number | null>;
    followUpId: IdentityField<string | null>;
  };
  commercial: {
    clientBudget: IdentityField<number | null>;
    quoteAmountHt: IdentityField<number | null>;
    quoteAmountTtc: IdentityField<number | null>;
    signedAmount: IdentityField<number | null>;
    commercialStatus: IdentityField<string | null>;
    validUntil: IdentityField<string | null>;
    acceptedAt: IdentityField<string | null>;
    paymentTerms: IdentityField<string | null>;
  };
  issues: IdentityCoherenceIssue[];
  /** Suggestions client commercial (devis / visite) — jamais auto-liées. */
  commercialClientSuggestions: Array<{
    label: string;
    externalOrgId: string | null;
    provenance: "QUOTE" | "VISIT" | "FOLLOW_UP_TEXT";
    provenanceId: string | null;
    detail: string;
  }>;
  chatgptSlice: {
    confirmed: Record<string, unknown>;
    missing: string[];
    hypotheses: string[];
    conflicts: Array<{ code: string; summary: string }>;
    references: Record<string, string | number | null>;
  };
};

function field<T>(
  value: T,
  opts: {
    source: IdentityFieldSource;
    sourceId?: string | null;
    status?: IdentityFieldStatus;
    label: string;
    modules: string[];
  },
): IdentityField<T> {
  const missing =
    value == null ||
    value === "" ||
    (Array.isArray(value) && value.length === 0);
  return {
    value,
    source: opts.source,
    sourceId: opts.sourceId ?? null,
    status: opts.status ?? (missing ? "MISSING" : "CONFIRMED"),
    label: opts.label,
    modules: opts.modules,
  };
}

export type BuildProjectIdentityInput = {
  project: {
    id: string;
    title: string;
    description: string | null;
    status: string;
    chantierStatus: string | null;
    siteAddress: string | null;
    siteCity: string | null;
    internalManager: string | null;
    signedQuoteAmount: number | null;
    organizationId: string | null;
    clientId: string;
  };
  displayTitle: string;
  readableRef: string;
  clientUser: {
    id: string;
    name: string | null;
    company: string | null;
    email: string | null;
    phone: string | null;
    personType: string | null;
  } | null;
  clientExternalOrg: {
    id: string;
    name: string | null;
    tradeName: string | null;
  } | null;
  assignedTo: { id: string; name: string | null } | null;
  scopes: Array<{ id: string; code: string | null; name: string | null }>;
  crafts: string[];
  visit: {
    id: string;
    subject: string | null;
    clientName: string | null;
    siteAddress: string | null;
    contactName: string | null;
    contactPhone: string | null;
    status: string;
  } | null;
  orphanVisitCount: number;
  linkedVisitCount: number;
  study: { id: string; version: number | null; title: string | null } | null;
  quote: {
    id: string;
    status: string;
    subject: string | null;
    totalHt: number | null;
    totalTtc: number | null;
    validUntil: string | null;
    acceptedAt: string | null;
    clientNameSnapshot: string | null;
    siteAddressSnapshot: string | null;
    paymentTerms: string | null;
    clientExternalOrgId: string | null;
  } | null;
  ambiguousQuotes: boolean;
  plan: {
    id: string;
    revision: number | null;
    status: string | null;
  } | null;
  followUp: {
    id: string;
    title: string | null;
    clientName: string | null;
    prepSchedulePlanId: string | null;
  } | null;
  followUpPlanIsCurrent: boolean | null;
  issues: IdentityCoherenceIssue[];
  commercialClientSuggestions?: Array<{
    label: string;
    externalOrgId: string | null;
    provenance: "QUOTE" | "VISIT" | "FOLLOW_UP_TEXT";
    provenanceId: string | null;
    detail: string;
  }>;
};

/**
 * Construit la carte d’identité à partir de données déjà résolues.
 * Ne choisit pas automatiquement entre sources conflictuelles.
 */
export function buildProjectIdentityCard(
  input: BuildProjectIdentityInput,
): ProjectIdentityCard {
  // Phase 7 — jamais User.company INTERNAL / org hôte comme client commercial.
  const commercialLabel =
    input.clientExternalOrg?.tradeName?.trim() ||
    input.clientExternalOrg?.name?.trim() ||
    (input.clientUser?.personType === "CLIENT_EXT"
      ? input.clientUser.company?.trim() || input.clientUser.name?.trim() || null
      : null);

  const parties: IdentityParty[] = [];

  parties.push({
    role: "CLIENT_REF",
    displayName: commercialLabel,
    partyType: input.clientExternalOrg
      ? "ORGANIZATION"
      : commercialLabel
        ? "PERSON"
        : "UNKNOWN",
    isProfessional: input.clientExternalOrg ? true : null,
    company: input.clientExternalOrg?.name ?? null,
    phone: null,
    email: null,
    source: input.clientExternalOrg ? "external_org" : "unknown",
    sourceId: input.clientExternalOrg?.id ?? null,
    status: commercialLabel ? "CONFIRMED" : "MISSING",
    mayDifferFromClientRef: false,
  });

  if (input.clientUser) {
    parties.push({
      role: "PORTAL_USER",
      displayName: input.clientUser.name,
      partyType: "PERSON",
      isProfessional: input.clientUser.personType === "CLIENT_EXT",
      company: input.clientUser.company,
      phone: input.clientUser.phone,
      email: input.clientUser.email,
      source: "project_client_user",
      sourceId: input.clientUser.id,
      status: "CONFIRMED",
      mayDifferFromClientRef: true,
    });
  }

  if (input.visit?.contactName || input.visit?.contactPhone) {
    parties.push({
      role: "SITE_CONTACT",
      displayName: input.visit.contactName,
      partyType: "PERSON",
      isProfessional: null,
      company: null,
      phone: input.visit.contactPhone,
      email: null,
      source: "site_visit",
      sourceId: input.visit.id,
      status: "CONFIRMED",
      mayDifferFromClientRef: true,
    });
  }

  if (input.quote?.clientNameSnapshot) {
    parties.push({
      role: "QUOTE_RECIPIENT",
      displayName: input.quote.clientNameSnapshot,
      partyType: "UNKNOWN",
      isProfessional: null,
      company: null,
      phone: null,
      email: null,
      source: "commercial_quote",
      sourceId: input.quote.id,
      status:
        input.quote.status === "ACCEPTED" || input.quote.status === "SENT"
          ? "HISTORICAL"
          : "CONFIRMED",
      mayDifferFromClientRef: true,
    });
  }

  const principal =
    input.assignedTo?.name?.trim() ||
    input.project.internalManager?.trim() ||
    null;

  const card: ProjectIdentityCard = {
    identification: {
      projectId: field(input.project.id, {
        source: "project",
        sourceId: input.project.id,
        label: "Identifiant permanent",
        modules: ["tous"],
      }),
      readableRef: field(input.readableRef, {
        source: "project",
        sourceId: input.project.id,
        label: "Référence",
        modules: ["fiche", "chatgpt"],
      }),
      title: field(input.project.title, {
        source: "project",
        sourceId: input.project.id,
        label: "Intitulé",
        modules: ["fiche", "devis", "chatgpt"],
      }),
      displayTitle: field(input.displayTitle, {
        source: "project",
        sourceId: input.project.id,
        label: "Intitulé affiché",
        modules: ["fiche"],
      }),
      status: field(input.project.status, {
        source: "project",
        sourceId: input.project.id,
        label: "Statut projet",
        modules: ["fiche"],
      }),
      chantierStatus: field(input.project.chantierStatus, {
        source: "project",
        sourceId: input.project.id,
        label: "Statut chantier",
        modules: ["fiche", "pilotage"],
      }),
      description: field(input.project.description, {
        source: "project",
        sourceId: input.project.id,
        label: "Description",
        modules: ["fiche", "chatgpt"],
      }),
      natureTravaux: field(input.project.description, {
        source: "project",
        sourceId: input.project.id,
        status: input.project.description ? "HYPOTHESIS" : "MISSING",
        label: "Nature des travaux",
        modules: ["fiche"],
      }),
      corpsEtat: field(input.crafts, {
        source: "project_scope",
        label: "Corps d’état",
        modules: ["fiche", "préparation"],
      }),
      lots: field(input.scopes, {
        source: "project_scope",
        label: "Lots",
        modules: ["préparation", "métré", "devis"],
      }),
    },
    parties,
    localization: {
      siteAddress: field(input.project.siteAddress, {
        source: "project",
        sourceId: input.project.id,
        label: "Adresse d’intervention",
        modules: ["fiche", "visite", "devis", "chatgpt"],
      }),
      siteCity: field(input.project.siteCity, {
        source: "project",
        sourceId: input.project.id,
        label: "Ville",
        modules: ["fiche", "visite"],
      }),
      billingAddress: field(null, {
        source: "unknown",
        status: "MISSING",
        label: "Adresse de facturation",
        modules: ["devis", "facturation"],
      }),
      billingSameAsSite: field(null, {
        source: "unknown",
        status: "MISSING",
        label: "Facturation = intervention",
        modules: ["devis"],
      }),
      accessNotes: field(null, {
        source: "unknown",
        status: "MISSING",
        label: "Accès chantier",
        modules: ["visite", "suivi"],
      }),
    },
    responsibilities: {
      commercial: field(null, {
        source: "unknown",
        status: "MISSING",
        label: "Commercial",
        modules: ["devis"],
      }),
      chargeEtude: field(null, {
        source: "unknown",
        status: "MISSING",
        label: "Chargé d’étude",
        modules: ["métré"],
      }),
      conducteur: field(input.project.internalManager, {
        source: "project",
        sourceId: input.project.id,
        label: "Conducteur de travaux",
        modules: ["fiche", "suivi"],
      }),
      chefChantier: field(null, {
        source: "unknown",
        status: "MISSING",
        label: "Chef de chantier",
        modules: ["suivi"],
      }),
      principal: field(principal, {
        source: input.assignedTo ? "project" : "project",
        sourceId: input.assignedTo?.id ?? input.project.id,
        label: "Responsable principal",
        modules: ["fiche", "liste", "chatgpt"],
      }),
    },
    documents: {
      visitId: field(input.visit?.id ?? null, {
        source: "site_visit",
        sourceId: input.visit?.id ?? null,
        label: "Visite de référence",
        modules: ["visite", "préparation"],
      }),
      visitLabel: field(input.visit?.subject ?? null, {
        source: "site_visit",
        sourceId: input.visit?.id ?? null,
        label: "Libellé visite",
        modules: ["visite"],
      }),
      studyId: field(input.study?.id ?? null, {
        source: "prep_study",
        sourceId: input.study?.id ?? null,
        label: "Métré de référence",
        modules: ["métré", "chatgpt"],
      }),
      studyVersion: field(input.study?.version ?? null, {
        source: "prep_study",
        sourceId: input.study?.id ?? null,
        label: "Version métré",
        modules: ["métré", "chatgpt"],
      }),
      quoteId: field(input.quote?.id ?? null, {
        source: "commercial_quote",
        sourceId: input.quote?.id ?? null,
        label: "Devis de référence",
        modules: ["devis", "chatgpt"],
      }),
      quoteStatus: field(input.quote?.status ?? null, {
        source: "commercial_quote",
        sourceId: input.quote?.id ?? null,
        label: "Statut devis",
        modules: ["devis"],
      }),
      planId: field(input.plan?.id ?? null, {
        source: "prep_plan",
        sourceId: input.plan?.id ?? null,
        label: "Planning de référence",
        modules: ["planning", "chatgpt"],
      }),
      planRevision: field(input.plan?.revision ?? null, {
        source: "prep_plan",
        sourceId: input.plan?.id ?? null,
        label: "Révision planning",
        modules: ["planning"],
      }),
      followUpId: field(input.followUp?.id ?? null, {
        source: "follow_up",
        sourceId: input.followUp?.id ?? null,
        label: "Fiche de suivi",
        modules: ["suivi"],
      }),
    },
    commercial: {
      clientBudget: field(null, {
        source: "unknown",
        status: "MISSING",
        label: "Budget client",
        modules: ["devis"],
      }),
      quoteAmountHt: field(input.quote?.totalHt ?? null, {
        source: "commercial_quote",
        sourceId: input.quote?.id ?? null,
        label: "Montant devis HT",
        modules: ["devis", "fiche"],
      }),
      quoteAmountTtc: field(input.quote?.totalTtc ?? null, {
        source: "commercial_quote",
        sourceId: input.quote?.id ?? null,
        label: "Montant devis TTC",
        modules: ["devis", "fiche"],
      }),
      signedAmount: field(input.project.signedQuoteAmount, {
        source: "project",
        sourceId: input.project.id,
        label: "Montant signé",
        modules: ["fiche", "rentabilité"],
      }),
      commercialStatus: field(input.quote?.status ?? null, {
        source: "commercial_quote",
        sourceId: input.quote?.id ?? null,
        label: "Statut commercial",
        modules: ["devis"],
      }),
      validUntil: field(input.quote?.validUntil ?? null, {
        source: "commercial_quote",
        sourceId: input.quote?.id ?? null,
        label: "Validité devis",
        modules: ["devis"],
      }),
      acceptedAt: field(input.quote?.acceptedAt ?? null, {
        source: "commercial_quote",
        sourceId: input.quote?.id ?? null,
        label: "Date d’acceptation",
        modules: ["devis"],
      }),
      paymentTerms: field(input.quote?.paymentTerms ?? null, {
        source: "commercial_quote",
        sourceId: input.quote?.id ?? null,
        label: "Conditions de paiement",
        modules: ["devis"],
      }),
    },
    issues: input.issues,
    commercialClientSuggestions: input.commercialClientSuggestions ?? [],
    chatgptSlice: {
      confirmed: {},
      missing: [],
      hypotheses: [],
      conflicts: [],
      references: {},
    },
  };

  card.chatgptSlice = buildChatgptIdentitySlice(card);
  return card;
}

export type OrphanVisitSuggestionDto = {
  id: string;
  subject: string | null;
  clientName: string | null;
  siteAddress: string | null;
  status: string;
  scheduledAt: string | null;
  clientNeed: string | null;
  commercialQuoteId: string | null;
  attachmentState: "ORPHELINE";
  matchScore?: number;
  matchConfidence?: string;
  matchReasons?: string[];
  matchContradictions?: string[];
};

/**
 * Tranche identité pour contextes ChatGPT — sans coordonnées inutiles.
 * Ne permet pas de modifier l’identité : lecture seule pour le prompt.
 */
export function toChatgptIdentityPayload(
  card: ProjectIdentityCard,
  opts?: { includePersonalContacts?: boolean },
): {
  type: "bework_project_identity_v1";
  confirmed: Record<string, unknown>;
  missing: string[];
  hypotheses: string[];
  conflicts: Array<{ code: string; summary: string }>;
  references: Record<string, string | number | null>;
  note: string;
} {
  const slice = card.chatgptSlice;
  const confirmed = { ...slice.confirmed };
  if (opts?.includePersonalContacts) {
    const contact = card.parties.find((p) => p.role === "SITE_CONTACT");
    if (contact?.phone) confirmed.site_contact_phone = contact.phone;
  }
  return {
    type: "bework_project_identity_v1",
    confirmed,
    missing: slice.missing,
    hypotheses: slice.hypotheses,
    conflicts: slice.conflicts,
    references: slice.references,
    note: "Identité en lecture seule — une réponse ChatGPT ne doit pas modifier client, adresses contractuelles ni rattachements.",
  };
}

export function buildChatgptIdentitySlice(
  card: ProjectIdentityCard,
): ProjectIdentityCard["chatgptSlice"] {
  const confirmed: Record<string, unknown> = {};
  const missing: string[] = [];
  const hypotheses: string[] = [];

  const push = (
    key: string,
    f: IdentityField<unknown>,
    includeValue = true,
  ) => {
    if (f.status === "MISSING") {
      missing.push(f.label);
      return;
    }
    if (f.status === "HYPOTHESIS") {
      hypotheses.push(f.label);
    }
    if (includeValue && f.status === "CONFIRMED") {
      confirmed[key] = f.value;
    }
  };

  push("project_id", card.identification.projectId);
  push("title", card.identification.title);
  push("site_address", card.localization.siteAddress);
  push("site_city", card.localization.siteCity);
  push("responsable", card.responsibilities.principal);
  push("visit_id", card.documents.visitId);
  push("study_id", card.documents.studyId);
  push("study_version", card.documents.studyVersion);
  push("quote_id", card.documents.quoteId);
  push("plan_id", card.documents.planId);

  const client = card.parties.find((p) => p.role === "CLIENT_REF");
  if (client?.displayName && client.status === "CONFIRMED") {
    confirmed.client_ref = client.displayName;
  } else {
    missing.push("Client de référence");
  }

  return {
    confirmed,
    missing,
    hypotheses,
    conflicts: card.issues
      .filter((i) => i.severity === "A_VERIFIER" || i.severity === "BLOQUANT")
      .map((i) => ({ code: i.code, summary: i.title })),
    references: {
      project_id: card.identification.projectId.value,
      visit_id: card.documents.visitId.value,
      study_id: card.documents.studyId.value,
      study_version: card.documents.studyVersion.value,
      quote_id: card.documents.quoteId.value,
      plan_id: card.documents.planId.value,
      plan_revision: card.documents.planRevision.value,
      follow_up_id: card.documents.followUpId.value,
    },
  };
}
