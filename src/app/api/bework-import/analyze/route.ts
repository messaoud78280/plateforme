/**
 * POST — analyse un collage ChatGPT (Phase 8.2).
 * Aucune écriture. Aucun commit.
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  routeImportPayload,
  type RouteImportHints,
} from "@/lib/bework-import";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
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
      sessionOrganizationId:
        body?.hints?.sessionOrganizationId ??
        (session.user as { organizationId?: string }).organizationId ??
        null,
    };

    const result = routeImportPayload(raw, hints);
    return NextResponse.json({ ok: result.ok, result });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Analyse impossible";
    // Ne jamais présenter une erreur serveur comme une erreur ChatGPT
    return NextResponse.json(
      {
        ok: false,
        error: message,
        errorClass: "TECHNICAL",
        message_fr:
          "Erreur technique serveur lors de l’analyse. Ce n’est pas nécessairement une erreur de la réponse ChatGPT.",
      },
      { status: 500 },
    );
  }
}
