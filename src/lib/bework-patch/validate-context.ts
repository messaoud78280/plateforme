/**
 * Validation contextuelle (lecture seule) — aucune écriture.
 * Compare un patch parsé à un snapshot de contexte / versions fourni.
 * P0.4 — organisation, chantier, version, cible et opérations autorisées.
 */
import { err, warn, type BeworkPatchIssue } from "@/lib/bework-patch/errors";
import type {
  BeworkChatgptContextV1,
  BeworkPatchV1,
} from "@/lib/bework-patch/types";
import {
  assertSameOrganization,
  assertSameProject,
} from "@/lib/chantier/project-binding";

export type PatchContextSnapshot = {
  organizationId: string;
  /** Null / vide autorisé pour VISIT autonome. */
  projectId: string | null;
  /** Version actuelle de l’entité d’origine. */
  currentVersion: number;
  /** IDs déjà appliqués (idempotence). */
  appliedPatchIds?: string[];
  /** Paires id↔code connues pour détection mismatch. */
  idCodePairs?: Array<{ id: string; code: string; kind: string }>;
  /** Entités contractuelles (devis ACCEPTED, etc.). */
  protectedEntityIds?: string[];
  /**
   * Identifiants connus du périmètre ouvert (lignes, tâches, items…).
   * Si fourni, toute cible hors liste est refusée.
   */
  allowedTargetIds?: string[];
};

export type ValidatePatchContextResult = {
  ok: boolean;
  errors: BeworkPatchIssue[];
  warnings: BeworkPatchIssue[];
  code?:
    | "VERSION_CONFLICT"
    | "DUPLICATE_PATCH"
    | "PROJECT_MISMATCH"
    | "ORGANIZATION_MISMATCH"
    | "INVALID";
};

/**
 * Valide un patch contre un snapshot (pas d’accès DB obligatoire).
 * VERSION : strict — mismatch = BLOCKED (pas de force V1).
 */
export function validatePatchContext(
  patch: BeworkPatchV1,
  snapshot: PatchContextSnapshot,
): ValidatePatchContextResult {
  const errors: BeworkPatchIssue[] = [];
  const warnings: BeworkPatchIssue[] = [];

  const patchProject = patch.origin.project_id?.trim() || null;
  const snapProject = snapshot.projectId?.trim() || null;
  const visitStandalone = patch.origin.section === "VISIT";
  if (visitStandalone) {
    const projectCheck = assertSameProject({
      openProjectId: snapProject,
      candidateProjectId: patchProject,
      allowBothMissing: true,
    });
    if (
      !projectCheck.ok &&
      projectCheck.code === "PROJECT_MISMATCH" &&
      patchProject &&
      snapProject
    ) {
      errors.push(
        err(
          "PROJECT_MISMATCH",
          "origin.project_id",
          "Cette proposition concerne un autre chantier. Aucune modification n’a été enregistrée.",
        ),
      );
      return { ok: false, errors, warnings, code: "PROJECT_MISMATCH" };
    }
  } else {
    const projectCheck = assertSameProject({
      openProjectId: snapProject,
      candidateProjectId: patchProject,
      allowBothMissing: false,
    });
    if (!projectCheck.ok) {
      errors.push(
        err(
          "PROJECT_MISMATCH",
          "origin.project_id",
          projectCheck.message,
        ),
      );
      return { ok: false, errors, warnings, code: "PROJECT_MISMATCH" };
    }
  }

  if (patch.origin.base_version !== snapshot.currentVersion) {
    errors.push(
      err(
        "VERSION_CONFLICT",
        "origin.base_version",
        `Cette section a été modifiée depuis la création du bloc JSON (version actuelle ${snapshot.currentVersion}, patch basé sur v${patch.origin.base_version}). Copiez à nouveau le contexte ChatGPT.`,
      ),
    );
    return { ok: false, errors, warnings, code: "VERSION_CONFLICT" };
  }

  if (snapshot.appliedPatchIds?.includes(patch.patch_id)) {
    errors.push(
      err(
        "DUPLICATE_PATCH",
        "patch_id",
        "Cette modification a déjà été appliquée.",
      ),
    );
    return { ok: false, errors, warnings, code: "DUPLICATE_PATCH" };
  }

  // Cohérence ID + code quand les deux sont fournis
  for (let i = 0; i < patch.operations.length; i++) {
    const op = patch.operations[i]!;
    const t = op.target;
    const id =
      t.id ??
      t.item_id ??
      t.line_id ??
      t.task_id ??
      t.parameter_id ??
      t.measurement_id ??
      null;
    const code =
      t.code ?? t.line_code ?? t.step_code ?? t.parameter_key ?? null;
    if (id && code && snapshot.idCodePairs?.length) {
      const pair = snapshot.idCodePairs.find((p) => p.id === id);
      if (pair && pair.code !== code) {
        errors.push(
          err(
            "TARGET_ID_CODE_MISMATCH",
            `operations[${i}].target`,
            `ID « ${id} » ne correspond plus au code « ${code} » (code actuel : ${pair.code}).`,
          ),
        );
      }
    }

    if (
      snapshot.protectedEntityIds?.length &&
      ((t.quote_id && snapshot.protectedEntityIds.includes(t.quote_id)) ||
        (t.id && snapshot.protectedEntityIds.includes(t.id)))
    ) {
      warnings.push(
        warn(
          "CONTRACTUAL_ENTITY_LINKED",
          `operations[${i}].target`,
          "Entité contractuelle liée — la propagation future devra protéger l’original.",
        ),
      );
    }

    const createOps = new Set([
      "add_line",
      "add_quote_item",
      "add_task",
      "add_measurement",
      "add_document_section",
      "add_supply_need",
      "add_supply_offer",
      "add_supplier",
    ]);
    if (
      id &&
      snapshot.allowedTargetIds &&
      snapshot.allowedTargetIds.length > 0 &&
      !snapshot.allowedTargetIds.includes(id) &&
      !createOps.has(op.op)
    ) {
      errors.push(
        err(
          "INVALID_TARGET",
          `operations[${i}].target`,
          "Cette modification vise un élément qui n’appartient pas au chantier ou au document ouvert.",
        ),
      );
    }

    const targetProject = t.project_id?.trim() || null;
    if (
      targetProject &&
      snapProject &&
      targetProject !== snapProject
    ) {
      errors.push(
        err(
          "PROJECT_MISMATCH",
          `operations[${i}].target.project_id`,
          "Une opération du patch pointe vers un autre chantier. Aucune modification n’a été enregistrée.",
        ),
      );
    }
  }

  if (errors.length) {
    return { ok: false, errors, warnings, code: "INVALID" };
  }
  return { ok: true, errors, warnings };
}

