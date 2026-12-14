import { NextResponse } from "next/server";
import { requirePrepApiContext, prepErrorResponse } from "@/lib/preparation/access";
import { BEWORK_PATCH_SECTIONS, type BeworkPatchSection } from "@/lib/bework-patch/types";
import { getSectionCapability } from "@/lib/bework-patch/capability";
import {
  buildAutonomousClipboardForPatchSection,
  parseDetailLevel,
} from "@/lib/bework-context/autonomy";

export const dynamic = "force-dynamic";

/**
 * POST { section, projectId, entityId, purpose?, detailLevel? }
 * → bework_chatgpt_context_v1 autonome + text clipboard (Phase 8.1)
 */
export async function POST(req: Request) {
  const guard = await requirePrepApiContext();
  if (!guard.ok) return guard.response;

  try {
    const body = (await req.json().catch(() => null)) as {
      section?: string;
      projectId?: string;
      entityId?: string;
      purpose?: string;
      focusRequirementId?: string;
      productUrl?: string;
      detailLevel?: string;
    } | null;

    const section = body?.section?.trim() as BeworkPatchSection | undefined;
    const projectId = body?.projectId?.trim() || null;
    const entityId = body?.entityId?.trim();
    const purposeRaw = body?.purpose?.trim();
    const purpose =
      purposeRaw === "enrich_tech_sheets"
        ? "enrich_tech_sheets"
        : purposeRaw === "analyze_product_url"
          ? "analyze_product_url"
          : "modify";
    const focusRequirementId = body?.focusRequirementId?.trim() || null;
    const productUrl = body?.productUrl?.trim() || null;
    const detailLevel = parseDetailLevel(body?.detailLevel);
    const visitStandalone = section === "VISIT";

    if (
      !section ||
      !(BEWORK_PATCH_SECTIONS as readonly string[]).includes(section) ||
      !entityId ||
      (!visitStandalone && !projectId)
    ) {
      return NextResponse.json(
        {
          error: visitStandalone
            ? "section et entityId (visite) requis"
            : "section, projectId et entityId requis",
        },
        { status: 422 },
      );
    }

    const built = await buildAutonomousClipboardForPatchSection({
      orgId: guard.ctx.orgId,
      section,
      projectId,
      entityId,
      purpose,
      focusRequirementId,
      productUrl,
      detailLevel,
    });

    if (!built.ok) {
      return NextResponse.json(
        {
          error:
            section === "FOLLOW_UP" && built.code === "CONTEXT_NOT_FOUND"
              ? "Aucune fiche de suivi applicable n’est liée à ce planning. Le pipeline ne propose pas d’opération non prise en charge au commit."
              : built.error,
          code:
            section === "FOLLOW_UP" && built.code === "CONTEXT_NOT_FOUND"
              ? "PATCH_TARGET_NOT_COMMITTABLE"
              : built.code,
        },
        { status: built.status },
      );
    }

    return NextResponse.json({
      context: built.context,
      text: built.text,
      capability: getSectionCapability(section),
      autonomy: built.meta,
    });
  } catch (e) {
    return prepErrorResponse(e);
  }
}
