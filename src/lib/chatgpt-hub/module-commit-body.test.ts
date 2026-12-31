/**
 * Phase 9.1 — le hub doit transmettre l’empreinte de prévisualisation.
 * Données fictives, deux chantiers distincts. Aucune écriture.
 *
 * node --import tsx src/lib/chatgpt-hub/module-commit-body.test.ts
 */
import assert from "node:assert/strict";
import {
  buildHubModuleRequestBody,
  extractHubPreviewMeta,
  hubCommitMissingMetaReason,
} from "./module-commit-body";

let passed = 0;
function ok(name: string) {
  passed += 1;
  console.log(`ok — ${name}`);
}

const chantierA = "prj_fictif_phase91_maison_a";
const chantierB = "prj_fictif_phase91_cuisine_b";

{
  const meta = extractHubPreviewMeta({
    ok: true,
    sourcesFingerprint: "fp-takeoff-a",
    preview: { lines: 1 },
  });
  assert.equal(meta.sourcesFingerprint, "fp-takeoff-a");
  const previewBody = buildHubModuleRequestBody({
    format: "bework_prep_bundle_v1",
    mode: "preview",
    raw: "{}",
    projectId: chantierA,
    visitId: "visit-a",
    meta,
  });
  const commitBody = buildHubModuleRequestBody({
    format: "bework_prep_bundle_v1",
    mode: "commit",
    raw: "{}",
    projectId: chantierA,
    visitId: "visit-a",
    meta,
  });
  assert.equal(previewBody.sourcesFingerprint, "fp-takeoff-a");
  assert.equal(commitBody.sourcesFingerprint, "fp-takeoff-a");
  assert.equal(commitBody.visitId, "visit-a");
  assert.equal(hubCommitMissingMetaReason("bework_prep_bundle_v1", meta), null);
  ok("métré chantier A : empreinte preview transmise au commit");
}

{
  const meta = extractHubPreviewMeta({
    ok: true,
    sourceFingerprint: "fp-plan-b",
    draftHash: "draft-plan-b",
  });
  const body = buildHubModuleRequestBody({
    format: "bework_schedule_ai_v2",
    mode: "commit",
    raw: "{}",
    projectId: chantierB,
    studyId: "study-b",
    meta,
  });
  assert.equal(body.sourcesFingerprint, "fp-plan-b");
  assert.equal(body.draftHash, "draft-plan-b");
  assert.equal(body.studyId, "study-b");
  ok("planning chantier B : empreinte et hash transmis");
}

{
  const empty = extractHubPreviewMeta({ ok: true, preview: { lines: 1 } });
  assert.equal(
    hubCommitMissingMetaReason("bework_prep_bundle_v1", empty),
    "Empreinte sources manquante — relancez la prévisualisation.",
  );
  const quote = extractHubPreviewMeta({
    ok: true,
    sourcesFingerprint: "fp-quote-a",
  });
  const quoteBody = buildHubModuleRequestBody({
    format: "bework_quote_bundle_v1",
    mode: "commit",
    raw: "{}",
    projectId: chantierA,
    studyId: "study-a",
    meta: quote,
  });
  assert.equal(quoteBody.sourcesFingerprint, "fp-quote-a");
  assert.notEqual(chantierA, chantierB);
  ok("commit sans empreinte refusé ; devis chantier A distinct du chantier B");
}

console.log(`\n${passed} assertions empreinte hub OK`);
