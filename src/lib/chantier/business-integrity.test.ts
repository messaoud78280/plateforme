/**
 * Phase 9.1 / 9.8 — intégrité métier (données fictives, aucun accès DB).
 * node --import tsx src/lib/chantier/business-integrity.test.ts
 */
import assert from "node:assert/strict";
import {
  canConfirmImportAttach,
  compareCommercialClientIdentity,
  compareSiteAddresses,
  evaluateImportAttachIntegrity,
  evaluateProjectBusinessIntegrity,
} from "./business-integrity";
import {
  identifyImpactedDocuments,
  proposeFollowUpReconciliation,
} from "./documentary-impact";
import {
  assertImportIntentBinding,
  QuoteImportBindingError,
  resolveQuoteImportIntent,
} from "@/lib/commercial/chatgpt-bundle/import-binding";
import { isMajorImportIncompatibility } from "./business-integrity";

const orgA = "org-a";
const orgB = "org-b";

function baseTarget(over: Record<string, unknown> = {}) {
  return {
    organizationId: orgA,
    sessionOrganizationId: orgA,
    projectId: "proj-morel-r1",
    clientExternalOrgId: "cli-morel",
    commercialClientName: "Marc MOREL",
    siteAddress: "3 rue de la Liberté, 78280 Guyancourt",
    siteCity: "Guyancourt",
    projectTitle: "Construction d'une maison individuelle R+1 de 120 m² — MOREL",
    ...over,
  };
}

console.log("phase 9 business-integrity");

{
  const r = evaluateProjectBusinessIntegrity({
    organizationId: orgA,
    sessionOrganizationId: orgA,
    projectId: "p1",
    clientExternalOrgId: null,
    commercialClientName: null,
    siteAddress: "3 rue de la Liberté",
    siteCity: "Guyancourt",
    projectTitle: "T3",
  });
  assert.equal(r.overall, "INCOMPLET");
  assert.equal(r.coherent, false);
  assert.ok(r.findings.some((f) => f.code === "CLIENT_EXTERNAL_ORG_MISSING"));
}
console.log("  donnée absente ≠ cohérente: ok");

{
  assert.equal(
    compareCommercialClientIdentity({
      leftName: "MARTIN CAMILLE",
      rightName: "MARTIN CAMILLE",
    }),
    "NAMES_ONLY",
  );
  assert.equal(
    compareCommercialClientIdentity({
      leftClientExternalOrgId: "c1",
      rightClientExternalOrgId: "c2",
      leftName: "MARTIN",
      rightName: "MARTIN",
    }),
    "DIFFERENT_ID",
  );
}
console.log("  identité jamais déduite d’un nom: ok");

{
  assert.equal(
    compareSiteAddresses(
      "3 rue de la Liberté, 78280 Guyancourt",
      "4 rue de la Poissonerie, 78280 Guyancourt",
    ),
    "DIVERGE",
  );
}
console.log("  adresses distinctes: ok");

{
  const d = evaluateImportAttachIntegrity({
    sessionOrganizationId: orgA,
    target: baseTarget(),
    incoming: {
      clientName: "MARTIN CAMILLE",
      siteAddress: "4 rue de la Poissonerie, 78280 Guyancourt",
      title: "Rénovation électrique complète d'un appartement T3 de 65 m²",
    },
  });
  assert.equal(d.report.overall, "INCOMPATIBLE");
  assert.equal(d.requiresHumanConfirmation, true);
  assert.equal(d.majorIncompatibility, true);
  assert.deepEqual(d.recommendedActions, ["CREATE_NEW_PROJECT", "CANCEL"]);
  const denied = canConfirmImportAttach({ decision: d });
  assert.equal(denied.ok, false);
  const stillDenied = canConfirmImportAttach({
    decision: d,
    confirmIncompatibleAttach: true,
    justification: "Dossier de démonstration contrôlé",
  });
  assert.equal(stillDenied.ok, false);
  if (!stillDenied.ok) {
    assert.equal(stillDenied.code, "IMPORT_MAJOR_INCOMPATIBILITY");
  }
}
console.log("  scénario MOREL/MARTIN bloqué même avec confirmation: ok");

