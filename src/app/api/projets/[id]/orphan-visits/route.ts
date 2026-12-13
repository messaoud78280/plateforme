import { NextResponse } from "next/server";
import { getCachedServerSession } from "@/lib/auth/cached-session";
import { canAccessChantierProject } from "@/lib/chantier-dossier/access";
import { canAccessSiteVisits } from "@/lib/site-visits/access";
import { prisma } from "@/lib/prisma";
import {
  linkVisitToProjectExplicit,
  listOrphanVisitSuggestions,
} from "@/lib/chantier/load-project-identity";

export const dynamic = "force-dynamic";

/**
 * GET — suggestions de visites orphelines (lecture seule, jamais un rattachement).
 */
export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const session = await getCachedServerSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
  if (!canAccessSiteVisits(session.user)) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }
  const { id } = await ctx.params;
  const project = await prisma.project.findFirst({
    where: { id },
    select: { id: true, clientId: true, organizationId: true, archivedAt: true },
  });
  if (!project?.organizationId) {
    return NextResponse.json({ error: "Chantier introuvable" }, { status: 404 });
  }
  const access = await canAccessChantierProject(session.user, project.id);
  if (!access.ok) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const suggestions = await listOrphanVisitSuggestions({
    organizationId: project.organizationId,
    projectId: project.id,
  });

  return NextResponse.json({
    suggestions,
    note: "Correspondance indicative uniquement — rattachement explicite requis.",
  });
}

/**
 * POST { visitId } — rattachement explicite confirmé.
 */
export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const session = await getCachedServerSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
  if (!canAccessSiteVisits(session.user)) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }
  const { id } = await ctx.params;
  const project = await prisma.project.findFirst({
    where: { id },
    select: { id: true, clientId: true, organizationId: true, archivedAt: true },
  });
  if (!project?.organizationId) {
    return NextResponse.json({ error: "Chantier introuvable" }, { status: 404 });
  }
  const access = await canAccessChantierProject(session.user, project.id);
  if (!access.ok) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const body = (await req.json().catch(() => null)) as {
    visitId?: string;
    confirm?: boolean;
  } | null;
  const visitId = body?.visitId?.trim();
  if (!visitId) {
    return NextResponse.json({ error: "visitId requis" }, { status: 422 });
  }
  if (body?.confirm !== true) {
    return NextResponse.json(
      {
        error:
          "Confirmation requise. Le rattachement n’est jamais automatique.",
      },
      { status: 422 },
    );
  }

  const result = await linkVisitToProjectExplicit({
    organizationId: project.organizationId,
    projectId: project.id,
    visitId,
    actorUserId: session.user.id,
  });

  if (!result.ok) {
    const status =
      result.code === "PROJECT_MISMATCH" || result.code === "AMBIGUOUS_BINDING"
        ? 409
        : result.code === "VISIT_NOT_FOUND" || result.code === "PROJECT_NOT_FOUND"
          ? 404
          : 422;
    return NextResponse.json(
      { error: result.error, code: result.code },
      { status },
    );
  }

  return NextResponse.json({
    ok: true,
    visitId: result.visitId,
    projectId: result.projectId,
    message: "Visite rattachée au chantier.",
  });
}