/**
 * Valide qu’un patch est cohérent avec un contexte ChatGPT exporté.
 */
export function validatePatchAgainstChatgptContext(
  patch: BeworkPatchV1,
  context: BeworkChatgptContextV1,
  opts?: { sessionOrganizationId?: string | null },
): ValidatePatchContextResult {
  const snapshot: PatchContextSnapshot = {
    organizationId: context.organization?.id ?? "",
    projectId: context.project?.id ?? null,
    currentVersion: context.target.version,
  };
  const base = validatePatchContext(patch, snapshot);
  if (!base.ok) return base;

  if (opts?.sessionOrganizationId && context.organization?.id) {
    const orgCheck = assertSameOrganization({
      sessionOrgId: opts.sessionOrganizationId,
      candidateOrgId: context.organization.id,
    });
    if (!orgCheck.ok) {
      return {
        ok: false,
        errors: [
          err(
            "ORGANIZATION_MISMATCH",
            "organization.id",
            orgCheck.message,
          ),
        ],
        warnings: base.warnings,
        code: "ORGANIZATION_MISMATCH",
      };
    }
  }

  if (patch.origin.section !== context.section) {
    return {
      ok: false,
      errors: [
        err(
          "INVALID_SECTION",
          "origin.section",
          "Le bloc collé ne correspond pas à la section ouverte (métré, devis, planning…). Copiez à nouveau le contexte depuis la bonne fiche.",
          {
            expected: context.section,
            received: patch.origin.section,
          },
        ),
      ],
      warnings: base.warnings,
      code: "INVALID",
    };
  }
  if (patch.origin.entity_id !== context.target.id) {
    return {
      ok: false,
      errors: [
        err(
          "INVALID_TARGET",
          "origin.entity_id",
          "Le document ciblé a changé depuis la copie du contexte. Rechargez la fiche puis recopiez le contexte ChatGPT.",
          {
            expected: context.target.id,
            received: patch.origin.entity_id,
          },
        ),
      ],
      warnings: base.warnings,
      code: "INVALID",
    };
  }

  const warnings = [...base.warnings];
  for (const item of context.relationships.quote_items ?? []) {
    if (item.canonical_resolution.status === "PARTIAL") {
      warnings.push(
        warn(
          "PARTIAL_CANONICAL_RESOLUTION",
          `relationships.quote_items[${item.quote_item_id}]`,
          "Ligne de métré liée retrouvée, mais la donnée source précise ne peut pas être déterminée automatiquement.",
        ),
      );
    }
    if (item.canonical_resolution.status === "NONE") {
      warnings.push(
        warn(
          "UNLINKED_QUOTE_ITEM",
          `relationships.quote_items[${item.quote_item_id}]`,
          "Aucune relation fiable vers une donnée technique.",
        ),
      );
    }
  }

  const supportedOps = new Set(context.supported_operations.map((s) => s.op));
  const errors: BeworkPatchIssue[] = [];
  for (let i = 0; i < patch.operations.length; i++) {
    const op = patch.operations[i]!;
    if (!supportedOps.has(op.op)) {
      errors.push(
        err(
          "OPERATION_NOT_ALLOWED_FOR_SECTION",
          `operations[${i}].op`,
          `Cette modification (${op.op}) n’est pas autorisée pour la section ouverte.`,
        ),
      );
    }
  }

  if (errors.length) {
    return { ok: false, errors, warnings, code: "INVALID" };
  }
  return { ok: true, errors, warnings };
}
