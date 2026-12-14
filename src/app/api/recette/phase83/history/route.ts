/**
 * Recette locale — historique vide explicite (aucune invention).
 */
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Indisponible" }, { status: 404 });
  }
  return NextResponse.json({
    ok: true,
    items: [],
    recette: true,
    note_fr:
      "Démonstration locale : aucun historique persisté (fixtures sans écriture DB). Sur un chantier réel, l’historique lit les patches / imports enregistrés.",
  });
}
