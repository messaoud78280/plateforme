/**
 * Phase 9.1 — Decimal Prisma sérialisable vers un Client Component.
 * Deux chantiers fictifs. Aucune écriture.
 *
 * node --import tsx src/lib/commercial/to-client-plain.test.ts
 */
import assert from "node:assert/strict";
import { Prisma } from "@prisma/client";
import { toClientPlain } from "./to-client-plain";

const quoteA = {
  id: "quote_fictif_a",
  projectId: "prj_fictif_phase91_maison_a",
  retentionGuaranteePercent: new Prisma.Decimal("5"),
  prorataPercent: new Prisma.Decimal("1.5"),
  issueDate: new Date("2026-12-30T00:00:00.000Z"),
};
const quoteB = {
  id: "quote_fictif_b",
  projectId: "prj_fictif_phase91_cuisine_b",
  retentionGuaranteePercent: new Prisma.Decimal("0"),
  prorataPercent: null,
};

const plainA = toClientPlain(quoteA);
const plainB = toClientPlain(quoteB);
assert.equal(plainA.retentionGuaranteePercent, 5);
assert.equal(plainA.prorataPercent, 1.5);
assert.equal(plainA.projectId, "prj_fictif_phase91_maison_a");
assert.ok(plainA.issueDate instanceof Date);
assert.equal(plainB.retentionGuaranteePercent, 0);
assert.equal(plainB.prorataPercent, null);
assert.notEqual(plainA.projectId, plainB.projectId);
console.log("ok — Decimal devis convertis pour les chantiers A et B");
