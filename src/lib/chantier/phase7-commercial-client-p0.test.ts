/**
 * Phase 7 — identité client Option B + suggestions orphelines + typologie.
 * Données fictives isolées. Aucune écriture DB / prod.
 * Exécution : npm run test:phase7-commercial-client-p0
 */
import assert from "node:assert/strict";
import {
  CLIENT_A_RENSEIGNER,
  resolveCommercialClient,
} from "@/lib/chantier/commercial-client";
import {
  detectBuildingTypology,
  scoreOrphanVisitMatch,
} from "@/lib/chantier/orphan-visit-matching";
import { buildProjectPresentation } from "@/lib/chantier/party-labels";
import { buildProjectIdentityCard } from "@/lib/chantier/project-identity";
import { diagnoseProjectIdentityCoherence } from "@/lib/chantier/project-identity-coherence";
import { suggestOrphanVisitsForProject } from "@/lib/chantier/preparation-inputs";

const results: Array<{ id: string; title: string; status: "PASS" | "FAIL"; detail?: string }> =
  [];

function record(id: string, title: string, fn: () => void) {
  try {
    fn();
    results.push({ id, title, status: "PASS" });
    console.log(`PASS ${id} — ${title}`);
  } catch (e) {
    const detail = e instanceof Error ? e.message : String(e);
    results.push({ id, title, status: "FAIL", detail });
    console.error(`FAIL ${id} — ${title}: ${detail}`);
  }
}

const orgA = "org-a";
const orgB = "org-b";
const clientMorel = {
  id: "ext-morel",
  name: "MOREL SARL",
  tradeName: "MOREL",
  type: "CLIENT_EXT",
};
const clientUrbanAm = {
  id: "ext-urban-am",
  name: "URBAN AMÉNAGEMENTS",
  tradeName: "URBAN AMÉNAGEMENTS",
  type: "CLIENT_EXT",
};

// ─── P7-01 Deux chantiers du même client ───
record("P7-01", "Deux chantiers du même client commercial", () => {
  const a = resolveCommercialClient({ clientExternalOrg: clientMorel });
  const b = resolveCommercialClient({ clientExternalOrg: clientMorel });
  assert.equal(a.externalOrgId, b.externalOrgId);
  assert.equal(a.status, "LINKED");
  assert.equal(a.label, "MOREL");
});

// ─── P7-02 Deux clients même nom ───
record("P7-02", "Deux clients portant le même nom — IDs distincts", () => {
  const c1 = { id: "ext-dupont-1", name: "Dupont", type: "CLIENT_EXT" };
  const c2 = { id: "ext-dupont-2", name: "Dupont", type: "CLIENT_EXT" };
  const r1 = resolveCommercialClient({ clientExternalOrg: c1 });
  const r2 = resolveCommercialClient({ clientExternalOrg: c2 });
  assert.equal(r1.label, r2.label);
  assert.notEqual(r1.externalOrgId, r2.externalOrgId);
});

// ─── P7-03 Adresses proches ───
record("P7-03", "Deux adresses proches — score réduit, pas HIGH sans n°", () => {
  const match = scoreOrphanVisitMatch({
    project: {
      id: "p1",
      title: "Rénovation",
      siteAddress: "12 rue Victor Hugo 75001 Paris",
      siteCity: "Paris",
      organizationId: orgA,
    },
    visit: {
      id: "v1",
      organizationId: orgA,
      siteAddress: "14 rue Victor Hugo 75001 Paris",
      subject: "Rénovation cuisine",
      clientNeed: null,
      clientName: null,
    },
  });
  assert.ok(match.score < 25);
  assert.notEqual(match.confidence, "HIGH");
  assert.ok(match.reasons.some((r) => r.code === "ADDRESS_POSTAL_STREET"));
});