{
  const d = evaluateImportAttachIntegrity({
    sessionOrganizationId: orgA,
    target: baseTarget({
      clientExternalOrgId: "cli-morel",
      commercialClientName: "Marc MOREL",
      siteAddress: "3 rue de la Liberté, 78280 Guyancourt",
      projectTitle: "Lot peinture appartement T3",
    }),
    incoming: {
      clientExternalOrgId: "cli-morel",
      clientName: "Marc MOREL",
      siteAddress: "3 rue de la Liberté, 78280 Guyancourt",
      title: "Lot électricité appartement T3",
      lot: "Électricité",
    },
  });
  assert.equal(d.majorIncompatibility, false);
}
console.log("  multilots même client et même adresse: ok");

{
  const d = evaluateImportAttachIntegrity({
    sessionOrganizationId: orgA,
    target: baseTarget({
      siteAddress: "3 rue de la Liberté, 78280 Guyancourt",
      projectTitle: "Maison R+1 MOREL",
    }),
    incoming: {
      clientExternalOrgId: "cli-morel",
      clientName: "Marc MOREL",
      siteAddress: "3 rue de la Liberté, 78280 Guyancourt",
      title: "Maison R+1 MOREL",
    },
  });
  assert.equal(d.majorIncompatibility, false);
  assert.equal(
    d.report.findings.some((f) => f.code === "IMPORT_ADDRESS_DIVERGENCE"),
    false,
  );
}
console.log("  adresse de chantier alignée, facturation distincte non bloquante: ok");

{
  const d = evaluateImportAttachIntegrity({
    sessionOrganizationId: orgA,
    target: baseTarget({
      clientExternalOrgId: "cli-a",
      commercialClientName: "Client A",
      siteAddress: "10 rue des Lilas, 75011 Paris",
      projectTitle: "Lot peinture appartement",
    }),
    incoming: {
      clientExternalOrgId: "cli-b",
      clientName: "Client B",
      siteAddress: "10 rue des Lilas, 75011 Paris",
      title: "Lot peinture appartement",
    },
  });
  assert.equal(d.report.overall, "INCOMPATIBLE");
  assert.equal(d.majorIncompatibility, false);
  const allowed = canConfirmImportAttach({
    decision: d,
    confirmIncompatibleAttach: true,
    justification: "Payeur distinct justifié par le marché",
  });
  assert.equal(allowed.ok, true);
}
console.log("  divergence justifiable client seul confirmable: ok");

{
  const d = evaluateImportAttachIntegrity({
    sessionOrganizationId: orgA,
    target: baseTarget({
      projectId: "proj-martin-t3",
      clientExternalOrgId: "cli-martin",
      commercialClientName: "MARTIN CAMILLE",
      siteAddress: "4 rue de la Poissonerie, 78280 Guyancourt",
      projectTitle: "Rénovation électrique appartement T3 — MARTIN",
    }),
    incoming: {
      clientExternalOrgId: "cli-martin",
      clientName: "MARTIN CAMILLE",
      siteAddress: "4 rue de la Poissonerie, 78280 Guyancourt",
      title: "Rénovation électrique T3 MARTIN",
      lot: "Électricité",
    },
  });
  assert.notEqual(d.report.overall, "INCOMPATIBLE");
  assert.equal(d.requiresHumanConfirmation, false);
}
console.log("  chantier cohérent + lot: ok");

{
  const d = evaluateImportAttachIntegrity({
    sessionOrganizationId: orgA,
    target: baseTarget({
      clientExternalOrgId: "cli-a",
      commercialClientName: "Client A",
      siteAddress: "10 rue des Lilas, 75011 Paris",
      projectTitle: "Lot peinture appartement",
    }),
    incoming: {
      clientExternalOrgId: "cli-b",
      clientName: "Client B",
      siteAddress: "10 rue des Lilas, 75011 Paris",
      title: "Lot peinture appartement",
    },
  });
  assert.equal(d.report.overall, "INCOMPATIBLE");
  assert.ok(d.report.findings.some((f) => f.code === "IMPORT_CLIENT_ID_DIVERGENCE"));
}
console.log("  deux clients même adresse: ok");

{
  const d = evaluateImportAttachIntegrity({
    sessionOrganizationId: orgA,
    target: baseTarget({ organizationId: orgB }),
    incoming: {
      clientName: "Marc MOREL",
      siteAddress: "3 rue de la Liberté, 78280 Guyancourt",
      title: "Maison R+1 MOREL",
    },
  });
  const denied = canConfirmImportAttach({
    decision: d,
    confirmIncompatibleAttach: true,
    justification: "Tentative hors organisation volontaire",
  });
  assert.equal(denied.ok, false);
  if (!denied.ok) assert.equal(denied.code, "ORGANIZATION_MISMATCH");
}
console.log("  interorganisation non contournable: ok");

