/**
 * Boucle de correction ChatGPT — instructions à recopier.
 * Filtre confidentialité ; conserve prestations / quantités / prix valides.
 */
import { scrubConfidentialFields } from "@/lib/bework-context/autonomy/confidentiality";
import { buildMissionResponseContract } from "@/lib/bework-context/autonomy/response-contracts";
import type { BeworkMissionId } from "@/lib/bework-context/autonomy/missions";
import { isBeworkMissionId } from "@/lib/bework-context/autonomy/missions";
import type { ImportFormatKind, ImportIssue, RouteImportHints } from "./types";
import { labelFrForFormat } from "./detect-format";

export type CorrectionInstructionsInput = {
  missionId?: string | null;
  missionTitleFr?: string | null;
  expectedFormat: ImportFormatKind | string | null;
  expectedSchemaVersion?: number | string | null;
  issues: ImportIssue[];
  previousResponse?: unknown;
  identifiers?: Record<string, unknown>;
  preserveNote?: string;
  hints?: RouteImportHints;
};

function missionToContractId(
  missionId: string | null | undefined,
  expectedFormat: string | null,
): BeworkMissionId | null {
  if (missionId && isBeworkMissionId(missionId)) return missionId;
  switch (expectedFormat) {
    case "bework_quote_bundle_v1":
      return "create_quote_from_takeoff";
    case "bework_prep_bundle_v1":
      return "create_takeoff_from_visit";
    case "bework_schedule_ai_v2":
      return "create_planning_v2";
    case "bework_site_survey_v1":
      return "fill_visit";
    case "bework_patch_v1":
      return "modify_section";
    default:
      return null;
  }
}

/**
 * Génère le texte à coller dans ChatGPT pour corriger un JSON refusé.
 */
export function buildInstructionsToCopyBack(
  input: CorrectionInstructionsInput,
): string {
  const expectedFormat = input.expectedFormat ?? "format attendu par la mission";
  const missionTitle =
    input.missionTitleFr ??
    (typeof expectedFormat === "string"
      ? labelFrForFormat(expectedFormat as ImportFormatKind)
      : "Mission BeWork");

  const errorsBlock = input.issues
    .filter((i) => i.severity === "error")
    .map((i, idx) => {
      const parts = [
        `${idx + 1}. [${i.class}] ${i.path}`,
        `   Message : ${i.message}`,
      ];
      if (i.received !== undefined) {
        parts.push(`   Reçu : ${JSON.stringify(i.received)}`);
      }
      if (i.expected !== undefined) {
        parts.push(`   Attendu : ${JSON.stringify(i.expected)}`);
      }
      return parts.join("\n");
    })
    .join("\n\n");

  const warnBlock = input.issues
    .filter((i) => i.severity === "warn")
    .map((i) => `- ${i.path} : ${i.message}`)
    .join("\n");

  let exampleBlock = "";
  const mid = missionToContractId(
    input.missionId ?? null,
    typeof expectedFormat === "string" ? expectedFormat : null,
  );
  if (mid) {
    const contract = buildMissionResponseContract(mid, {
      projectId: input.hints?.openProjectId ?? input.hints?.originProjectId,
      organizationId:
        input.hints?.openOrganizationId ?? input.hints?.originOrganizationId,
      entityId: "à_reprendre_depuis_contexte",
      baseVersion: 1,
    });
    exampleBlock = JSON.stringify(contract.minimal_valid_example, null, 2);
  }

  let previousFiltered: string | null = null;
  if (input.previousResponse != null) {
    const scrubbed = scrubConfidentialFields(input.previousResponse);
    previousFiltered = JSON.stringify(scrubbed, null, 2);
    // Limite taille pour clipboard correction
    if (previousFiltered.length > 40_000) {
      previousFiltered =
        previousFiltered.slice(0, 40_000) +
        "\n… [tronqué pour confidentialité / taille — conservez les lignes métier valides de votre réponse précédente]";
    }
  }

  const ids = input.identifiers
    ? JSON.stringify(input.identifiers, null, 2)
    : "(reprendre les identifiants du contexte BeWork d’origine)";

  return [
    "Tu as produit une réponse JSON pour BeWork qui a été refusée à l’import.",
    "Corrige UNIQUEMENT les éléments invalides. Conserve toutes les prestations, quantités, prix, réserves et données métier déjà valides.",
    "Ne réécris pas tout le dossier sauf nécessité. Ne change pas les source_prep_line_code corrects.",
    "",
    "══════════════════════════════════════",
    "MISSION",
    "══════════════════════════════════════",
    missionTitle,
    input.missionId ? `mission_id : ${input.missionId}` : "",
    "",
    "══════════════════════════════════════",
    "FORMAT ATTENDU",
    "══════════════════════════════════════",
    `format / type : ${expectedFormat}`,
    input.expectedSchemaVersion != null
      ? `schema_version : ${String(input.expectedSchemaVersion)}`
      : "",
    "",
    "══════════════════════════════════════",
    "ERREURS À CORRIGER",
    "══════════════════════════════════════",
    errorsBlock || "(aucune erreur structurée — revoir le format global)",
    "",
    warnBlock ? `Avertissements :\n${warnBlock}\n` : "",
    "══════════════════════════════════════",
    "IDENTIFIANTS À REPRENDRE",
    "══════════════════════════════════════",
    ids,
    "",
    "══════════════════════════════════════",
    "DONNÉES À PRÉSERVER",
    "══════════════════════════════════════",
    input.preserveNote ??
      "Conserver les lignes, quantités, unités, prix, réserves et warnings métier déjà corrects.",
    "",
    previousFiltered
      ? [
          "══════════════════════════════════════",
          "RÉPONSE PRÉCÉDENTE (filtrée)",
          "══════════════════════════════════════",
          previousFiltered,
          "",
        ].join("\n")
      : "",
    exampleBlock
      ? [
          "══════════════════════════════════════",
          "EXEMPLE MINIMAL CONFORME",
          "══════════════════════════════════════",
          exampleBlock,
          "",
        ].join("\n")
      : "",
    "══════════════════════════════════════",
    "SORTIE",
    "══════════════════════════════════════",
    `Produis UNIQUEMENT un JSON valide au format « ${expectedFormat} », sans markdown ni prose.`,
  ]
    .filter((l) => l !== "")
    .join("\n");
}
