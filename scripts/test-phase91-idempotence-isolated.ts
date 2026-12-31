/**
 * Phase 9.1 — idempotence imports ChatGPT sur base isolée uniquement.
 *
 *   BEWORK_REPAIR_ISOLATED=1 DATABASE_URL=postgresql://…@127.0.0.1:55432/bework_restore \
 *     npx tsx scripts/test-phase91-idempotence-isolated.ts
 */
import assert from "node:assert/strict";
import { prisma } from "../src/lib/prisma";
import { parseBeworkQuoteBundle } from "../src/lib/commercial/chatgpt-bundle/parse";
import { createQuoteFromChatgptBundle } from "../src/lib/commercial/chatgpt-bundle/commit";
import {
  assertImportIntentBinding,
  QuoteImportBindingError,
} from "../src/lib/commercial/chatgpt-bundle/import-binding";
import type { BundleImportSelection } from "../src/lib/commercial/chatgpt-bundle/commit";

const ORG_ID = "cmt2nx23j00021k6btoov39gr";

function looksLikeProduction(url: string | undefined): boolean {
  const u = (url ?? "").toLowerCase();
  if (!u) return true;
  return !(u.includes("localhost") || u.includes("127.0.0.1"));
}

function bundleJson(suffix: string, clientName: string, site: string, title: string) {
  return JSON.stringify({
    format: "bework_quote_bundle_v1",
    client: {
      full_name: clientName,
      phone: "0600000000",
      emails: [{ email: `phase91-${suffix}@example.test`, role: "primary" }],
      address: {
        line1: "10 rue de facturation",
        postal_code: "75011",
        city: "Paris",
      },
    },
    site: {
      name: title,
      same_as_client_address: false,
      address: { line1: site, postal_code: "78280", city: "Guyancourt" },
      project_type: title,
    },
    quote: { title, validity_days: 30, vat_suggested_rate: 10 },
    sections: [
      {
        title: "Lot test",
        items: [
          {
            designation: "Ouvrage fictif phase 9.1",
            quantity: 1,
            unit: "u",
            unit_price_ht: 100,
          },
        ],
      },
    ],
  });
}

function selection(over: Partial<BundleImportSelection> = {}): BundleImportSelection {
  return {
    importClient: true,
    importSite: true,
    importPricing: true,
    importAdvice: false,
    importReservations: false,
    importInternalNotes: true,
    importWorkStages: false,
    importMediaManifest: false,
    pricingMode: "REPLACE",
    clientExternalOrgId: null,
    createClientIfMissing: true,
    primaryEmailOverride: null,
    projectId: null,
    forceDuplicate: false,
    importIntent: "CREATE_NEW_PROJECT",
    ...over,
  };
}

