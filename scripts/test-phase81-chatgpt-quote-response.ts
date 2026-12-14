/**
 * Test lecture seule — parseBeworkQuoteBundle sur réponse ChatGPT Phase 8.1.
 * Aucune écriture DB / prod.
 */
import { readFileSync } from "node:fs";
import { parseBeworkQuoteBundle } from "../src/lib/commercial/chatgpt-bundle/parse";
import { buildBundleImportPreview } from "../src/lib/commercial/chatgpt-bundle/commit";

async function main() {
  const path = "docs/phase-8-1-reponse-chatgpt-vrd-quote.json";
  const raw = readFileSync(path, "utf8");

  const expected = [
    { code: "TERR-01", qty: 850, unit: "m3" },
    { code: "BORD-01", qty: 420, unit: "ml" },
    { code: "FORM-01", qty: 320, unit: "t" },
    { code: "PAV-01", qty: 95, unit: "m2" },
    { code: "ASSA-01", qty: 180, unit: "ml" },
  ] as const;

  console.log("=== PARSE BRUT parseBeworkQuoteBundle ===");
  const parsed = parseBeworkQuoteBundle(raw);
  console.log(JSON.stringify(parsed, null, 2));

  if (!parsed.ok) {
    console.log("\n=== VERDICT ===");
    console.log(JSON.stringify({ parse_ok: false, first_pass: "FAIL" }, null, 2));
    process.exit(1);
  }

  const lines = parsed.bundle.sections.flatMap((s) =>
    s.items.map((it) => ({
      section: s.title,
      designation: it.designation,
      quantity: it.quantity,
      unit: it.unit,
      unitPriceHt: it.unitPriceHt,
      sourcePrepLineCode: it.sourcePrepLineCode ?? null,
      priceProvenance: it.priceProvenance ?? null,
    })),
  );

  const checks = {
    parse_ok: true,
    first_pass: "PASS",
    fingerprint: parsed.fingerprint,
    line_count: lines.length,
    lines,
    has_IND_SURF:
      lines.some((l) => l.sourcePrepLineCode === "IND-SURF") ||
      lines.some((l) => /IND-SURF/i.test(l.designation)),
    qty_unit_source_matches: expected.map((e) => {
      const hit = lines.find((l) => l.sourcePrepLineCode === e.code);
      return {
        code: e.code,
        expected: { quantity: e.qty, unit: e.unit },
        found: hit
          ? {
              quantity: hit.quantity,
              unit: hit.unit,
              designation: hit.designation,
            }
          : null,
        ok: !!hit && hit.quantity === e.qty && hit.unit === e.unit,
      };
    }),
    all_5_prestations_ok: expected.every((e) =>
      lines.some(
        (l) =>
          l.sourcePrepLineCode === e.code &&
          l.quantity === e.qty &&
          l.unit === e.unit,
      ),
    ),
    reservations: parsed.bundle.reservations,
    warnings: parsed.bundle.warnings,
    parse_warnings: parsed.warnings,
  };

  console.log("\n=== CONTROLES MÉTIER ===");
  console.log(JSON.stringify(checks, null, 2));

  console.log(
    "\n=== PREVIEW (buildBundleImportPreview, lecture seule, org fictive) ===",
  );
  try {
    const preview = await buildBundleImportPreview({
      orgId: "org_fixture_vrd_demo_8_1",
      quoteId: null,
      bundle: parsed.bundle,
      fingerprint: parsed.fingerprint,
      parseWarnings: parsed.warnings.map((w) => w.message),
    });
    console.log(
      JSON.stringify(
        {
          preview_ok: true,
          preview,
        },
        null,
        2,
      ),
    );
  } catch (e) {
    console.log(
      JSON.stringify(
        {
          preview_ok: false,
          preview_error: e instanceof Error ? e.message : String(e),
          preview_stack: e instanceof Error ? e.stack : undefined,
        },
        null,
        2,
      ),
    );
  }
}

void main();
