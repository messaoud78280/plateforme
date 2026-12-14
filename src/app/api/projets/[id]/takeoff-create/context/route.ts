/**
 * Contexte TAKEOFF ChatGPT — CREATE si aucun métré, MODIFY si CURRENT existe.
 * Lecture seule. POST { visitId? } → { text, context, sourcesFingerprint?, interactionMode }
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { canAccessChantierProject } from "@/lib/chantier-dossier/access";
import { prisma } from "@/lib/prisma";
import {
  buildAutonomousClipboard,
  parseDetailLevel,
} from "@/lib/bework-context/autonomy";
import { buildTakeoffCreateContext } from "@/lib/bework-context/adapt-takeoff-create";
import { enrichContextWithAutonomy } from "@/lib/bework-context/autonomy/enrich-autonomy";
import { getMission } from "@/lib/bework-context/autonomy/missions";
import { loadOrganizationMemorySlice } from "@/lib/bework-context/autonomy/organization-memory";
import { resolveDetailLevelPolicy } from "@/lib/bework-context/autonomy/detail-levels";
import { buildMissionResponseContract } from "@/lib/bework-context/autonomy/response-contracts";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, ctx: Ctx) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
  const { id: projectId } = await ctx.params;
  const access = await canAccessChantierProject(session.user, projectId);
  if (!access.ok) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { organizationId: true },
  });
  if (!project?.organizationId) {
    return NextResponse.json({ error: "Chantier introuvable" }, { status: 404 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    visitId?: string;
    detailLevel?: string;
  };
  const detailLevel = parseDetailLevel(body.detailLevel);
  const visitId = typeof body.visitId === "string" ? body.visitId : null;

  try {
    // Détecte CREATE vs MODIFY via le builder existant, puis enveloppe autonomie.
    const base = await buildTakeoffCreateContext({
      orgId: project.organizationId,
      projectId,
      visitId,
    });

    if (base.interaction_mode === "CREATE") {
      const built = await buildAutonomousClipboard({
        missionId: "create_takeoff_from_visit",
        orgId: project.organizationId,
        projectId,
        visitId,
        detailLevel,
      });
      if (!built.ok) {
        return NextResponse.json(
          { ok: false, error: built.error, code: built.code },
          { status: built.status },
        );
      }
      return NextResponse.json({
        ok: true,
        text: built.text,
        context: built.context,
        interactionMode: "CREATE",
        sourcesFingerprint:
          (built.context.sources_fingerprint as string | undefined) ?? null,
        studyId: null,
        version: 0,
        autonomy: built.meta,
      });
    }

    // MODIFY métré existant → mission modify_section
    const mission = getMission("modify_section");
    const policy = resolveDetailLevelPolicy(detailLevel);
    const orgMemory = await loadOrganizationMemorySlice({
      orgId: project.organizationId,
      policy,
    });
    const responseContract = buildMissionResponseContract("modify_section", {
      section: "TAKEOFF",
      projectId,
      entityId: base.target.id,
      baseVersion: base.target.version,
      organizationId: project.organizationId,
    });
    const enriched = enrichContextWithAutonomy({
      context: base as unknown as Record<string, unknown>,
      mission,
      detailLevel,
      organizationMemory: orgMemory,
      responseContract,
    });
    return NextResponse.json({
      ok: true,
      text: enriched.text,
      context: enriched.context,
      interactionMode: "MODIFY",
      sourcesFingerprint: null,
      studyId: base.target.id,
      version: base.target.version,
      autonomy: enriched.meta,
    });
  } catch (e) {
    const err = e as { message?: string; code?: string; status?: number; studyId?: string };
    return NextResponse.json(
      {
        ok: false,
        error: err.message ?? "Contexte indisponible",
        code: err.code ?? "CONTEXT_ERROR",
        studyId: err.studyId,
      },
      { status: err.status ?? 500 },
    );
  }
}