// ─── P7-04 Même rue deux communes ───
record("P7-04", "Même rue dans deux communes — contradiction CP", () => {
  const match = scoreOrphanVisitMatch({
    project: {
      id: "p1",
      title: "Appartement T3",
      siteAddress: "5 rue des Lilas 78280 Guyancourt",
      siteCity: "Guyancourt",
      organizationId: orgA,
    },
    visit: {
      id: "v1",
      organizationId: orgA,
      siteAddress: "5 rue des Lilas 78180 Montigny-le-Bretonneux",
      subject: "Visite appartement",
      clientNeed: null,
      clientName: null,
    },
  });
  assert.equal(match.suggestable, false);
  assert.ok(match.contradictions.some((c) => c.code === "POSTAL_MISMATCH"));
});

// ─── P7-05 Appartement vs maison ───
record("P7-05", "Appartement T3 vs maison R+1 — contradiction typologie", () => {
  assert.equal(detectBuildingTypology("appartement T3 Guyancourt"), "APPARTEMENT");
  assert.equal(
    detectBuildingTypology("Construction maison R+1 de 120 m²"),
    "MAISON",
  );
  const match = scoreOrphanVisitMatch({
    project: {
      id: "p-t3",
      title: "Rénovation électrique appartement T3 — MOREL",
      siteAddress: "10 avenue X 78280 Guyancourt",
      siteCity: "Guyancourt",
      organizationId: orgA,
    },
    visit: {
      id: "v-maison",
      organizationId: orgA,
      siteAddress: "20 chemin Y 78180 Montigny-le-Bretonneux",
      subject: "Construction maison R+1 120 m²",
      clientNeed: "Maison individuelle",
      clientName: "Marc MOREL",
    },
  });
  assert.equal(match.suggestable, false);
  assert.ok(match.contradictions.some((c) => c.code === "TYPOLOGY_MISMATCH"));
});

