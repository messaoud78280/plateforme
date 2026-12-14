/**
 * routeImportPayload — routeur central d’import JSON ChatGPT (Phase 8.2).
 * Délègue aux parseurs existants. Aucune écriture.
 */
import { parseBeworkQuoteBundle } from "@/lib/commercial/chatgpt-bundle/parse";
import { parseBeworkPatch } from "@/lib/bework-patch/parse";
import { parsePrepJsonText } from "@/lib/preparation/bundle/parse";
import { parseAiScheduleBundle } from "@/lib/schedule-domain/ai-contract";
import { parseSurveyJsonRaw } from "@/lib/site-visits/survey-apply";
import { parseBeworkScheduleBundle } from "@/lib/bework-context/adapt-planning-create";
import { resolveSingleJsonBlock } from "./extract-json";
import {
  detectFormatKind,
  detectInteractionMode,
  isWrongContextFormat,
  labelFrForFormat,
  moduleForFormat,
  roleForFormat,
} from "./detect-format";
import {
  contentFingerprint,
  extractPatchId,
  extractProposalId,
} from "./content-hash";
import { checkBinding } from "./binding-guards";
import { buildInstructionsToCopyBack } from "./instructions-to-copy-back";
import {
  WRONG_CONTEXT_ACTIONS,
  WRONG_CONTEXT_MESSAGE_FR,
  ambiguousBlocksMessageFr,
  crossModuleMessageFr,
  dbUnavailableMessageFr,
  duplicateMessageFr,
} from "./messages";
import type {
  HarmonizedPreviewSummary,
  ImportErrorClass,
  ImportFormatKind,
  ImportIssue,
  RouteImportHints,
  RouteImportResult,
} from "./types";

function emptySummary(
  partial?: Partial<HarmonizedPreviewSummary>,
): HarmonizedPreviewSummary {
  return {
    document_type: "unknown",
    document_label_fr: "Inconnu",
    interaction_mode: "UNKNOWN",
    project_id: null,
    organization_id: null,
    client_label: null,
    line_count: null,
    added_count: null,
    modified_count: null,
    deleted_count: null,
    missing_information: [],
    warnings: [],
    blocking_errors: [],
    impacts: [],
    content_fingerprint: null,
    proposal_id: null,
    patch_id: null,
    binding_verified: false,
    binding_note: null,
    ...partial,
  };
}

function issue(
  cls: ImportErrorClass,
  path: string,
  message: string,
  severity: "error" | "warn" = "error",
  extra?: { received?: unknown; expected?: unknown },
): ImportIssue {
  return {
    class: cls,
    path,
    message,
    severity,
    received: extra?.received,
    expected: extra?.expected,
  };
}

type DelegateOk = {
  ok: true;
  parsed: unknown;
  warnings: string[];
  lineCount: number | null;
  added: number | null;
  modified: number | null;
  deleted: number | null;
};

type DelegateFail = {
  ok: false;
  issues: ImportIssue[];
};

