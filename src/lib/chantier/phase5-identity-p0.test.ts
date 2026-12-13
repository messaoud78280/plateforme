/**
 * Phase 5 — identité chantier + cohérence + périmètre patch.
 * npm run test:phase5-identity-p0
 */
import assert from "node:assert/strict";
import {
  buildProjectIdentityCard,
  toChatgptIdentityPayload,
  type BuildProjectIdentityInput,
} from "@/lib/chantier/project-identity";
import { diagnoseProjectIdentityCoherence } from "@/lib/chantier/project-identity-coherence";
import {
  resolveProjectVisit,
  resolveProjectQuote,
  suggestOrphanVisitsForProject,
  type PreparationQuote,
  type PreparationVisit,
} from "@/lib/chantier/preparation-inputs";
import {
  assertOrphanVisitQuoteForProject,
  assertSameProject,
} from "@/lib/chantier/project-binding";
import {
  collectAllowedTargetIdsFromSubgraph,
  subgraphHasScopedEntities,
} from "@/lib/bework-patch/allowed-targets";
import { emptySubgraph } from "@/lib/bework-patch/impact/types";
import { validatePatchContext } from "@/lib/bework-patch/validate-context";
import { parseBeworkPatch } from "@/lib/bework-patch/parse";

const results: Array<{ id: string; title: string; status: "PASS" | "FAIL"; detail?: string }> = [];

function record(id: string, title: string, fn: () => void) {
  try {
    fn();
    results.push({ id, title, status: "PASS" });
    console.log(`PASS ${id} — ${title}`);
  } catch (e) {
    results.push({
      id,
      title,
      status: "FAIL",
      detail: e instanceof Error ? e.message : String(e),
    });
    console.error(`FAIL ${id} — ${title}`);
  }
}

function baseIdentity(
  overrides: Partial<BuildProjectIdentityInput> = {},
): BuildProjectIdentityInput {
  return {
    project: {
      id: "proj-a",
      title: "Rénovation cuisine",
      description: "Cuisine complète",
      status: "EN_COURS",
      chantierStatus: "ETUDE",
      siteAddress: "12 rue Victor Hugo",
      siteCity: "Paris",
      internalManager: "Alice Conducteur",
      signedQuoteAmount: null,
      organizationId: "org-a",
      clientId: "user-portal",
    },
    displayTitle: "Rénovation cuisine",
    readableRef: "BW-PROJA",
    clientUser: {
      id: "user-portal",
      name: "Jean Dupont",
      company: null,
      email: "j@example.com",
      phone: "0600000000",
      personType: "CLIENT",
    },
    clientExternalOrg: {
      id: "ext-1",
      name: "Dupont Habitat",
      tradeName: "Dupont Habitat",
    },
    assignedTo: { id: "u-alice", name: "Alice Conducteur" },
    scopes: [{ id: "sc1", code: "CUIS", name: "Cuisine" }],
    crafts: ["Cuisine"],
    visit: {
      id: "v1",
      subject: "Visite cuisine",
      clientName: "Dupont Habitat",
      siteAddress: "12 rue Victor Hugo",
      contactName: "Marie Sur place",
      contactPhone: "0611111111",
      status: "DONE",
    },
    orphanVisitCount: 0,
    linkedVisitCount: 1,
    study: { id: "study-1", version: 3, title: "Métré cuisine" },
    quote: {
      id: "q1",
      status: "DRAFT",
      subject: "Devis cuisine",
      totalHt: 12000,
      totalTtc: 14400,
      validUntil: null,
      acceptedAt: null,
      clientNameSnapshot: "Dupont Habitat",
      siteAddressSnapshot: "12 rue Victor Hugo",
      paymentTerms: "30% à la commande",
      clientExternalOrgId: "ext-1",
    },
    ambiguousQuotes: false,
    plan: { id: "plan-1", revision: 2, status: "CURRENT" },
    followUp: {
      id: "fu-1",
      title: "Suivi",
      clientName: "Dupont Habitat",
      prepSchedulePlanId: "plan-1",
    },
    followUpPlanIsCurrent: true,
    issues: [],
    ...overrides,
  };
}

