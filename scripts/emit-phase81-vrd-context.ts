/**
 * Émet le contexte autonome complet VRD (create_quote) — lecture seule, sans DB.
 * Usage : npx tsx scripts/emit-phase81-vrd-context.ts
 */
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { buildFixtureAutonomousContext } from "../src/lib/bework-context/autonomy/fixtures-phase81";

const built = buildFixtureAutonomousContext({
  which: "A",
  missionId: "create_quote_from_takeoff",
  detailLevel: "standard",
});

const out = resolve("docs/phase-8-1-exemple-contexte-vrd-create-quote.json");
writeFileSync(out, `${built.text}\n`, "utf8");

console.log(
  JSON.stringify(
    {
      path: out,
      bytes: built.meta.size.bytes_utf8,
      chars: built.meta.size.chars,
      estimated_tokens: built.meta.size.estimated_tokens,
      token_method: built.meta.size.token_method,
      mission: built.meta.mission_id,
      takeoff_lines: (built.context.takeoff as { lines: unknown[] }).lines.length,
      example_passes_validator:
        built.context.response_contract.example_passes_validator,
    },
    null,
    2,
  ),
);
