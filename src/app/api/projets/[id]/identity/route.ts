import { NextResponse } from "next/server";
import { getCachedServerSession } from "@/lib/auth/cached-session";
import { canAccessChantierProject } from "@/lib/chantier-dossier/access";
import { prisma } from "@/lib/prisma";
import { loadProjectIdentityCard } from "@/lib/chantier/load-project-identity";

export const dynamic = "force-dynamic";

/**
 * GET — carte d’identité chantier (lecture seule).
 */
export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const session = await getCachedServerSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
  const { id } = await ctx.params;

  const project = await prisma.project.findFirst({
    where: { id },
    select: {
      id: true,
      clientId: true,
      organizationId: true,
      archivedAt: true,
    },
  });
  if (!project?.organizationId) {
    return NextResponse.json({ error: "Chantier introuvable" }, { status: 404 });
  }

  const access = await canAccessChantierProject(session.user, project.id);
  if (!access.ok) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const card = await loadProjectIdentityCard({
    organizationId: project.organizationId,
    projectId: project.id,
  });
  if (!card) {
    return NextResponse.json({ error: "Chantier introuvable" }, { status: 404 });
  }

  return NextResponse.json({ identity: card });
}