// 1 — Client unique plusieurs chantiers
record("P5-01", "Client unique avec plusieurs chantiers", () => {
  const a = buildProjectIdentityCard(baseIdentity({ project: { ...baseIdentity().project, id: "proj-a" } }));
  const b = buildProjectIdentityCard(
    baseIdentity({
      project: {
        ...baseIdentity().project,
        id: "proj-b",
        title: "Salle de bains",
        siteAddress: "Autre rue",
      },
      displayTitle: "Salle de bains",
    }),
  );
  assert.notEqual(a.identification.projectId.value, b.identification.projectId.value);
  assert.equal(
    a.parties.find((p) => p.role === "CLIENT_REF")?.displayName,
    b.parties.find((p) => p.role === "CLIENT_REF")?.displayName,
  );
});

// 2 — Même adresse
record("P5-02", "Plusieurs chantiers à la même adresse", () => {
  const visits: PreparationVisit[] = [
    {
      id: "v-orphan",
      status: "IN_PROGRESS",
      projectId: null,
      commercialQuoteId: null,
      siteAddress: "12 rue Victor Hugo 75001 Paris",
      subject: "Rénovation",
      clientNeed: null,
    },
  ];
  assert.equal(
    resolveProjectVisit({
      projectId: "proj-x",
      siteAddress: "12 rue Victor Hugo 75001 Paris",
      siteCity: "Paris",
      title: "Rénovation",
      quotes: [],
      visits,
    }),
    null,
  );
  assert.ok(
    suggestOrphanVisitsForProject({
      projectId: "proj-x",
      siteAddress: "12 rue Victor Hugo 75001 Paris",
      siteCity: "Paris",
      title: "Rénovation",
      quotes: [],
      visits,
    }).length >= 1,
  );
});

// 3 — Client ≠ propriétaire (rôles distincts autorisés)
record("P5-03", "Client différent du propriétaire (rôles)", () => {
  const card = buildProjectIdentityCard(baseIdentity());
  const portal = card.parties.find((p) => p.role === "PORTAL_USER");
  const client = card.parties.find((p) => p.role === "CLIENT_REF");
  assert.ok(portal?.mayDifferFromClientRef);
  assert.ok(client);
  assert.notEqual(portal?.role, client?.role);
});

// 4 — Payeur / donneur d’ordre : pas de fusion auto (manquant documenté)
record("P5-04", "Payeur distinct — pas inventé", () => {
  const card = buildProjectIdentityCard(baseIdentity());
  assert.equal(
    card.parties.some((p) => p.role === "PAYER"),
    false,
  );
  assert.equal(card.localization.billingAddress.status, "MISSING");
});

// 5 — Adresse facturation différente (champ manquant ≠ conflit)
record("P5-05", "Adresse de facturation différente / manquante", () => {
  const issues = diagnoseProjectIdentityCoherence({
    projectId: "proj-a",
    clientLabel: "Dupont",
    responsibleLabel: "Alice",
    siteAddress: "12 rue A",
    siteCity: "Paris",
    visit: null,
    linkedVisitCount: 0,
    orphanSuggestionsCount: 0,
    quote: null,
    ambiguousQuotes: false,
    followUp: null,
    followUpPlanIsCurrent: null,
    studyVersion: null,
    planStudyVersionAtGeneration: null,
  });
  assert.ok(!issues.some((i) => i.code === "ADDRESS_BILLING_CONFLICT"));
});

// 6 — Responsable absent
record("P5-06", "Responsable absent", () => {
  const issues = diagnoseProjectIdentityCoherence({
    projectId: "p",
    clientLabel: "C",
    responsibleLabel: null,
    siteAddress: "a",
    siteCity: "b",
    visit: null,
    linkedVisitCount: 0,
    orphanSuggestionsCount: 0,
    quote: null,
    ambiguousQuotes: false,
    followUp: null,
    followUpPlanIsCurrent: null,
    studyVersion: null,
    planStudyVersionAtGeneration: null,
  });
  assert.ok(issues.some((i) => i.code === "RESPONSIBLE_MISSING"));
});