function delegateParse(
  format: ImportFormatKind,
  rawJson: string,
  value: unknown,
): DelegateOk | DelegateFail {
  switch (format) {
    case "bework_quote_bundle_v1": {
      const r = parseBeworkQuoteBundle(rawJson);
      if (!r.ok) {
        return {
          ok: false,
          issues: r.errors.map((e) =>
            issue("VALIDATION", e.path, e.message, "error"),
          ),
        };
      }
      const lineCount = r.bundle.sections.reduce(
        (n, s) => n + s.items.length,
        0,
      );
      return {
        ok: true,
        parsed: r.bundle,
        warnings: [
          ...r.warnings.map((w) => w.message),
          ...r.bundle.warnings,
        ],
        lineCount,
        added: lineCount,
        modified: 0,
        deleted: 0,
      };
    }
    case "bework_patch_v1": {
      const r = parseBeworkPatch(value);
      if (!r.ok) {
        return {
          ok: false,
          issues: r.errors.map((e) =>
            issue(
              e.code === "VERSION_CONFLICT"
                ? "VERSION_CONFLICT"
                : "VALIDATION",
              e.path ?? "root",
              e.message,
              "error",
              { received: e.received, expected: e.expected },
            ),
          ),
        };
      }
      const ops = r.patch.operations ?? [];
      const deleted = ops.filter((o) =>
        String((o as { op?: string }).op ?? "").startsWith("delete"),
      ).length;
      const added = ops.filter((o) =>
        String((o as { op?: string }).op ?? "").startsWith("add"),
      ).length;
      const modified = ops.length - deleted - added;
      return {
        ok: true,
        parsed: r.patch,
        warnings: r.warnings.map((w) => w.message),
        lineCount: ops.length,
        added,
        modified: Math.max(0, modified),
        deleted,
      };
    }
    case "bework_prep_bundle_v1":
    case "bework_foundations_demo_bundle_v1":
    case "bework_takeoff_bundle_v1": {
      const r = parsePrepJsonText(rawJson);
      if (!r.ok) {
        return {
          ok: false,
          issues: r.issues
            .filter((e) => e.severity === "error")
            .map((e) => issue("VALIDATION", e.path, e.message, "error")),
        };
      }
      return {
        ok: true,
        parsed: r.bundle,
        warnings: r.issues
          .filter((i) => i.severity === "warn")
          .map((i) => i.message),
        lineCount: r.bundle.lines.length,
        added: r.bundle.lines.length,
        modified: 0,
        deleted: 0,
      };
    }
    case "bework_schedule_ai_v2":
    case "bework_schedule_ai_v1": {
      const r = parseAiScheduleBundle(value);
      if (!r.ok) {
        return {
          ok: false,
          issues: r.issues.map((i) =>
            issue("VALIDATION", i.path || "root", i.message, "error"),
          ),
        };
      }
      return {
        ok: true,
        parsed: r.bundle,
        warnings: [],
        lineCount: r.inputActivityCount,
        added: r.inputActivityCount,
        modified: 0,
        deleted: 0,
      };
    }
    case "bework_schedule_bundle_v1": {
      try {
        const parsed = parseBeworkScheduleBundle(rawJson);
        const steps = parsed.bundle.workflow?.steps?.length ?? 0;
        return {
          ok: true,
          parsed: parsed.bundle,
          warnings: parsed.warnings ?? [],
          lineCount: steps,
          added: steps,
          modified: 0,
          deleted: 0,
        };
      } catch (e) {
        return {
          ok: false,
          issues: [
            issue(
              "VALIDATION",
              "root",
              e instanceof Error ? e.message : "Planning legacy invalide",
            ),
          ],
        };
      }
    }
    case "bework_site_survey_v1": {
      const r = parseSurveyJsonRaw(rawJson);
      if (!r.ok) {
        return {
          ok: false,
          issues: [issue("VALIDATION", "root", r.error)],
        };
      }
      return {
        ok: true,
        parsed: r.survey,
        warnings: [],
        lineCount: null,
        added: null,
        modified: null,
        deleted: 0,
      };
    }
    case "bework_quote_patch_v1":
    case "bework_prep_patch_v1": {
      return {
        ok: false,
        issues: [
          issue(
            "FORMAT_MISMATCH",
            "format",
            `Ancien format « ${format} » — écritures désactivées. Utilisez bework_patch_v1 via le correcteur BeWork.`,
            "error",
            { received: format, expected: "bework_patch_v1" },
          ),
        ],
      };
    }
    case "bework_technical_bundle_v1": {
      // Accept structure minimale — import dédié existe ailleurs
      const o = value as Record<string, unknown>;
      if (o.format !== "bework_technical_bundle_v1") {
        return {
          ok: false,
          issues: [
            issue("FORMAT_MISMATCH", "format", "Format technical bundle attendu"),
          ],
        };
      }
      return {
        ok: true,
        parsed: value,
        warnings: [],
        lineCount: null,
        added: null,
        modified: null,
        deleted: 0,
      };
    }
    case "bework_site_report_v1":
    case "bework_ppsps_v1": {
      return {
        ok: true,
        parsed: value,
        warnings: [],
        lineCount: null,
        added: null,
        modified: null,
        deleted: 0,
      };
    }
    default:
      return {
        ok: false,
        issues: [
          issue(
            "FORMAT_MISMATCH",
            "format",
            `Format « ${format} » non importable comme réponse ChatGPT.`,
            "error",
            { received: format },
          ),
        ],
      };
  }
}

function expectedFormatForModule(
  module: RouteImportHints["expectedModule"],
): ImportFormatKind | null {
  switch (module) {
    case "QUOTE":
      return "bework_quote_bundle_v1";
    case "TAKEOFF":
      return "bework_prep_bundle_v1";
    case "PLANNING":
      return "bework_schedule_ai_v2";
    case "VISIT":
      return "bework_site_survey_v1";
    case "PATCH":
    case "SUPPLY":
      return "bework_patch_v1";
    case "REPORT":
      return "bework_site_report_v1";
    default:
      return null;
  }
}

