/**
 * POST — construire le contexte autonome pour une mission (hub Phase 8.3).
 * Lecture seule. Append demande utilisateur après le JSON.
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { canAccessChantierProject } from "@/lib/chantier-dossier/access";
import { prisma } from "@/lib/prisma";
import {
  buildAutonomousClipboard,
  isBeworkMissionId,
  parseDetailLevel,
  type BeworkMissionId,
} from "@/lib/bework-context/autonomy";
import type { BeworkPatchSection } from "@/lib/bework-patch/types";
import {
  appendUserDemandToClipboard,
  buildContextSummaryBullets,
  extractMissingFromContext,
} from "@/lib/chatgpt-hub";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

const PATCH_SECTIONS = new Set([
  "TAKEOFF",
  "QUOTE",
  "PLANNING",
  "VISIT",
  "SUPPLY",
  "FOLLOW_UP",
  "REPORT",
  "NOTICE",
]);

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
    missionId?: string;
    detailLevel?: string;
    userDemand?: string;
    studyId?: string | null;
    visitId?: string | null;
    entityId?: string | null;
    section?: string | null;
    focusRequirementId?: string | null;
    productUrl?: string | null;
  };

  if (!body.missionId || !isBeworkMissionId(body.missionId)) {
    return NextResponse.json(
      { error: "Mission inconnue ou non opérationnelle." },
      { status: 422 },
    );
  }
  const missionId = body.missionId as BeworkMissionId;
  const detailLevel = parseDetailLevel(body.detailLevel);
  const sectionRaw = typeof body.section === "string" ? body.section : null;
  const section =
    sectionRaw && PATCH_SECTIONS.has(sectionRaw)
      ? (sectionRaw as BeworkPatchSection)
      : null;

  const built = await buildAutonomousClipboard({
    missionId,
    orgId: project.organizationId,
    projectId,
    studyId: typeof body.studyId === "string" ? body.studyId : null,
    visitId: typeof body.visitId === "string" ? body.visitId : null,
    entityId: typeof body.entityId === "string" ? body.entityId : null,
    section,
    detailLevel,
    focusRequirementId:
      typeof body.focusRequirementId === "string"
        ? body.focusRequirementId
        : null,
    productUrl: typeof body.productUrl === "string" ? body.productUrl : null,
  });

  if (!built.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: built.error,
        code: built.code,
        extra: built.extra ?? null,
      },
      { status: built.status },
    );
  }

  const text = appendUserDemandToClipboard(built.text, body.userDemand);
  const summary = buildContextSummaryBullets(built.context);
  const missing = extractMissingFromContext(built.context);

  return NextResponse.json({
    ok: true,
    text,
    context: built.context,
    autonomy: built.meta,
    summary,
    missing,
    missionId: built.missionId,
    detailLevel,
    userDemandIncluded: Boolean(
      typeof body.userDemand === "string" && body.userDemand.trim(),
    ),
  });
}