// 7 — Visite orpheline proposée
record("P5-07", "Visite orpheline proposée", () => {
  const issues = diagnoseProjectIdentityCoherence({
    projectId: "p",
    clientLabel: "C",
    responsibleLabel: "R",
    siteAddress: "a",
    siteCity: "b",
    visit: null,
    linkedVisitCount: 0,
    orphanSuggestionsCount: 2,
    quote: null,
    ambiguousQuotes: false,
    followUp: null,
    followUpPlanIsCurrent: null,
    studyVersion: null,
    planStudyVersionAtGeneration: null,
  });
  const hit = issues.find((i) => i.code === "VISIT_UNLINKED");
  assert.equal(hit?.severity, "A_VERIFIER");
});

// 8 — Visite déjà rattachée ailleurs
record("P5-08", "Visite déjà rattachée à un autre dossier", () => {
  const r = assertOrphanVisitQuoteForProject({
    visitProjectId: "proj-other",
    visitCommercialQuoteId: null,
    targetProjectId: "proj-a",
    quoteProjectId: null,
  });
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.code, "PROJECT_MISMATCH");
});

// 9 — Plusieurs devis sans référence
record("P5-09", "Plusieurs devis sans référence sélectionnée", () => {
  const quotes: PreparationQuote[] = [
    {
      id: "q1",
      status: "DRAFT",
      isDemonstration: false,
      projectId: "p",
      sourcePrepStudyId: null,
      subject: "A",
    },
    {
      id: "q2",
      status: "DRAFT",
      isDemonstration: false,
      projectId: "p",
      sourcePrepStudyId: null,
      subject: "B",
    },
  ];
  assert.equal(
    resolveProjectQuote({
      quotes,
      scopes: [{ id: "s", referenceStudyId: null, referenceQuoteId: null }],
    }),
    null,
  );
  const issues = diagnoseProjectIdentityCoherence({
    projectId: "p",
    clientLabel: "C",
    responsibleLabel: "R",
    siteAddress: "a",
    siteCity: "b",
    visit: null,
    linkedVisitCount: 0,
    orphanSuggestionsCount: 0,
    quote: null,
    ambiguousQuotes: true,
    followUp: null,
    followUpPlanIsCurrent: null,
    studyVersion: null,
    planStudyVersionAtGeneration: null,
  });
  assert.ok(issues.some((i) => i.code === "QUOTE_AMBIGUOUS"));
});

// 10 — Devis expiré
record("P5-10", "Devis expiré", () => {
  const issues = diagnoseProjectIdentityCoherence({
    projectId: "p",
    clientLabel: "C",
    responsibleLabel: "R",
    siteAddress: "a",
    siteCity: "b",
    visit: null,
    linkedVisitCount: 0,
    orphanSuggestionsCount: 0,
    quote: {
      id: "q",
      status: "SENT",
      clientNameSnapshot: "C",
      siteAddressSnapshot: "a",
      validUntil: "2020-01-01T00:00:00.000Z",
      projectId: "p",
    },
    ambiguousQuotes: false,
    followUp: null,
    followUpPlanIsCurrent: null,
    studyVersion: null,
    planStudyVersionAtGeneration: null,
  });
  assert.ok(issues.some((i) => i.code === "QUOTE_EXPIRED"));
});

// 11 — Client modifié après acceptation → bloquant écrasement
record("P5-11", "Modification client après acceptation devis", () => {
  const issues = diagnoseProjectIdentityCoherence({
    projectId: "p",
    clientLabel: "Nouveau Client SA",
    responsibleLabel: "R",
    siteAddress: "a",
    siteCity: "b",
    visit: null,
    linkedVisitCount: 0,
    orphanSuggestionsCount: 0,
    quote: {
      id: "q",
      status: "ACCEPTED",
      clientNameSnapshot: "Ancien Client",
      siteAddressSnapshot: "a",
      validUntil: null,
      projectId: "p",
    },
    ambiguousQuotes: false,
    followUp: null,
    followUpPlanIsCurrent: null,
    studyVersion: null,
    planStudyVersionAtGeneration: null,
  });
  const hit = issues.find((i) => i.code === "CLIENT_QUOTE_DIVERGENCE");
  assert.equal(hit?.severity, "BLOQUANT");
  assert.equal(hit?.blocksAction, "quote_identity_overwrite");
});

