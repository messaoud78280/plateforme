/**
 * Gardes chantier / organisation — Phase 8.2.
 * Ne jamais déduire le chantier depuis client/adresse.
 */
import {
  assertSameOrganization,
  assertSameProject,
} from "@/lib/chantier/project-binding";
import type { ImportFormatKind, ImportIssue, RouteImportHints } from "./types";
import { bindingMissingMessageFr } from "./messages";

function asObj(v: unknown): Record<string, unknown> | null {
  return v && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null;
}

export type BindingExtract = {
  projectId: string | null;
  organizationId: string | null;
  entityId: string | null;
  baseVersion: number | null;
  clientLabel: string | null;
  hasExplicitProjectId: boolean;
};

export function extractBindingIds(value: unknown): BindingExtract {
  const o = asObj(value);
  if (!o) {
    return {
      projectId: null,
      organizationId: null,
      entityId: null,
      baseVersion: null,
      clientLabel: null,
      hasExplicitProjectId: false,
    };
  }

  const project =
    asObj(o.project) ??
    null;
  const organization = asObj(o.organization);
  const origin = asObj(o.origin);
  const target = asObj(o.target);
  const client = asObj(o.client) ?? asObj(project?.client);

  const projectId =
    (typeof project?.id === "string" && project.id) ||
    (typeof origin?.project_id === "string" && origin.project_id) ||
    (typeof o.project_id === "string" && o.project_id) ||
    (typeof target?.project_id === "string" && target.project_id) ||
    (typeof target?.create_on_project_id === "string" &&
      target.create_on_project_id) ||
    null;

  const organizationId =
    (typeof organization?.id === "string" && organization.id) ||
    (typeof o.organization_id === "string" && o.organization_id) ||
    null;

  const entityId =
    (typeof target?.id === "string" && target.id) ||
    (typeof origin?.entity_id === "string" && origin.entity_id) ||
    null;

  const baseVersion =
    typeof origin?.base_version === "number"
      ? origin.base_version
      : typeof target?.version === "number"
        ? target.version
        : typeof target?.base_version === "number"
          ? target.base_version
          : null;

  const clientLabel =
    (typeof client?.company === "string" && client.company) ||
    (typeof client?.fullName === "string" && client.fullName) ||
    (typeof client?.name === "string" && client.name) ||
    null;

  return {
    projectId,
    organizationId,
    entityId,
    baseVersion,
    clientLabel,
    hasExplicitProjectId: Boolean(projectId),
  };
}

/**
 * Vérifie org/projet. Pour CREATE sans project_id : exige confirmation via hints.
 */
export function checkBinding(input: {
  format: ImportFormatKind;
  value: unknown;
  hints: RouteImportHints;
  interactionMode: "CREATE" | "MODIFY" | "UNKNOWN";
}): {
  ok: boolean;
  bindingVerified: boolean;
  bindingNote: string | null;
  issues: ImportIssue[];
  binding: BindingExtract;
} {
  const binding = extractBindingIds(input.value);
  const issues: ImportIssue[] = [];
  const openProject = input.hints.openProjectId?.trim() || null;
  const openOrg =
    input.hints.openOrganizationId?.trim() ||
    input.hints.sessionOrganizationId?.trim() ||
    null;
  const originProject = input.hints.originProjectId?.trim() || null;

  if (binding.organizationId && openOrg) {
    const org = assertSameOrganization({
      sessionOrgId: openOrg,
      candidateOrgId: binding.organizationId,
    });
    if (!org.ok) {
      issues.push({
        class: "ORGANIZATION_MISMATCH",
        path: "organization.id",
        message:
          "Cette proposition concerne une autre entreprise. Aucune modification n’a été enregistrée.",
        severity: "error",
        received: binding.organizationId,
        expected: openOrg,
      });
    }
  }

  if (binding.projectId && openProject) {
    const proj = assertSameProject({
      openProjectId: openProject,
      candidateProjectId: binding.projectId,
      allowBothMissing: false,
    });
    if (!proj.ok) {
      issues.push({
        class: "PROJECT_MISMATCH",
        path: "project.id",
        message:
          "Cette proposition concerne un autre chantier. Aucune modification n’a été enregistrée.",
        severity: "error",
        received: binding.projectId,
        expected: openProject,
      });
    }
  }

  // CREATE sans project_id dans le payload
  if (
    input.interactionMode === "CREATE" &&
    !binding.hasExplicitProjectId &&
    (input.format === "bework_quote_bundle_v1" ||
      input.format === "bework_prep_bundle_v1" ||
      input.format === "bework_schedule_ai_v2" ||
      input.format === "bework_schedule_ai_v1" ||
      input.format === "bework_schedule_bundle_v1" ||
      input.format === "bework_technical_bundle_v1")
  ) {
    if (!openProject && !originProject) {
      issues.push({
        class: "BINDING_MISSING",
        path: "project_id",
        message: bindingMissingMessageFr(),
        severity: "error",
      });
      return {
        ok: false,
        bindingVerified: false,
        bindingNote:
          "project_id absent du JSON CREATE — confirmation chantier requise avant validation.",
        issues,
        binding,
      };
    }
    return {
      ok: issues.every((i) => i.severity !== "error"),
      bindingVerified: false,
      bindingNote:
        "Le JSON CREATE ne transporte pas project_id. Le chantier cible est celui ouvert dans BeWork (confirmation requise avant validation). Aucune déduction depuis le client/adresse.",
      issues,
      binding: {
        ...binding,
        projectId: openProject ?? originProject,
      },
    };
  }

  return {
    ok: issues.every((i) => i.severity !== "error"),
    bindingVerified: Boolean(binding.projectId || openProject),
    bindingNote: binding.hasExplicitProjectId
      ? "Identifiants projet/organisation présents dans le JSON."
      : null,
    issues,
    binding,
  };
}