/**
 * Point d’entrée unique — analyse un collage sans écriture.
 */
export function routeImportPayload(
  rawInput: string,
  hints: RouteImportHints = {},
): RouteImportResult {
  if (hints.simulateDbUnavailable) {
    return {
      ok: false,
      status: "SERVER_DB_UNAVAILABLE",
      format: null,
      role: null,
      interaction_mode: "UNKNOWN",
      selected_block_index: null,
      issues: [
        issue("SERVER_DB", "database", dbUnavailableMessageFr(), "error"),
      ],
      summary: null,
      content_fingerprint: null,
    };
  }

  const resolved = resolveSingleJsonBlock(rawInput ?? "");

  if (resolved.ambiguous) {
    return {
      ok: false,
      status: "NEED_BLOCK_SELECTION",
      format: null,
      role: null,
      interaction_mode: "UNKNOWN",
      selected_block_index: null,
      blocks: resolved.blocks,
      issues: [
        issue(
          "AMBIGUOUS_BLOCKS",
          "root",
          ambiguousBlocksMessageFr(
            resolved.blocks.filter((b) => b.parseable).length,
          ),
        ),
      ],
      summary: null,
      content_fingerprint: null,
    };
  }

  if (!resolved.selected) {
    const correction = buildInstructionsToCopyBack({
      missionId: hints.missionId,
      missionTitleFr: hints.missionTitleFr,
      expectedFormat:
        hints.expectedFormat ??
        expectedFormatForModule(hints.expectedModule) ??
        null,
      issues: [
        issue(
          "JSON_SYNTAX",
          "root",
          "Aucun JSON objet valide n’a été trouvé dans le collage.",
        ),
      ],
      hints,
    });
    return {
      ok: false,
      status: "REFUSED",
      format: null,
      role: null,
      interaction_mode: "UNKNOWN",
      selected_block_index: null,
      blocks: resolved.blocks,
      issues: [
        issue(
          "JSON_SYNTAX",
          "root",
          "JSON illisible ou absent. Collez la réponse ChatGPT (objet JSON), pas un texte libre.",
        ),
      ],
      summary: null,
      correction: {
        text: correction,
        mission_id: hints.missionId ?? null,
        expected_format:
          hints.expectedFormat ??
          expectedFormatForModule(hints.expectedModule) ??
          null,
      },
      content_fingerprint: null,
    };
  }

  const block = resolved.selected;
  let value: unknown;
  try {
    value = JSON.parse(block.raw);
  } catch {
    return {
      ok: false,
      status: "REFUSED",
      format: null,
      role: null,
      interaction_mode: "UNKNOWN",
      selected_block_index: block.index,
      issues: [
        issue("JSON_SYNTAX", "root", "Le bloc sélectionné n’est pas un JSON valide."),
      ],
      summary: null,
      content_fingerprint: null,
    };
  }

  const format = detectFormatKind(value);
  const role = roleForFormat(format);
  const interaction_mode = detectInteractionMode(format, value);
  const fp = contentFingerprint(value);
  const proposalId = extractProposalId(value);
  const patchId = extractPatchId(value);

  // Mauvais contexte collé
  if (isWrongContextFormat(format) || role === "chatgpt_context_not_importable") {
    return {
      ok: false,
      status: "WRONG_CONTEXT",
      format,
      role,
      interaction_mode,
      selected_block_index: block.index,
      issues: [
        issue("WRONG_CONTEXT_PASTED", "root", WRONG_CONTEXT_MESSAGE_FR),
      ],
      summary: emptySummary({
        document_type: format,
        document_label_fr: labelFrForFormat(format),
        interaction_mode,
        content_fingerprint: fp,
      }),
      wrong_context: {
        message_fr: WRONG_CONTEXT_MESSAGE_FR,
        actions: [...WRONG_CONTEXT_ACTIONS],
      },
      content_fingerprint: fp,
    };
  }

  if (role === "internal_not_importable") {
    const issues = [
      issue(
        "FORMAT_MISMATCH",
        "format",
        `« ${format} » est un format interne BeWork, pas une réponse ChatGPT importable.`,
      ),
    ];
    return {
      ok: false,
      status: "REFUSED",
      format,
      role,
      interaction_mode,
      selected_block_index: block.index,
      issues,
      summary: null,
      correction: {
        text: buildInstructionsToCopyBack({
          missionId: hints.missionId,
          missionTitleFr: hints.missionTitleFr,
          expectedFormat:
            hints.expectedFormat ??
            expectedFormatForModule(hints.expectedModule),
          issues,
          previousResponse: value,
          hints,
        }),
        mission_id: hints.missionId ?? null,
        expected_format:
          hints.expectedFormat ??
          expectedFormatForModule(hints.expectedModule) ??
          null,
      },
      content_fingerprint: fp,
    };
  }

  // Idempotence
  if (
    (hints.appliedContentFingerprints ?? []).includes(fp) ||
    (patchId && (hints.appliedPatchIds ?? []).includes(patchId)) ||
    (proposalId && (hints.appliedProposalIds ?? []).includes(proposalId))
  ) {
    const kind = patchId
      ? "patch_id"
      : proposalId
        ? "proposal_id"
        : "content";
    const certain = kind !== "content" || Boolean(fp);
    return {
      ok: true,
      status: "DUPLICATE",
      format,
      role,
      interaction_mode,
      selected_block_index: block.index,
      parsed: value,
      summary: emptySummary({
        document_type: format,
        document_label_fr: labelFrForFormat(format),
        interaction_mode,
        content_fingerprint: fp,
        proposal_id: proposalId,
        patch_id: patchId,
        warnings: [duplicateMessageFr(certain)],
      }),
      issues: [
        issue("DUPLICATE_CONTENT", "root", duplicateMessageFr(certain), "warn"),
      ],
      duplicate: {
        kind,
        message_fr: duplicateMessageFr(certain),
        certain,
      },
      content_fingerprint: fp,
    };
  }

  // Protection devis accepté — ne pas créer un nouveau bundle sur devis ACCEPTED
  if (
    hints.quoteStatus === "ACCEPTED" &&
    (format === "bework_quote_bundle_v1" ||
      (format === "bework_patch_v1" && hints.expectedModule === "QUOTE"))
  ) {
    const acceptIssues = [
      issue(
        "AUTHORIZATION",
        "quote.status",
        "Ce devis est accepté. BeWork refuse d’écraser un devis accepté via import ChatGPT. Créez un avenant ou utilisez un parcours dédié.",
        "error",
        { received: "ACCEPTED" },
      ),
    ];
    return {
      ok: false,
      status: "REFUSED",
      format,
      role,
      interaction_mode,
      selected_block_index: block.index,
      issues: acceptIssues,
      summary: emptySummary({
        document_type: format,
        document_label_fr: labelFrForFormat(format),
        interaction_mode,
        content_fingerprint: fp,
        blocking_errors: acceptIssues.map((i) => i.message),
      }),
      correction: {
        text: buildInstructionsToCopyBack({
          missionId: hints.missionId,
          missionTitleFr: hints.missionTitleFr,
          expectedFormat: "bework_patch_v1",
          issues: acceptIssues,
          previousResponse: value,
          preserveNote:
            "Ne proposez pas d’écraser le devis accepté. Limitez-vous à un diagnostic ou à un avenant si demandé explicitement.",
          hints,
        }),
        mission_id: hints.missionId ?? null,
        expected_format: "bework_patch_v1",
      },
      content_fingerprint: fp,
    };
  }

  const delegated = delegateParse(format, block.raw, value);
  if (!delegated.ok) {
    const expected =
      hints.expectedFormat ?? expectedFormatForModule(hints.expectedModule);
    return {
      ok: false,
      status: "REFUSED",
      format,
      role,
      interaction_mode,
      selected_block_index: block.index,
      issues: delegated.issues,
      summary: emptySummary({
        document_type: format,
        document_label_fr: labelFrForFormat(format),
        interaction_mode,
        content_fingerprint: fp,
        blocking_errors: delegated.issues.map((i) => i.message),
      }),
      correction: {
        text: buildInstructionsToCopyBack({
          missionId: hints.missionId,
          missionTitleFr: hints.missionTitleFr,
          expectedFormat: expected ?? format,
          issues: delegated.issues,
          previousResponse: value,
          identifiers: {
            open_project_id: hints.openProjectId ?? null,
            open_organization_id: hints.openOrganizationId ?? null,
          },
          hints,
        }),
        mission_id: hints.missionId ?? null,
        expected_format: expected ?? format,
      },
      content_fingerprint: fp,
    };
  }

  const binding = checkBinding({
    format,
    value: delegated.parsed,
    hints,
    interactionMode: interaction_mode,
  });
  if (!binding.ok) {
    return {
      ok: false,
      status: "REFUSED",
      format,
      role,
      interaction_mode,
      selected_block_index: block.index,
      issues: binding.issues,
      summary: emptySummary({
        document_type: format,
        document_label_fr: labelFrForFormat(format),
        interaction_mode,
        project_id: binding.binding.projectId,
        organization_id: binding.binding.organizationId,
        client_label: binding.binding.clientLabel,
        content_fingerprint: fp,
        binding_verified: false,
        binding_note: binding.bindingNote,
        blocking_errors: binding.issues.map((i) => i.message),
      }),
      correction: {
        text: buildInstructionsToCopyBack({
          missionId: hints.missionId,
          missionTitleFr: hints.missionTitleFr,
          expectedFormat: format,
          issues: binding.issues,
          previousResponse: value,
          identifiers: {
            project_id: hints.openProjectId,
            organization_id: hints.openOrganizationId,
          },
          hints,
        }),
        mission_id: hints.missionId ?? null,
        expected_format: format,
      },
      content_fingerprint: fp,
    };
  }

  // Cross-module : format valide ≠ bouton attendu
  const expectedModule = hints.expectedModule ?? null;
  const detectedModule = moduleForFormat(format);
  const cross =
    expectedModule &&
    expectedModule !== "ANY" &&
    expectedModule !== "PATCH" &&
    detectedModule !== "ANY" &&
    detectedModule !== expectedModule &&
    !(expectedModule === "PATCH" && format === "bework_patch_v1");

  // Patch dans un module sectionnel = OK
  const isCross =
    Boolean(cross) &&
    !(format === "bework_patch_v1" && expectedModule) &&
    !(
      expectedModule === "PLANNING" &&
      (format === "bework_schedule_ai_v1" ||
        format === "bework_schedule_bundle_v1")
    );

  const summary = emptySummary({
    document_type: format,
    document_label_fr: labelFrForFormat(format),
    interaction_mode,
    project_id: binding.binding.projectId ?? hints.openProjectId ?? null,
    organization_id:
      binding.binding.organizationId ?? hints.openOrganizationId ?? null,
    client_label: binding.binding.clientLabel,
    line_count: delegated.lineCount,
    added_count: delegated.added,
    modified_count: delegated.modified,
    deleted_count: delegated.deleted,
    warnings: delegated.warnings,
    content_fingerprint: fp,
    proposal_id: proposalId,
    patch_id: patchId,
    binding_verified: binding.bindingVerified,
    binding_note: binding.bindingNote,
    impacts: isCross
      ? [
          `Réponse détectée pour le module ${detectedModule} alors que l’espace ouvert est ${expectedModule}.`,
        ]
      : [],
  });

  if (isCross) {
    return {
      ok: true,
      status: "CROSS_MODULE_REDIRECT",
      format,
      role,
      interaction_mode,
      selected_block_index: block.index,
      parsed: delegated.parsed,
      summary,
      issues: binding.issues,
      cross_module: {
        detected_module: detectedModule,
        message_fr: crossModuleMessageFr({
          detectedLabel: labelFrForFormat(format),
          expectedModule,
        }),
        suggest_open_preview: true,
      },
      content_fingerprint: fp,
    };
  }

  // Version planning legacy dans parcours V2 → avertissement mais prêt
  const issues: ImportIssue[] = [...binding.issues];
  if (
    hints.expectedModule === "PLANNING" &&
    (format === "bework_schedule_ai_v1" ||
      format === "bework_schedule_bundle_v1")
  ) {
    issues.push(
      issue(
        "VERSION_MISMATCH",
        "format",
        format === "bework_schedule_bundle_v1"
          ? "Format legacy bework_schedule_bundle_v1 détecté — le parcours principal attend bework_schedule_ai_v2."
          : "Format bework_schedule_ai_v1 détecté — V2 est le parcours principal.",
        "warn",
        { received: format, expected: "bework_schedule_ai_v2" },
      ),
    );
  }

  return {
    ok: true,
    status: "READY_FOR_PREVIEW",
    format,
    role,
    interaction_mode,
    selected_block_index: block.index,
    parsed: delegated.parsed,
    summary,
    issues,
    content_fingerprint: fp,
  };
}

/** Alias demandé dans le brief. */
export const routeImportPayloadAlias = routeImportPayload;
