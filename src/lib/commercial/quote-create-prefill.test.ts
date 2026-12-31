/**
 * Phase 9.1 — préremplissage devis depuis le chantier ouvert.
 * Deux chantiers fictifs distincts. Aucune écriture.
 *
 * node --import tsx src/lib/commercial/quote-create-prefill.test.ts
 */
import assert from "node:assert/strict";
import { resolveQuoteCreatePrefill } from "./quote-create-prefill";

const chantierA = {
  id: "prj_fictif_phase91_maison_a",
  clientExternalOrgId: "cli_fictif_phase91_a",
};
const chantierB = {
  id: "prj_fictif_phase91_cuisine_b",
  clientExternalOrgId: "cli_fictif_phase91_b",
};

{
  const prefill = resolveQuoteCreatePrefill({
    requestedProjectId: chantierA.id,
    projects: [chantierA, chantierB],
    clientIds: [chantierA.clientExternalOrgId, chantierB.clientExternalOrgId],
  });
  assert.equal(prefill.projectId, chantierA.id);
  assert.equal(prefill.clientId, chantierA.clientExternalOrgId);
}

{
  const prefill = resolveQuoteCreatePrefill({
    requestedProjectId: chantierB.id,
    projects: [chantierA, chantierB],
    clientIds: [chantierA.clientExternalOrgId, chantierB.clientExternalOrgId],
  });
  assert.equal(prefill.projectId, chantierB.id);
  assert.equal(prefill.clientId, chantierB.clientExternalOrgId);
  assert.notEqual(prefill.projectId, chantierA.id);
}

{
  const unknown = resolveQuoteCreatePrefill({
    requestedProjectId: "prj_inconnu",
    projects: [chantierA, chantierB],
    clientIds: [chantierA.clientExternalOrgId],
  });
  assert.equal(unknown.projectId, "");
  assert.equal(unknown.clientId, "");
}

{
  const noCommercial = resolveQuoteCreatePrefill({
    requestedProjectId: chantierA.id,
    projects: [{ id: chantierA.id, clientExternalOrgId: null }],
    clientIds: [chantierA.clientExternalOrgId],
  });
  assert.equal(noCommercial.projectId, chantierA.id);
  assert.equal(noCommercial.clientId, "");
}

console.log("ok — préremplissage devis chantier A / chantier B / id inconnu");