// 12 — Conservation historiques (snapshot HISTORICAL)
record("P5-12", "Conservation des coordonnées historiques", () => {
  const card = buildProjectIdentityCard(
    baseIdentity({
      quote: {
        ...baseIdentity().quote!,
        status: "ACCEPTED",
        clientNameSnapshot: "Ancien destinataire",
      },
    }),
  );
  const recip = card.parties.find((p) => p.role === "QUOTE_RECIPIENT");
  assert.equal(recip?.status, "HISTORICAL");
});

// 13 — Suivi sur ancienne révision
record("P5-13", "Fiche de suivi sur ancienne révision", () => {
  const issues = diagnoseProjectIdentityCoherence({
    projectId: "p",
    clientLabel: "C",
    responsibleLabel: "R",
    siteAddress: "a",
    siteCity: "b",
    visit: null,
    linkedVisitCount: 0,
    orphanSuggestionsCount: 0,
    quote: null,
    ambiguousQuotes: false,
    followUp: { id: "fu", prepSchedulePlanId: "old-plan", clientName: null },
    followUpPlanIsCurrent: false,
    studyVersion: 4,
    planStudyVersionAtGeneration: 1,
  });
  assert.ok(issues.some((i) => i.code === "FOLLOW_UP_STALE_PLAN"));
});

// 14 — Nouveau chantier vierge
record("P5-14", "Nouveau chantier sans informations héritées", () => {
  const card = buildProjectIdentityCard(
    baseIdentity({
      visit: null,
      study: null,
      quote: null,
      plan: null,
      followUp: null,
      linkedVisitCount: 0,
      orphanVisitCount: 0,
      scopes: [],
      crafts: [],
    }),
  );
  assert.equal(card.documents.visitId.value, null);
  assert.equal(card.documents.quoteId.value, null);
  assert.equal(card.documents.studyId.value, null);
});

// 15 — Contexte ChatGPT avec conflit
record("P5-15", "Contexte ChatGPT avec conflit d’identité", () => {
  const issues = diagnoseProjectIdentityCoherence({
    projectId: "p",
    clientLabel: "Chantier Client",
    responsibleLabel: "R",
    siteAddress: "a",
    siteCity: "b",
    visit: {
      id: "v",
      clientName: "Autre Société",
      siteAddress: "a",
      projectId: "p",
    },
    linkedVisitCount: 1,
    orphanSuggestionsCount: 0,
    quote: null,
    ambiguousQuotes: false,
    followUp: null,
    followUpPlanIsCurrent: null,
    studyVersion: null,
    planStudyVersionAtGeneration: null,
  });
  const card = buildProjectIdentityCard(baseIdentity({ issues }));
  const payload = toChatgptIdentityPayload(card);
  assert.equal(payload.type, "bework_project_identity_v1");
  assert.ok(payload.conflicts.length >= 1);
  assert.match(payload.note, /ne doit pas modifier/i);
});

