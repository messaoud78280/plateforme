/**
 * Contexte CREATE devis — lecture seule.
 * POST { studyId? } → { text, context, sourcesFingerprint }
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
    studyId?: string;
    detailLevel?: string;
  };
  const built = await buildAutonomousClipboard({
    missionId: "create_quote_from_takeoff",
    orgId: project.organizationId,
    projectId,
    studyId: typeof body.studyId === "string" ? body.studyId : null,
    detailLevel: parseDetailLevel(body.detailLevel),
  });
  if (!built.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: built.error,
        code: built.code,
        quoteId: built.extra?.quoteId,
      },
      { status: built.status },
    );
  }
  const takeoff = built.context.takeoff as { study_id?: string } | undefined;
  return NextResponse.json({
    ok: true,
    text: built.text,
    context: built.context,
    sourcesFingerprint:
      (built.context.sources_fingerprint as string | undefined) ?? null,
    studyId: takeoff?.study_id ?? null,
    autonomy: built.meta,
  });
}