// ─── P7-06 Chantier sans client ───
record("P7-06", "Chantier sans client commercial", () => {
  const r = resolveCommercialClient({
    clientExternalOrg: null,
    portalUser: {
      name: "Créateur Interne",
      company: "URBAN AMÉNAGEMENTS",
      personType: "INTERNAL",
      role: "MANAGER",
    },
    hostOrganizationName: "URBAN AMÉNAGEMENTS",
  });
  assert.equal(r.status, "MISSING");
  assert.equal(r.label, null);
  assert.equal(r.displayLabel, CLIENT_A_RENSEIGNER);

  const issues = diagnoseProjectIdentityCoherence({
    projectId: "p-empty",
    clientLabel: null,
    responsibleLabel: "Conducteur",
    siteAddress: "1 rue Test",
    siteCity: "Paris",
    projectTitle: "Chantier sans client",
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
  assert.ok(issues.some((i) => i.code === "CLIENT_MISSING"));
  assert.ok(issues.some((i) => i.title === CLIENT_A_RENSEIGNER));
});

// ─── P7-07 Créateur interne ≠ client ───
record("P7-07", "Créateur interne différent du client commercial", () => {
  const presented = buildProjectPresentation({
    title: "Rénovation électrique appartement T3",
    client: {
      name: "Agent BeWork",
      company: "URBAN AMÉNAGEMENTS",
      personType: "INTERNAL",
      role: "MANAGER",
      accessStatus: "ACTIVE",
    },
    assignedTo: { name: "Conducteur X", personType: "INTERNAL", role: "AGENT" },
    hostOrganizationName: "URBAN AMÉNAGEMENTS",
    clientExternalOrg: clientMorel,
  });
  assert.equal(presented.clientLabel, "MOREL");
  assert.notEqual(presented.clientLabel, "URBAN AMÉNAGEMENTS");
  assert.equal(presented.responsibleLabel, "Conducteur X");
});

// ─── P7-08 Destinataire devis ≠ client ───
record("P7-08", "Destinataire de devis différent du client", () => {
  const card = buildProjectIdentityCard({
    project: {
      id: "p1",
      title: "Chantier T3",
      description: null,
      status: "EN_COURS",
      chantierStatus: "ETUDE",
      siteAddress: "addr",
      siteCity: "Guyancourt",
      internalManager: null,
      signedQuoteAmount: null,
      organizationId: orgA,
      clientId: "user-portal",
    },
    displayTitle: "Chantier T3",
    readableRef: "BW-1",
    clientUser: {
      id: "user-portal",
      name: "Portal",
      company: "URBAN AMÉNAGEMENTS",
      email: null,
      phone: null,
      personType: "INTERNAL",
    },
    clientExternalOrg: clientMorel,
    assignedTo: null,
    scopes: [],
    crafts: [],
    visit: null,
    orphanVisitCount: 0,
    linkedVisitCount: 0,
    study: null,
    quote: {
      id: "q1",
      status: "SENT",
      subject: "Devis",
      totalHt: 9728,
      totalTtc: null,
      validUntil: null,
      acceptedAt: null,
      clientNameSnapshot: "MARTIN CAMILLE",
      siteAddressSnapshot: null,
      paymentTerms: null,
      clientExternalOrgId: null,
    },
    ambiguousQuotes: false,
    plan: null,
    followUp: null,
    followUpPlanIsCurrent: null,
    issues: [],
  });
  const clientRef = card.parties.find((p) => p.role === "CLIENT_REF");
  const recipient = card.parties.find((p) => p.role === "QUOTE_RECIPIENT");
  assert.equal(clientRef?.displayName, "MOREL");
  assert.equal(recipient?.displayName, "MARTIN CAMILLE");
  assert.equal(recipient?.mayDifferFromClientRef, true);
});

// ─── P7-09 Entreprise différente ───
record("P7-09", "Visite autre entreprise — suggestion interdite", () => {
  const match = scoreOrphanVisitMatch({
    project: {
      id: "p1",
      title: "Travaux",
      siteAddress: "12 rue Victor Hugo 75001 Paris",
      siteCity: "Paris",
      organizationId: orgA,
    },
    visit: {
      id: "v-b",
      organizationId: orgB,
      siteAddress: "12 rue Victor Hugo 75001 Paris",
      subject: "Même adresse",
      clientNeed: null,
      clientName: null,
    },
  });
  assert.equal(match.suggestable, false);
  assert.ok(match.contradictions.some((c) => c.code === "CROSS_ORG"));
});

// ─── P7-10 Fiche suivi mal intitulée ───
record("P7-10", "Ancienne fiche de suivi mal intitulée — alerte typologie", () => {
  const issues = diagnoseProjectIdentityCoherence({
    projectId: "p-t3",
    clientLabel: "MOREL",
    responsibleLabel: "Conducteur",
    siteAddress: "Guyancourt",
    siteCity: "Guyancourt",
    projectTitle: "Rénovation électrique appartement T3 — MOREL",
    visit: null,
    linkedVisitCount: 0,
    orphanSuggestionsCount: 0,
    quote: null,
    ambiguousQuotes: false,
    followUp: {
      id: "cmulo7uc8007712tj69fhit7c",
      title: "Construction maison R+1 de 120 m²",
      prepSchedulePlanId: null,
      clientName: "URBAN AMÉNAGEMENTS",
    },
    followUpPlanIsCurrent: null,
    studyVersion: null,
    planStudyVersionAtGeneration: null,
  });
  assert.ok(issues.some((i) => i.code === "FOLLOW_UP_TITLE_TYPOLOGY_MISMATCH"));
});

// ─── P7-11 Suggestions contradictoires filtrées ───
record("P7-11", "Suggestions contradictoires non présentées comme fiables", () => {
  const suggestions = suggestOrphanVisitsForProject({
    projectId: "p-t3",
    organizationId: orgA,
    siteAddress: "10 avenue X 78280 Guyancourt",
    siteCity: "Guyancourt",
    title: "Rénovation électrique appartement T3",
    projectClientLabel: null,
    quotes: [],
    visits: [
      {
        id: "v-cross",
        status: "DONE",
        projectId: null,
        commercialQuoteId: null,
        organizationId: orgA,
        siteAddress: "20 chemin Y 78180 Montigny-le-Bretonneux",
        subject: "Construction maison R+1",
        clientNeed: "Maison individuelle 120 m²",
        clientName: "Marc MOREL",
      },
      {
        id: "v-trade-only",
        status: "DONE",
        projectId: null,
        commercialQuoteId: null,
        organizationId: orgA,
        siteAddress: null,
        subject: "Électricité",
        clientNeed: "Rénovation électrique",
        clientName: null,
      },
    ],
  });
  assert.equal(suggestions.length, 0);
});

// ─── P7-12 Snapshots commerciaux conservés (lecture) ───
record("P7-12", "Conservation des snapshots commerciaux (carte identité)", () => {
  const card = buildProjectIdentityCard({
    project: {
      id: "p1",
      title: "Chantier",
      description: null,
      status: "EN_COURS",
      chantierStatus: "EN_COURS",
      siteAddress: null,
      siteCity: null,
      internalManager: null,
      signedQuoteAmount: 9728,
      organizationId: orgA,
      clientId: "u1",
    },
    displayTitle: "Chantier",
    readableRef: "BW",
    clientUser: null,
    clientExternalOrg: null,
    assignedTo: null,
    scopes: [],
    crafts: [],
    visit: null,
    orphanVisitCount: 0,
    linkedVisitCount: 0,
    study: null,
    quote: {
      id: "q-hist",
      status: "ACCEPTED",
      subject: "Devis historique",
      totalHt: 9728,
      totalTtc: 11673.6,
      validUntil: null,
      acceptedAt: "2025-01-01T00:00:00.000Z",
      clientNameSnapshot: "MARTIN CAMILLE",
      siteAddressSnapshot: "Guyancourt",
      paymentTerms: "30 jours",
      clientExternalOrgId: null,
    },
    ambiguousQuotes: false,
    plan: null,
    followUp: null,
    followUpPlanIsCurrent: null,
    issues: [],
  });
  assert.equal(card.commercial.quoteAmountHt.value, 9728);
  assert.equal(
    card.parties.find((p) => p.role === "QUOTE_RECIPIENT")?.displayName,
    "MARTIN CAMILLE",
  );
  assert.equal(card.parties.find((p) => p.role === "CLIENT_REF")?.status, "MISSING");
});

// ─── P7-13 Dossiers historiques sans FK ───
record("P7-13", "Dossiers historiques sans clientExternalOrgId", () => {
  const r = resolveCommercialClient({
    clientExternalOrg: null,
    linkedExternalOrgId: null,
    quoteSuggestions: [
      {
        id: "q1",
        clientNameSnapshot: "MARTIN CAMILLE",
        status: "SENT",
      },
    ],
  });
  assert.equal(r.status, "MISSING");
  assert.equal(r.displayLabel, CLIENT_A_RENSEIGNER);
  assert.equal(r.suggestions.length, 1);
  assert.equal(r.suggestions[0]?.provenance, "QUOTE");
  assert.equal(r.suggestions[0]?.label, "MARTIN CAMILLE");
});

// ─── P7-14 Org hôte jamais client auto ───
record("P7-14", "Entreprise interne jamais client commercial automatique", () => {
  const r = resolveCommercialClient({
    clientExternalOrg: {
      id: "ext-host",
      name: "URBAN AMÉNAGEMENTS",
      type: "CLIENT_EXT",
    },
    hostOrganizationName: "URBAN AMÉNAGEMENTS",
  });
  // Même nom que l’hôte → refusé comme client lié
  assert.equal(r.status, "MISSING");
});

// ─── P7-15 Client URBAN AM distinct de l’hôte ───
record("P7-15", "Client commercial distinct autorisé même si homonyme contrôlé", () => {
  const presented = buildProjectPresentation({
    title: "Maison R+1",
    client: {
      name: "Staff",
      company: "URBAN AMÉNAGEMENTS",
      personType: "INTERNAL",
      role: "MANAGER",
    },
    assignedTo: null,
    hostOrganizationName: "SETRIM",
    clientExternalOrg: clientUrbanAm,
  });
  assert.equal(presented.clientLabel, "URBAN AMÉNAGEMENTS");
});

// ─── P7-16 Création logique avec client commercial ───
record("P7-16", "Création chantier avec client commercial (résolution)", () => {
  const r = resolveCommercialClient({
    clientExternalOrg: clientMorel,
    portalUser: {
      name: "Compte portail",
      company: "SETRIM",
      personType: "INTERNAL",
      role: "MANAGER",
    },
    hostOrganizationName: "SETRIM",
  });
  assert.equal(r.status, "LINKED");
  assert.equal(r.externalOrgId, "ext-morel");
});

// ─── P7-17 Création sans client commercial ───
record("P7-17", "Création chantier sans client commercial", () => {
  const r = resolveCommercialClient({
    clientExternalOrg: null,
    portalUser: {
      name: "Compte portail",
      personType: "INTERNAL",
      role: "MANAGER",
    },
  });
  assert.equal(r.status, "MISSING");
  assert.equal(r.displayLabel, CLIENT_A_RENSEIGNER);
});

// ─── P7-18 Modification du client (avant/après) ───
record("P7-18", "Modification du rattachement client commercial", () => {
  const before = resolveCommercialClient({ clientExternalOrg: null });
  const after = resolveCommercialClient({ clientExternalOrg: clientMorel });
  assert.equal(before.status, "MISSING");
  assert.equal(after.status, "LINKED");
  assert.equal(after.label, "MOREL");
});

// ─── P7-19 Changement client après devis — snapshot conservé ───
record("P7-19", "Changement client après devis — snapshot historique intact", () => {
  const card = buildProjectIdentityCard({
    project: {
      id: "p1",
      title: "Chantier",
      description: null,
      status: "EN_COURS",
      chantierStatus: "EN_COURS",
      siteAddress: null,
      siteCity: null,
      internalManager: null,
      signedQuoteAmount: null,
      organizationId: orgA,
      clientId: "u1",
    },
    displayTitle: "Chantier",
    readableRef: "BW",
    clientUser: null,
    clientExternalOrg: clientMorel,
    assignedTo: null,
    scopes: [],
    crafts: [],
    visit: null,
    orphanVisitCount: 0,
    linkedVisitCount: 0,
    study: null,
    quote: {
      id: "q-old",
      status: "ACCEPTED",
      subject: "Devis",
      totalHt: 10000,
      totalTtc: 12000,
      validUntil: null,
      acceptedAt: "2025-06-01T00:00:00.000Z",
      clientNameSnapshot: "Ancien Destinataire",
      siteAddressSnapshot: "Adresse snapshot",
      paymentTerms: "30j",
      clientExternalOrgId: "ext-ancien",
    },
    ambiguousQuotes: false,
    plan: null,
    followUp: null,
    followUpPlanIsCurrent: null,
    issues: [],
  });
  assert.equal(card.parties.find((p) => p.role === "CLIENT_REF")?.displayName, "MOREL");
  assert.equal(
    card.parties.find((p) => p.role === "QUOTE_RECIPIENT")?.displayName,
    "Ancien Destinataire",
  );
  assert.equal(card.commercial.quoteAmountHt.value, 10000);
});

// ─── P7-20 Client commercial archivé / type non client ───
record("P7-20", "Org non-client (fournisseur) ne doit pas passer pour client lié côté règles UI", () => {
  // La garde type est appliquée par assertCommercialClientOrg (DB).
  // Ici : un fournisseur ne doit pas être présenté comme client via resolve
  // si on ne le passe pas explicitement — suggestion devis hors host OK.
  const r = resolveCommercialClient({
    clientExternalOrg: null,
    hostOrganizationName: "SETRIM",
    quoteSuggestions: [
      { id: "q1", clientNameSnapshot: "Fournisseur Point P", status: "DRAFT" },
    ],
  });
  assert.equal(r.status, "MISSING");
  assert.ok(r.suggestions.every((s) => s.provenance === "QUOTE"));
});

// ─── P7-21 Factures historiques (snapshot montant / destinataire) ───
record("P7-21", "Conservation lecture facture/devis historique après lien client", () => {
  const presented = buildProjectPresentation({
    title: "Chantier historique",
    client: { name: "Owner", personType: "INTERNAL", role: "MANAGER" },
    assignedTo: null,
    hostOrganizationName: "SETRIM",
    clientExternalOrg: clientMorel,
  });
  assert.equal(presented.clientLabel, "MOREL");
  // Le libellé commercial n’écrase pas un snapshot devis (vérifié P7-19).
});

const failed = results.filter((r) => r.status === "FAIL");
console.log(`\nPhase 7: ${results.length - failed.length}/${results.length} PASS`);
if (failed.length) {
  process.exitCode = 1;
}
