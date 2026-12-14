/**
 * Recette locale — contexte autonome depuis fixtures Phase 8.1.
 */
import { NextResponse } from "next/server";
import {
  buildFixtureAutonomousContext,
  FIXTURE_PROJECT_A,
} from "@/lib/bework-context/autonomy/fixtures-phase81";
import {
  isBeworkMissionId,
  parseDetailLevel,
  type BeworkMissionId,
} from "@/lib/bework-context/autonomy";
import {
  appendUserDemandToClipboard,
  buildContextSummaryBullets,
  extractMissingFromContext,
} from "@/lib/chatgpt-hub";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Indisponible" }, { status: 404 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    missionId?: string;
    detailLevel?: string;
    userDemand?: string;
    section?: string | null;
  };

  if (!body.missionId || !isBeworkMissionId(body.missionId)) {
    return NextResponse.json(
      { error: "Mission inconnue ou non opérationnelle." },
      { status: 422 },
    );
  }

  const missionId = body.missionId as BeworkMissionId;
  const detailLevel = parseDetailLevel(body.detailLevel);
  const modifySection =
    body.section === "QUOTE" ||
    body.section === "PLANNING" ||
    body.section === "TAKEOFF"
      ? body.section
      : undefined;

  const enriched = buildFixtureAutonomousContext({
    which: "A",
    missionId,
    detailLevel,
    modifySection,
  });

  const text = appendUserDemandToClipboard(enriched.text, body.userDemand);
  const summary = buildContextSummaryBullets(
    enriched.context as Record<string, unknown>,
  );
  const missing = extractMissingFromContext(
    enriched.context as Record<string, unknown>,
  );

  return NextResponse.json({
    ok: true,
    text,
    context: enriched.context,
    autonomy: enriched.meta,
    summary,
    missing,
    missionId,
    detailLevel,
    userDemandIncluded: Boolean(
      typeof body.userDemand === "string" && body.userDemand.trim(),
    ),
    recette: true,
    projectId: FIXTURE_PROJECT_A.id,
  });
}
