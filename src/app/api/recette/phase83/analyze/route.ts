/**
 * Recette locale — analyse via routeImportPayload (Phase 8.2), sans DB.
 */
import { NextResponse } from "next/server";
import {
  routeImportPayload,
  type RouteImportHints,
} from "@/lib/bework-import";
import {
  FIXTURE_ORG_A,
  FIXTURE_PROJECT_A,
} from "@/lib/bework-context/autonomy/fixtures-phase81";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Indisponible" }, { status: 404 });
  }

  try {
    const body = (await req.json().catch(() => null)) as {
      raw?: string;
      hints?: RouteImportHints;
    } | null;

    const raw = typeof body?.raw === "string" ? body.raw : "";
    if (!raw.trim()) {
      return NextResponse.json(
        { error: "Collez une réponse ChatGPT (JSON)." },
        { status: 422 },
      );
    }

    const hints: RouteImportHints = {
      ...(body?.hints ?? {}),
      openProjectId:
        body?.hints?.openProjectId ?? FIXTURE_PROJECT_A.id,
      openOrganizationId:
        body?.hints?.openOrganizationId ?? FIXTURE_ORG_A.id,
      originProjectId:
        body?.hints?.originProjectId ?? FIXTURE_PROJECT_A.id,
      originOrganizationId:
        body?.hints?.originOrganizationId ?? FIXTURE_ORG_A.id,
    };

    const result = routeImportPayload(raw, hints);
    return NextResponse.json({ ok: result.ok, result, recette: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Analyse impossible";
    return NextResponse.json(
      {
        ok: false,
        error: message,
        errorClass: "TECHNICAL",
        message_fr:
          "Erreur technique lors de l’analyse. Ce n’est pas nécessairement une erreur de la réponse ChatGPT.",
      },
      { status: 500 },
    );
  }
}
