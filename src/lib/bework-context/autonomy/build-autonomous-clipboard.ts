/**
 * buildAutonomousClipboard — source commune des contextes ChatGPT (Phase 8.1).
 */
import { buildUniversalPatchContext } from "@/lib/bework-patch/build-context";
import type { BeworkPatchContextPurpose } from "@/lib/bework-patch/build-context";
import type { BeworkPatchSection } from "@/lib/bework-patch/types";
import { buildQuoteCreateContext } from "@/lib/bework-context/adapt-quote-create";
import { buildTakeoffCreateContext } from "@/lib/bework-context/adapt-takeoff-create";
import { buildVisitCreateContext } from "@/lib/bework-context/adapt-visit-create";
import { buildPlanningV2Context } from "@/lib/schedule-domain/build-context";
import {
  getMission,
  missionIdForPatchSection,
  type BeworkMissionId,
} from "./missions";
import {
  DEFAULT_DETAIL_LEVEL,
  parseDetailLevel,
  resolveDetailLevelPolicy,
  type BeworkDetailLevel,
} from "./detail-levels";
import { loadOrganizationMemorySlice } from "./organization-memory";
import { buildMissionResponseContract } from "./response-contracts";
import {
  enrichContextWithAutonomy,
  type AutonomyMeta,
} from "./enrich-autonomy";

export type BuildAutonomousClipboardInput = {
  missionId: BeworkMissionId;
  orgId: string;
  projectId?: string | null;
  entityId?: string | null;
  studyId?: string | null;
  visitId?: string | null;
  detailLevel?: BeworkDetailLevel | string | null;
  purpose?: BeworkPatchContextPurpose | null;
  focusRequirementId?: string | null;
  productUrl?: string | null;
  /** Section override pour modify_section */
  section?: BeworkPatchSection | null;
};

export type AutonomousClipboardResult = {
  ok: true;
  context: Record<string, unknown>;
  text: string;
  meta: AutonomyMeta;
  missionId: BeworkMissionId;
};

export type AutonomousClipboardFailure = {
  ok: false;
  error: string;
  code: string;
  status: number;
  extra?: Record<string, unknown>;
};

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function firstTransferableLine(takeoff: unknown): {
  code: string;
  designation: string;
  quantity: number;
  unit: string;
} | undefined {
  const t = asRecord(takeoff);
  const lines = Array.isArray(t.lines) ? t.lines : [];
  for (const raw of lines) {
    const line = asRecord(raw);
    if (line.transferable === false) continue;
    const code = typeof line.code === "string" ? line.code : null;
    const designation =
      typeof line.designation === "string" ? line.designation : null;
    const unit = typeof line.unit === "string" ? line.unit : "u";
    const qty =
      typeof line.quantity_for_quote === "number"
        ? line.quantity_for_quote
        : typeof line.validated_quantity === "number"
          ? line.validated_quantity
          : typeof line.computed_quantity === "number"
            ? line.computed_quantity
            : null;
    if (code && designation && qty != null) {
      return { code, designation, quantity: qty, unit };
    }
  }
  return undefined;
}

/**
 * Point d’entrée unique — route vers les builders existants puis enrichit.
 */
