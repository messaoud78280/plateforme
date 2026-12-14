/**
 * Contexte CREATE / remplissage visite — lecture seule.
 * POST → { text, context, sourcesFingerprint }
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  canAccessSiteVisits,
  resolveSiteVisitsOrgId,
} from "@/lib/site-visits/access";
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
  if (!canAccessSiteVisits(session.user)) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }
  const orgId = await resolveSiteVisitsOrgId(session.user);
  if (!orgId) {
    return NextResponse.json({ error: "Organisation introuvable" }, { status: 404 });
  }
  const { id: visitId } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as { detailLevel?: string };
  const built = await buildAutonomousClipboard({
    missionId: "fill_visit",
    orgId,
    visitId,
    entityId: visitId,
    detailLevel: parseDetailLevel(body.detailLevel),
  });
  if (!built.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: built.error,
        code: built.code,
      },
      { status: built.status },
    );
  }
  return NextResponse.json({
    ok: true,
    text: built.text,
    context: built.context,
    sourcesFingerprint:
      (built.context.sources_fingerprint as string | undefined) ?? null,
    autonomy: built.meta,
  });
}
