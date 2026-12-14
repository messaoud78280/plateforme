/**
 * GET — historique des échanges ChatGPT persistés (patches universels).
 * Lecture seule. Ne fabrique aucun historique fictif.
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { canAccessChantierProject } from "@/lib/chantier-dossier/access";
import { prisma } from "@/lib/prisma";
import { loadChatgptHubHistory } from "@/lib/chatgpt-hub/load-hub-history";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, ctx: Ctx) {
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

  const url = new URL(req.url);
  const limit = Number(url.searchParams.get("limit") ?? "40");
  const items = await loadChatgptHubHistory(
    projectId,
    project.organizationId,
    Number.isFinite(limit) ? limit : 40,
  );

  return NextResponse.json({
    ok: true,
    items,
    note_fr:
      "Historique limité aux enregistrements persistants : patches appliqués, imports métré, devis créés depuis ChatGPT, plannings V2. Les collages refusés et brouillons non validés n’apparaissent pas.",
  });
}