export async function buildAutonomousClipboard(
  input: BuildAutonomousClipboardInput,
): Promise<AutonomousClipboardResult | AutonomousClipboardFailure> {
  const mission = getMission(input.missionId);
  const detailLevel = parseDetailLevel(input.detailLevel ?? DEFAULT_DETAIL_LEVEL);
  const policy = resolveDetailLevelPolicy(detailLevel);

  try {
    let rawContext: Record<string, unknown> | null = null;

    switch (input.missionId) {
      case "create_quote_from_takeoff": {
        if (!input.projectId) {
          return {
            ok: false,
            error: "projectId requis pour créer un devis",
            code: "PROJECT_REQUIRED",
            status: 422,
          };
        }
        const ctx = await buildQuoteCreateContext({
          orgId: input.orgId,
          projectId: input.projectId,
          studyId: input.studyId,
        });
        rawContext = ctx as unknown as Record<string, unknown>;
        break;
      }
      case "create_takeoff_from_visit": {
        if (!input.projectId) {
          return {
            ok: false,
            error: "projectId requis pour créer un métré",
            code: "PROJECT_REQUIRED",
            status: 422,
          };
        }
        const ctx = await buildTakeoffCreateContext({
          orgId: input.orgId,
          projectId: input.projectId,
          visitId: input.visitId,
        });
        rawContext = ctx as unknown as Record<string, unknown>;
        break;
      }
      case "fill_visit": {
        const visitId = input.visitId ?? input.entityId;
        if (!visitId) {
          return {
            ok: false,
            error: "visitId requis",
            code: "VISIT_REQUIRED",
            status: 422,
          };
        }
        const ctx = await buildVisitCreateContext({
          orgId: input.orgId,
          visitId,
        });
        rawContext = ctx as unknown as Record<string, unknown>;
        break;
      }
      case "create_planning_v2": {
        if (!input.projectId) {
          return {
            ok: false,
            error: "projectId requis pour le planning",
            code: "PROJECT_REQUIRED",
            status: 422,
          };
        }
        const built = await buildPlanningV2Context({
          orgId: input.orgId,
          projectId: input.projectId,
          studyId: input.studyId,
        });
        rawContext = built.context as unknown as Record<string, unknown>;
        break;
      }
      case "supply_research":
      case "planning_only":
      case "modify_section": {
        const section =
          input.section ??
          (input.missionId === "supply_research"
            ? "SUPPLY"
            : input.missionId === "planning_only"
              ? "PLANNING"
              : mission.section);
        const entityId = input.entityId;
        if (!entityId) {
          return {
            ok: false,
            error: "entityId requis pour la modification",
            code: "ENTITY_REQUIRED",
            status: 422,
          };
        }
        const ctx = await buildUniversalPatchContext({
          orgId: input.orgId,
          section,
          projectId: input.projectId,
          entityId,
          purpose: input.purpose ?? "modify",
          focusRequirementId: input.focusRequirementId,
          productUrl: input.productUrl,
        });
        if (!ctx) {
          return {
            ok: false,
            error: "Contexte introuvable (projet / entité / organisation)",
            code: "CONTEXT_NOT_FOUND",
            status: 404,
          };
        }
        rawContext = ctx as unknown as Record<string, unknown>;
        break;
      }
      default:
        return {
          ok: false,
          error: "Mission inconnue",
          code: "UNKNOWN_MISSION",
          status: 422,
        };
    }

    const orgMemory = await loadOrganizationMemorySlice({
      orgId: input.orgId,
      policy,
    });

    const project = asRecord(rawContext.project);
    const organization = asRecord(rawContext.organization);
    const target = asRecord(rawContext.target);
    const takeoff = rawContext.takeoff;
    const quoteLine = firstTransferableLine(takeoff);
    const takeoffCodes = Array.isArray(asRecord(takeoff).lines)
      ? (asRecord(takeoff).lines as unknown[])
          .map((l) => asRecord(l).code)
          .filter((c): c is string => typeof c === "string")
      : [];

    const sectionForContract =
      (typeof rawContext.section === "string"
        ? (rawContext.section as BeworkPatchSection)
        : null) ?? input.section ?? mission.section;

    const responseContract = buildMissionResponseContract(input.missionId, {
      section: sectionForContract,
      projectId:
        (typeof project.id === "string" ? project.id : null) ??
        input.projectId ??
        null,
      entityId:
        typeof target.id === "string"
          ? target.id
          : input.entityId ?? "unknown",
      baseVersion:
        typeof target.version === "number"
          ? target.version
          : typeof target.base_version === "number"
            ? target.base_version
            : 1,
      organizationId:
        (typeof organization.id === "string" ? organization.id : null) ??
        input.orgId,
      studyId:
        typeof asRecord(takeoff).study_id === "string"
          ? (asRecord(takeoff).study_id as string)
          : input.studyId ?? null,
      takeoffCodes: takeoffCodes.slice(0, 30),
      quoteExampleLine: quoteLine,
      clientCompany:
        typeof asRecord(asRecord(project).client).company === "string"
          ? (asRecord(asRecord(project).client).company as string)
          : typeof asRecord(asRecord(project).client).name === "string"
            ? (asRecord(asRecord(project).client).name as string)
            : orgMemory.organization?.name,
      siteName: typeof project.title === "string" ? project.title : "Chantier",
      data: asRecord(rawContext.data),
    });

    // Appliquer filtre essential sur lignes non chiffrables (CREATE devis) sans silence :
    if (
      input.missionId === "create_quote_from_takeoff" &&
      !policy.include_non_transferable_takeoff_lines &&
      takeoff &&
      typeof takeoff === "object"
    ) {
      const t = takeoff as {
        lines?: Array<Record<string, unknown>>;
        hypotheses?: unknown;
        checks?: unknown;
      };
      if (Array.isArray(t.lines)) {
        const before = t.lines.length;
        const kept = t.lines.filter((l) => l.transferable !== false);
        const removed = before - kept.length;
        t.lines = kept;
        if (removed > 0) {
          (rawContext as { autonomy_scope_note?: string }).autonomy_scope_note =
            `${removed} ligne(s) indicateur/logistique exclues du détail « essential » — basculez en standard/detailed si besoin.`;
        }
      }
      if (!policy.include_hypotheses_checks) {
        t.hypotheses = [];
        t.checks = [];
      }
    }

    const enriched = enrichContextWithAutonomy({
      context: rawContext,
      mission,
      detailLevel,
      organizationMemory: orgMemory,
      responseContract,
    });

    return {
      ok: true,
      context: enriched.context,
      text: enriched.text,
      meta: enriched.meta,
      missionId: input.missionId,
    };
  } catch (e) {
    const err = e as {
      message?: string;
      code?: string;
      status?: number;
      quoteId?: string;
      studyId?: string;
      planId?: string;
    };
    return {
      ok: false,
      error: err.message ?? "Contexte autonome indisponible",
      code: err.code ?? "CONTEXT_ERROR",
      status: err.status ?? 500,
      extra: {
        quoteId: err.quoteId,
        studyId: err.studyId,
        planId: err.planId,
      },
    };
  }
}

/**
 * Helper API patch universel : section → mission → clipboard autonome.
 */
export async function buildAutonomousClipboardForPatchSection(input: {
  orgId: string;
  section: BeworkPatchSection;
  projectId?: string | null;
  entityId: string;
  purpose?: BeworkPatchContextPurpose | null;
  focusRequirementId?: string | null;
  productUrl?: string | null;
  detailLevel?: BeworkDetailLevel | string | null;
}): Promise<AutonomousClipboardResult | AutonomousClipboardFailure> {
  const missionId = missionIdForPatchSection(input.section);
  return buildAutonomousClipboard({
    missionId,
    orgId: input.orgId,
    projectId: input.projectId,
    entityId: input.entityId,
    section: input.section,
    purpose: input.purpose,
    focusRequirementId: input.focusRequirementId,
    productUrl: input.productUrl,
    detailLevel: input.detailLevel,
  });
}
