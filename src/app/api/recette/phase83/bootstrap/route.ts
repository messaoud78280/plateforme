/**
 * Recette locale Phase 8.3 — bootstrap fixtures VRD (sans DB, sans prod).
 * Actif uniquement en développement.
 */
import { NextResponse } from "next/server";
import { buildFixtureVrdHubSnapshot } from "@/lib/chatgpt-hub/build-fixture-snapshot";

export const dynamic = "force-dynamic";

export async function GET() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Indisponible" }, { status: 404 });
  }
  return NextResponse.json({
    ok: true,
    snapshot: buildFixtureVrdHubSnapshot(),
    recette: true,
    note_fr:
      "Démonstration locale Phase 8.3 — données fictives VRD Les Pins. Aucune écriture production.",
  });
}
