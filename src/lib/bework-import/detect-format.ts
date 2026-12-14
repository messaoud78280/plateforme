/**
 * Détection du format BeWork depuis un objet JSON déjà parsé.
 */
import type { ImportFormatKind, ImportRole, InteractionModeDetected } from "./types";

function asObj(v: unknown): Record<string, unknown> | null {
  return v && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null;
}

function tag(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t || null;
}

export function detectFormatKind(value: unknown): ImportFormatKind {
  const o = asObj(value);
  if (!o) return "unknown";

  const format = tag(o.format) ?? tag(o.type);
  if (!format) {
    // Heuristiques non ambiguës
    if (Array.isArray(o.sections) && (o.client != null || o.quote != null)) {
      return "bework_quote_bundle_v1";
    }
    if (Array.isArray(o.activities) && o.activities.length >= 0) {
      return "bework_schedule_ai_v2";
    }
    if (Array.isArray(o.operations) && o.origin != null) {
      return "bework_patch_v1";
    }
    return "unknown";
  }

  const known: ImportFormatKind[] = [
    "bework_chatgpt_context_v1",
    "bework_project_context_v1",
    "bework_project_identity_v1",
    "bework_patch_v1",
    "bework_quote_bundle_v1",
    "bework_quote_patch_v1",
    "bework_quote_context_v1",
    "bework_prep_bundle_v1",
    "bework_prep_patch_v1",
    "bework_schedule_ai_v2",
    "bework_schedule_ai_v1",
    "bework_schedule_bundle_v1",
    "bework_technical_bundle_v1",
    "bework_site_survey_v1",
    "bework_site_report_v1",
    "bework_ppsps_v1",
    "bework_metre_chatgpt_context_v1",
    "bework_foundations_demo_bundle_v1",
    "bework_takeoff_bundle_v1",
    "bework_workflow_bundle_v1",
    "bework_resources_bundle_v1",
    "bework_prep_legacy_v0",
    "bework_global_metre_v1",
    "bework_exchange_response_v1",
  ];
  if ((known as string[]).includes(format)) return format as ImportFormatKind;
  return "unknown";
}

export function roleForFormat(format: ImportFormatKind): ImportRole {
  switch (format) {
    case "bework_patch_v1":
    case "bework_quote_bundle_v1":
    case "bework_prep_bundle_v1":
    case "bework_schedule_ai_v2":
    case "bework_schedule_ai_v1":
    case "bework_schedule_bundle_v1":
    case "bework_technical_bundle_v1":
    case "bework_site_survey_v1":
    case "bework_site_report_v1":
    case "bework_ppsps_v1":
    case "bework_exchange_response_v1":
      return "chatgpt_response_importable";
    case "bework_foundations_demo_bundle_v1":
    case "bework_takeoff_bundle_v1":
    case "bework_workflow_bundle_v1":
    case "bework_resources_bundle_v1":
    case "bework_prep_legacy_v0":
      return "legacy_adaptable";
    case "bework_quote_patch_v1":
    case "bework_prep_patch_v1":
      return "legacy_gated";
    case "bework_chatgpt_context_v1":
    case "bework_metre_chatgpt_context_v1":
    case "bework_quote_context_v1":
      return "chatgpt_context_not_importable";
    case "bework_project_context_v1":
    case "bework_project_identity_v1":
    case "bework_global_metre_v1":
      return "internal_not_importable";
    default:
      return "unknown";
  }
}

export function labelFrForFormat(format: ImportFormatKind): string {
  switch (format) {
    case "bework_quote_bundle_v1":
      return "Devis commercial (création)";
    case "bework_prep_bundle_v1":
      return "Métré / étude (création)";
    case "bework_patch_v1":
      return "Modifications chantier (patch)";
    case "bework_schedule_ai_v2":
      return "Planning prévisionnel V2";
    case "bework_schedule_ai_v1":
      return "Planning prévisionnel V1";
    case "bework_schedule_bundle_v1":
      return "Planning (format legacy)";
    case "bework_site_survey_v1":
      return "Visite technique";
    case "bework_site_report_v1":
      return "Compte rendu chantier";
    case "bework_ppsps_v1":
      return "PPSPS";
    case "bework_technical_bundle_v1":
      return "Étude technique";
    case "bework_chatgpt_context_v1":
      return "Contexte BeWork pour ChatGPT";
    case "bework_metre_chatgpt_context_v1":
      return "Contexte métré (legacy)";
    default:
      return format;
  }
}

export function detectInteractionMode(
  format: ImportFormatKind,
  value: unknown,
): InteractionModeDetected {
  const o = asObj(value);
  if (o?.interaction_mode === "CREATE") return "CREATE";
  if (o?.interaction_mode === "MODIFY") return "MODIFY";
  switch (format) {
    case "bework_patch_v1":
    case "bework_quote_patch_v1":
    case "bework_prep_patch_v1":
      return "MODIFY";
    case "bework_quote_bundle_v1":
    case "bework_prep_bundle_v1":
    case "bework_schedule_ai_v1":
    case "bework_schedule_ai_v2":
    case "bework_schedule_bundle_v1":
    case "bework_technical_bundle_v1":
    case "bework_site_survey_v1":
      return "CREATE";
    default:
      return "UNKNOWN";
  }
}

export function moduleForFormat(format: ImportFormatKind): string {
  switch (format) {
    case "bework_quote_bundle_v1":
    case "bework_quote_patch_v1":
      return "QUOTE";
    case "bework_prep_bundle_v1":
    case "bework_prep_patch_v1":
    case "bework_takeoff_bundle_v1":
      return "TAKEOFF";
    case "bework_schedule_ai_v1":
    case "bework_schedule_ai_v2":
    case "bework_schedule_bundle_v1":
      return "PLANNING";
    case "bework_site_survey_v1":
      return "VISIT";
    case "bework_site_report_v1":
      return "REPORT";
    case "bework_ppsps_v1":
      return "NOTICE";
    case "bework_patch_v1": {
      return "PATCH";
    }
    default:
      return "ANY";
  }
}

export function isWrongContextFormat(format: ImportFormatKind): boolean {
  return (
    format === "bework_chatgpt_context_v1" ||
    format === "bework_metre_chatgpt_context_v1" ||
    format === "bework_quote_context_v1" ||
    format === "bework_project_context_v1"
  );
}
