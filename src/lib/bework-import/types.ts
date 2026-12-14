/**
 * Types — import universel JSON Phase 8.2.
 */

export type ImportFormatKind =
  | "bework_chatgpt_context_v1"
  | "bework_project_context_v1"
  | "bework_project_identity_v1"
  | "bework_patch_v1"
  | "bework_quote_bundle_v1"
  | "bework_quote_patch_v1"
  | "bework_quote_context_v1"
  | "bework_prep_bundle_v1"
  | "bework_prep_patch_v1"
  | "bework_schedule_ai_v2"
  | "bework_schedule_ai_v1"
  | "bework_schedule_bundle_v1"
  | "bework_technical_bundle_v1"
  | "bework_site_survey_v1"
  | "bework_site_report_v1"
  | "bework_ppsps_v1"
  | "bework_metre_chatgpt_context_v1"
  | "bework_foundations_demo_bundle_v1"
  | "bework_takeoff_bundle_v1"
  | "bework_workflow_bundle_v1"
  | "bework_resources_bundle_v1"
  | "bework_prep_legacy_v0"
  | "bework_global_metre_v1"
  | "bework_exchange_response_v1"
  | "unknown";

export type ImportRole =
  | "chatgpt_response_importable"
  | "chatgpt_context_not_importable"
  | "internal_not_importable"
  | "legacy_adaptable"
  | "legacy_gated"
  | "unknown";

export type InteractionModeDetected = "CREATE" | "MODIFY" | "UNKNOWN";

export type ImportErrorClass =
  | "JSON_SYNTAX"
  | "WRONG_CONTEXT_PASTED"
  | "FORMAT_MISMATCH"
  | "VERSION_MISMATCH"
  | "AMBIGUOUS_BLOCKS"
  | "BINDING_MISSING"
  | "PROJECT_MISMATCH"
  | "ORGANIZATION_MISMATCH"
  | "VERSION_CONFLICT"
  | "DUPLICATE_CONTENT"
  | "VALIDATION"
  | "AUTHORIZATION"
  | "SERVER_DB"
  | "TECHNICAL";

export type DetectedJsonBlock = {
  index: number;
  raw: string;
  start: number;
  end: number;
  format: ImportFormatKind | null;
  parseable: boolean;
};

export type ImportIssue = {
  class: ImportErrorClass;
  path: string;
  message: string;
  severity: "error" | "warn";
  received?: unknown;
  expected?: unknown;
};

export type HarmonizedPreviewSummary = {
  document_type: ImportFormatKind | "unknown";
  document_label_fr: string;
  interaction_mode: InteractionModeDetected;
  project_id: string | null;
  organization_id: string | null;
  client_label: string | null;
  line_count: number | null;
  added_count: number | null;
  modified_count: number | null;
  deleted_count: number | null;
  missing_information: string[];
  warnings: string[];
  blocking_errors: string[];
  impacts: string[];
  content_fingerprint: string | null;
  proposal_id: string | null;
  patch_id: string | null;
  binding_verified: boolean;
  binding_note: string | null;
};

export type RouteImportHints = {
  /** Module / bouton d’où l’utilisateur colle (peut différer du format détecté). */
  expectedModule?:
    | "QUOTE"
    | "TAKEOFF"
    | "PLANNING"
    | "VISIT"
    | "SUPPLY"
    | "PATCH"
    | "REPORT"
    | "NOTICE"
    | "ANY"
    | null;
  expectedFormat?: ImportFormatKind | null;
  openProjectId?: string | null;
  openOrganizationId?: string | null;
  sessionOrganizationId?: string | null;
  /** Fingerprints déjà appliqués (idempotence). */
  appliedContentFingerprints?: string[];
  appliedPatchIds?: string[];
  appliedProposalIds?: string[];
  /** Mission Phase 8.1 si connue. */
  missionId?: string | null;
  missionTitleFr?: string | null;
  /** Contexte d’origine (pour binding CREATE sans project_id). */
  originContextFingerprint?: string | null;
  originProjectId?: string | null;
  originOrganizationId?: string | null;
  /** Devis accepté cible (protection). */
  quoteStatus?: string | null;
  /** Simuler indisponibilité DB. */
  simulateDbUnavailable?: boolean;
};

export type RouteImportResult =
  | {
      ok: true;
      status: "READY_FOR_PREVIEW" | "CROSS_MODULE_REDIRECT" | "DUPLICATE";
      format: ImportFormatKind;
      role: ImportRole;
      interaction_mode: InteractionModeDetected;
      selected_block_index: number;
      parsed: unknown;
      summary: HarmonizedPreviewSummary;
      issues: ImportIssue[];
      cross_module?: {
        detected_module: string;
        message_fr: string;
        suggest_open_preview: boolean;
      };
      duplicate?: {
        kind: "content" | "patch_id" | "proposal_id";
        message_fr: string;
        certain: boolean;
      };
      content_fingerprint: string;
    }
  | {
      ok: false;
      status:
        | "NEED_BLOCK_SELECTION"
        | "REFUSED"
        | "WRONG_CONTEXT"
        | "SERVER_DB_UNAVAILABLE";
      format: ImportFormatKind | null;
      role: ImportRole | null;
      interaction_mode: InteractionModeDetected;
      selected_block_index: number | null;
      blocks?: DetectedJsonBlock[];
      issues: ImportIssue[];
      summary: HarmonizedPreviewSummary | null;
      wrong_context?: {
        message_fr: string;
        actions: Array<"recopy_context" | "paste_response" | "view_instructions">;
      };
      correction?: {
        text: string;
        mission_id: string | null;
        expected_format: string | null;
      };
      content_fingerprint: string | null;
    };