async function main() {
  if (process.env.BEWORK_REPAIR_ISOLATED !== "1" || looksLikeProduction(process.env.DATABASE_URL)) {
    throw new Error("REFUS : tests d’écriture uniquement sur base isolée locale.");
  }

  const owner = await prisma.organization.findFirst({
    where: { id: ORG_ID },
    select: { ownerUserId: true },
  });
  if (!owner) throw new Error("Organisation URBAN absente de la base isolée.");
  const userId = owner.ownerUserId;

  const stamp = `p91-${Date.now()}`;
  const raw = bundleJson(stamp, "Client Phase91 A", "12 rue des Tests", `Chantier fictif ${stamp}`);
  const parsed = parseBeworkQuoteBundle(raw);
  if (!parsed.ok) throw new Error(parsed.errors.map((e) => e.message).join("; "));

  const projectsBefore = await prisma.project.count({
    where: { organizationId: ORG_ID },
  });
  const first = await createQuoteFromChatgptBundle({
    orgId: ORG_ID,
    userId,
    bundle: parsed.bundle,
    fingerprint: parsed.fingerprint,
    selection: selection(),
  });
  const projectsAfterFirst = await prisma.project.count({
    where: { organizationId: ORG_ID },
  });
  assert.equal(projectsAfterFirst, projectsBefore + 1);
  console.log("création unique de chantier: ok");
  const second = await createQuoteFromChatgptBundle({
    orgId: ORG_ID,
    userId,
    bundle: parsed.bundle,
    fingerprint: parsed.fingerprint,
    selection: selection(),
  });
  assert.equal(second.quoteId, first.quoteId);
  assert.equal(second.action, "idempotent");
  console.log("même JSON deux fois: ok", first.quoteNumber);

  const [c1, c2] = await Promise.all([
    createQuoteFromChatgptBundle({
      orgId: ORG_ID,
      userId,
      bundle: parsed.bundle,
      fingerprint: parsed.fingerprint,
      selection: selection(),
    }),
    createQuoteFromChatgptBundle({
      orgId: ORG_ID,
      userId,
      bundle: parsed.bundle,
      fingerprint: parsed.fingerprint,
      selection: selection(),
    }),
  ]);
  assert.equal(c1.quoteId, first.quoteId);
  assert.equal(c2.quoteId, first.quoteId);
  const sameFingerprintCount = await prisma.commercialQuote.count({
    where: {
      organizationId: ORG_ID,
      internalNotes: { contains: `chatgptBundleHash:${parsed.fingerprint}` },
    },
  });
  assert.equal(sameFingerprintCount, 1);
  console.log("double appel simultané: ok");

  const retry = await createQuoteFromChatgptBundle({
    orgId: ORG_ID,
    userId,
    bundle: parsed.bundle,
    fingerprint: parsed.fingerprint,
    selection: selection(),
  });
  assert.equal(retry.quoteId, first.quoteId);
  console.log("nouvelle tentative après succès: ok");

  const rawV2 = bundleJson(
    `${stamp}-v2`,
    "Client Phase91 A",
    "12 rue des Tests",
    `Chantier fictif ${stamp} version 2`,
  );
  const parsedV2 = parseBeworkQuoteBundle(rawV2);
  if (!parsedV2.ok) throw new Error("v2 invalide");
  const createdProject = await prisma.commercialQuote.findUnique({
    where: { id: first.quoteId },
    select: { projectId: true },
  });
  assert.ok(createdProject?.projectId);
  const versioned = await createQuoteFromChatgptBundle({
    orgId: ORG_ID,
    userId,
    bundle: parsedV2.bundle,
    fingerprint: parsedV2.fingerprint,
    selection: selection({
      projectId: createdProject.projectId,
      importIntent: "MODIFY_EXISTING_PROJECT",
    }),
  });
  assert.notEqual(versioned.quoteId, first.quoteId);
  const versionedQuote = await prisma.commercialQuote.findUnique({
    where: { id: versioned.quoteId },
    select: { projectId: true },
  });
  assert.equal(versionedQuote?.projectId, createdProject.projectId);
  console.log("même dossier, nouvelle version: ok");

  const rawB = bundleJson(
    `${stamp}-b`,
    "Client Phase91 A",
    "88 avenue Distincte",
    `Second chantier fictif ${stamp}`,
  );
  const parsedB = parseBeworkQuoteBundle(rawB);
  if (!parsedB.ok) throw new Error("bundle B invalide");
  const secondSite = await createQuoteFromChatgptBundle({
    orgId: ORG_ID,
    userId,
    bundle: parsedB.bundle,
    fingerprint: parsedB.fingerprint,
    selection: selection(),
  });
  const quoteB = await prisma.commercialQuote.findUnique({
    where: { id: secondSite.quoteId },
    select: { projectId: true, clientExternalOrgId: true },
  });
  assert.ok(quoteB?.projectId);
  assert.notEqual(quoteB?.projectId, createdProject.projectId);
  console.log("deux chantiers distincts même client: ok");

  const projectA = await prisma.project.findUnique({
    where: { id: createdProject.projectId! },
    select: { clientExternalOrgId: true },
  });
  assert.ok(projectA?.clientExternalOrgId);
  console.log("identité commerciale renseignée à la création import: ok");

  let missing = false;
  try {
    assertImportIntentBinding({
      importSite: true,
      projectId: null,
      importIntent: "MODIFY_DOCUMENT",
    });
  } catch (e) {
    missing = e instanceof QuoteImportBindingError && e.code === "PROJECT_ID_REQUIRED";
  }
  assert.equal(missing, true);
  console.log("modification sans projectId refusée: ok");

  console.log("phase 9.1 idempotence isolated: PASS");
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