// 16 — Périmètre autorisé absent / obsolète
record("P5-16", "Périmètre autorisé absent ou devenu obsolète", () => {
  const empty = emptySubgraph("proj-a");
  assert.equal(subgraphHasScopedEntities(empty), false);

  const g = emptySubgraph("proj-a");
  g.study = {
    id: "study-1",
    title: "M",
    version: 1,
    params: [],
    lines: [{ id: "line-1", code: "A", designation: "x", unit: "m", formula: null, declaredQuantity: 1, role: "WORK" }],
  };
  assert.equal(subgraphHasScopedEntities(g), true);
  const allowed = collectAllowedTargetIdsFromSubgraph(g);
  assert.ok(allowed.includes("line-1"));

  const raw = {
    type: "bework_patch_v1",
    schema_version: 1,
    patch_id: "p5-scope",
    origin: {
      section: "TAKEOFF",
      project_id: "proj-a",
      entity_id: "study-1",
      base_version: 1,
    },
    change_intent: "TECHNICAL_CORRECTION",
    reason: "x",
    operations: [
      {
        op: "update_line",
        target: {
          entity_type: "PREP_LINE",
          study_id: "study-1",
          line_id: "line-foreign",
          line_code: "Z",
        },
        changes: { designation: "Intrus" },
      },
    ],
  };
  const parsed = parseBeworkPatch(raw);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  const v = validatePatchContext(parsed.patch, {
    organizationId: "org",
    projectId: "proj-a",
    currentVersion: 1,
    allowedTargetIds: allowed,
  });
  assert.equal(v.ok, false);
});

// 17 — Cas fictif type incohérences MOREL
record("P5-17", "Cas fictif reproduisant incohérences type MOREL", () => {
  const issues = diagnoseProjectIdentityCoherence({
    projectId: "proj-demo",
    clientLabel: "Client A",
    responsibleLabel: null,
    siteAddress: "3 rue de la Liberté",
    siteCity: "Guyancourt",
    visit: null,
    linkedVisitCount: 0,
    orphanSuggestionsCount: 3,
    quote: {
      id: "q-demo",
      status: "DRAFT",
      clientNameSnapshot: "Client B",
      siteAddressSnapshot: "autre adresse",
      validUntil: null,
      projectId: "proj-demo",
    },
    ambiguousQuotes: true,
    followUp: { id: "fu", prepSchedulePlanId: "old", clientName: "X" },
    followUpPlanIsCurrent: false,
    studyVersion: 4,
    planStudyVersionAtGeneration: 1,
  });
  assert.ok(issues.some((i) => i.code === "RESPONSIBLE_MISSING"));
  assert.ok(issues.some((i) => i.code === "VISIT_UNLINKED"));
  assert.ok(issues.some((i) => i.code === "QUOTE_AMBIGUOUS"));
  assert.ok(issues.some((i) => i.code === "CLIENT_QUOTE_DIVERGENCE"));
  assert.ok(issues.some((i) => i.code === "FOLLOW_UP_STALE_PLAN"));
  // Consultation jamais bloquée globalement
  assert.ok(issues.every((i) => i.blocksAction !== "view_project"));
});

// Garde commercialQuoteId orphelin ambigu
record("P5-QUOTE-LINK", "commercialQuoteId orphelin vérifié", () => {
  const bad = assertOrphanVisitQuoteForProject({
    visitProjectId: null,
    visitCommercialQuoteId: "q-other",
    targetProjectId: "proj-a",
    quoteProjectId: "proj-b",
  });
  assert.equal(bad.ok, false);

  const visits: PreparationVisit[] = [
    {
      id: "v",
      status: "DONE",
      projectId: null,
      commercialQuoteId: "q-foreign",
      siteAddress: null,
      subject: null,
      clientNeed: null,
    },
  ];
  const quotes: PreparationQuote[] = [
    {
      id: "q-foreign",
      status: "DRAFT",
      isDemonstration: false,
      projectId: "proj-other",
      sourcePrepStudyId: null,
      subject: "x",
    },
  ];
  assert.equal(
    resolveProjectVisit({
      projectId: "proj-a",
      quotes,
      visits,
    }),
    null,
  );
});

record("P5-STANDALONE", "VISIT autonome toujours possible", () => {
  assert.equal(
    assertSameProject({
      openProjectId: null,
      candidateProjectId: null,
      allowBothMissing: true,
    }).ok,
    true,
  );
});

const failed = results.filter((r) => r.status === "FAIL");
console.log(`\n${results.length - failed.length}/${results.length} PASS`);
if (failed.length) {
  for (const f of failed) console.error(f);
  process.exitCode = 1;
} else {
  console.log("phase5-identity-p0.test.ts ok");
}
