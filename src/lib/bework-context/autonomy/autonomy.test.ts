/**
 * Phase 8.1 — tests autonomie ChatGPT (fixtures, sans DB, sans build Next).
 */
import assert from "node:assert/strict";
import { parseBeworkQuoteBundle } from "@/lib/commercial/chatgpt-bundle/parse";
import { parseBeworkPatch } from "@/lib/bework-patch/parse";
import { BEWORK_MISSION_IDS, getMission } from "./missions";
import { buildPermanentRulesBlock, BEWORK_PERMANENT_RULES } from "./permanent-rules";
import { buildQuoteBundleResponseContract } from "./response-contracts";
import {
  buildFixtureAutonomousContext,
  FIXTURE_PROJECT_A,
  FIXTURE_PROJECT_B,
  FIXTURE_ORG_A,
  FIXTURE_ORG_B,
} from "./fixtures-phase81";
import { scrubConfidentialFields } from "./confidentiality";
import { measureClipboardText } from "./measure-size";

let passed = 0;
function ok(name: string) {
  passed += 1;
  console.log(`ok — ${name}`);
}

function run() {
  // Permanent rules
  const rules = buildPermanentRulesBlock();
  assert.equal(rules.version, "8.1.0");
  assert.ok(BEWORK_PERMANENT_RULES.length >= 10);
  assert.ok(rules.rules.some((r) => r.includes("origin")));
  ok("permanent-rules versionnées");

  // Missions catalogue
  for (const id of BEWORK_MISSION_IDS) {
    const m = getMission(id);
    assert.ok(m.title_fr.length > 3);
    assert.ok(m.expected_output.startsWith("bework_"));
    assert.equal(m.forbids_resource_reservation, true);
  }
  ok("7 missions définies");

  // Quote contract example passes real parser
  const quoteContract = buildQuoteBundleResponseContract({
    sourcePrepLineCode: "TERR-01",
    designation: "Terrassement plateforme voirie",
    quantity: 850,
    unit: "m3",
    clientCompany: "SCI Les Pins",
    siteName: FIXTURE_PROJECT_A.title,
    projectId: FIXTURE_PROJECT_A.id,
    organizationId: FIXTURE_ORG_A.id,
    studyId: "study_fixture_vrd_pins_01",
  });
  assert.equal(quoteContract.example_passes_validator, true);
  const parsedQuote = parseBeworkQuoteBundle(
    JSON.stringify(quoteContract.minimal_valid_example),
  );
  assert.equal(parsedQuote.ok, true);
  ok("exemple devis passe parseBeworkQuoteBundle");

  // Scrub secrets
  const scrubbed = scrubConfidentialFields({
    designation: "ok",
    api_key: "secret",
    password: "x",
    nested: { token: "t", unit: "m" },
  });
  assert.equal((scrubbed as { api_key?: string }).api_key, undefined);
  assert.equal((scrubbed as { password?: string }).password, undefined);
  assert.equal((scrubbed as { nested: { unit: string } }).nested.unit, "m");
  ok("confidentialité scrub");

  // Chantier A — create quote autonomous (complet)
  const aQuote = buildFixtureAutonomousContext({
    which: "A",
    missionId: "create_quote_from_takeoff",
  });
  assert.equal(aQuote.context.type, "bework_chatgpt_context_v1");
  assert.equal(aQuote.context.expected_output, "bework_quote_bundle_v1");
  assert.ok(aQuote.context.permanent_rules);
  assert.ok(aQuote.context.response_contract);
  assert.equal(aQuote.context.autonomy.mission.id, "create_quote_from_takeoff");
  assert.equal(
    (aQuote.context.project as { id: string }).id,
    FIXTURE_PROJECT_A.id,
  );
  assert.equal(
    (aQuote.context.organization as { id: string }).id,
    FIXTURE_ORG_A.id,
  );
  const takeoffA = aQuote.context.takeoff as { lines: unknown[] };
  assert.ok(takeoffA.lines.length >= 5, "lignes métré détaillées présentes");
  assert.ok(
    !aQuote.text.includes("org_fixture_reno"),
    "pas de mélange chantier B",
  );
  const aExampleParsed = parseBeworkQuoteBundle(
    JSON.stringify(aQuote.context.response_contract.minimal_valid_example),
  );
  assert.equal(aExampleParsed.ok, true);
  ok("chantier A create_quote autonome + exemple validé");

  // Chantier B — create quote
  const bQuote = buildFixtureAutonomousContext({
    which: "B",
    missionId: "create_quote_from_takeoff",
  });
  assert.equal(
    (bQuote.context.project as { id: string }).id,
    FIXTURE_PROJECT_B.id,
  );
  assert.equal(
    (bQuote.context.organization as { id: string }).id,
    FIXTURE_ORG_B.id,
  );
  assert.ok(!bQuote.text.includes(FIXTURE_PROJECT_A.id));
  ok("chantier B isolé (pas de mélange A)");

  // Autres missions A + B
  const missionSets: Array<{
    missionId: (typeof BEWORK_MISSION_IDS)[number];
    modifySection?: "TAKEOFF" | "QUOTE" | "PLANNING";
  }> = [
    { missionId: "fill_visit" },
    { missionId: "create_takeoff_from_visit" },
    { missionId: "create_planning_v2" },
    { missionId: "supply_research" },
    { missionId: "planning_only" },
    { missionId: "modify_section", modifySection: "TAKEOFF" },
    { missionId: "modify_section", modifySection: "QUOTE" },
    { missionId: "modify_section", modifySection: "PLANNING" },
  ];

  for (const which of ["A", "B"] as const) {
    for (const m of missionSets) {
      const built = buildFixtureAutonomousContext({
        which,
        missionId: m.missionId,
        modifySection: m.modifySection,
      });
      assert.ok(built.context.permanent_rules);
      assert.ok(built.context.response_contract);
      assert.equal(built.context.expected_output, getMission(m.missionId).expected_output);
      assert.ok(built.meta.size.bytes_utf8 > 500);
      if (m.missionId === "modify_section" || m.missionId === "planning_only" || m.missionId === "supply_research") {
        const patchParsed = parseBeworkPatch(
          built.context.response_contract.minimal_valid_example,
        );
        assert.equal(
          patchParsed.ok,
          true,
          `patch example fail ${which}/${m.missionId}/${m.modifySection}: ${JSON.stringify(patchParsed)}`,
        );
      }
    }
  }
  ok("toutes missions A/B enrichies ; exemples patch validés");

  // Tailles mesurées
  const sizeA = measureClipboardText(aQuote.text);
  console.log(
    `mesure chantier A create_quote: ${sizeA.bytes_utf8} octets · ${sizeA.chars} chars · ~${sizeA.estimated_tokens} tokens (${sizeA.token_method})`,
  );
  assert.ok(sizeA.estimated_tokens > 100);
  ok("mesure taille / tokens");

  // Missing info signalée
  const missing = (aQuote.context.data as { missing_information?: string[] })
    .missing_information;
  assert.ok(Array.isArray(missing) && missing.length > 0);
  ok("informations manquantes signalées");

  console.log(`\n${passed} assertions Phase 8.1 OK`);
}

run();