{
  const r = evaluateProjectBusinessIntegrity({
    ...baseTarget(),
    visit: {
      id: "v-orphan",
      projectId: null,
      clientName: "MARTIN CAMILLE",
      siteAddress: "4 rue de la Poissonerie, 78280 Guyancourt",
      subject: "Visite T3 MARTIN",
    },
  });
  assert.ok(r.findings.some((f) => f.code === "VISIT_ORPHAN"));
}
console.log("  visite orpheline: ok");

{
  const r = evaluateProjectBusinessIntegrity({
    ...baseTarget(),
    followUp: {
      id: "fu1",
      title: "Suivi — Construction d'une maison individuelle R+1",
      prepSchedulePlanId: "plan-r1",
      planIsCurrent: false,
    },
  });
  assert.equal(
    r.findings.find((f) => f.code === "FOLLOW_UP_STALE_PLAN")?.status,
    "OBSOLETE",
  );
  const rec = proposeFollowUpReconciliation({
    followUpPlanId: "plan-r1",
    currentPlanId: "plan-r8",
    followUpPlanStatus: "ARCHIVED",
  });
  assert.equal(rec.action, "PROPOSE_RECONCILE");
  assert.equal(rec.historicalPreserved, true);
}
console.log("  suivi révision archivée: ok");

{
  const impacts = identifyImpactedDocuments({
    source: "TAKEOFF",
    change: "QUANTITY",
    quoteStatus: "ACCEPTED",
  });
  const quote = impacts.find((i) => i.node === "QUOTE");
  assert.ok(quote);
  assert.equal(quote?.preserveHistorical, true);
  assert.ok(impacts.some((i) => i.node === "PLANNING"));
  assert.ok(impacts.some((i) => i.node === "SUPPLY"));
}
console.log("  dépendances + devis accepté immuable: ok");

{
  assert.equal(
    resolveQuoteImportIntent({ importSite: true, projectId: null }),
    "CREATE_NEW_PROJECT",
  );
  assert.equal(
    resolveQuoteImportIntent({
      importSite: true,
      projectId: "proj-1",
    }),
    "MODIFY_EXISTING_PROJECT",
  );
  assert.equal(
    resolveQuoteImportIntent({
      importSite: true,
      projectId: "proj-1",
      importIntent: "ADD_LOT",
    }),
    "ADD_LOT",
  );
  let missingId = false;
  try {
    assertImportIntentBinding({
      importSite: true,
      projectId: null,
      importIntent: "MODIFY_EXISTING_PROJECT",
    });
  } catch (e) {
    missingId = e instanceof QuoteImportBindingError && e.code === "PROJECT_ID_REQUIRED";
  }
  assert.equal(missingId, true);
  assertImportIntentBinding({
    importSite: true,
    projectId: null,
    importIntent: "CREATE_NEW_PROJECT",
  });
}
console.log("  intentions d’import création vs modification: ok");

{
  assert.equal(
    isMajorImportIncompatibility([
      {
        id: "a",
        status: "INCOMPATIBLE",
        code: "IMPORT_ADDRESS_DIVERGENCE",
        title: "Adresse",
        explanation: "",
        field: "siteAddress",
        sources: [],
        blocksAction: "import_attach",
      },
      {
        id: "n",
        status: "INCOMPATIBLE",
        code: "IMPORT_NATURE_DIVERGENCE",
        title: "Nature",
        explanation: "",
        field: "nature",
        sources: [],
        blocksAction: "import_attach",
      },
    ]),
    true,
  );
}
console.log("  incompatibilité majeure adresse+nature: ok");

{
  const billingVsSite = evaluateProjectBusinessIntegrity({
    organizationId: orgA,
    projectId: "p-bill",
    clientExternalOrgId: "cli-1",
    commercialClientName: "Client Un",
    siteAddress: "3 rue de la Liberté, 78280 Guyancourt",
    siteCity: "Guyancourt",
    projectTitle: "T3 Guyancourt",
    quote: {
      id: "q1",
      projectId: "p-bill",
      status: "DRAFT",
      clientExternalOrgId: "cli-1",
      clientNameSnapshot: "Client Un",
      siteAddressSnapshot: "3 rue de la Liberté, 78280 Guyancourt",
    },
  });
  assert.equal(
    billingVsSite.findings.some((f) => f.code === "ADDRESS_QUOTE_DIVERGENCE"),
    false,
  );
}
console.log("  adresse chantier alignée: ok");

console.log("phase 9 business-integrity: PASS");
