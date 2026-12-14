/**
 * Enrichit un contexte ChatGPT existant avec l’enveloppe autonome Phase 8.1.
 * Champs additifs — rétrocompatibles avec les parseurs existants.
 */
import { buildPermanentRulesBlock } from "./permanent-rules";
import {
  DATA_VS_INSTRUCTIONS_RULE,
  CONFIDENTIALITY_EXCLUSIONS_FR,
  scrubConfidentialFields,
} from "./confidentiality";
import type { BeworkMissionDefinition } from "./missions";
import type { BeworkDetailLevel } from "./detail-levels";
import type { OrganizationMemorySlice } from "./organization-memory";
import type { ResponseContractBlock } from "./response-contracts";
import {
  formatSizeForUi,
  measureClipboardText,
  type ContextSizeReport,
} from "./measure-size";

export type AutonomyEnvelope = {
  autonomy: {
    protocol: {
      name: "bework_chatgpt_exchange";
      revision: 1;
      permanent_rules_version: string;
    };
    mission: {
      id: string;
      title_fr: string;
      objective_fr: string;
      interaction_mode: "CREATE" | "MODIFY";
      allows_pre_acceptance_simulation: boolean;
      forbids_resource_reservation: boolean;
    };
    generated_at: string;
    detail_level: BeworkDetailLevel;
    user_request_slot: string;
    data_classification_guide: {
      VALIDATED: string;
      MANUAL: string;
      HYPOTHESIS: string;
      AI_PROPOSAL: string;
      MISSING: string;
      OBSOLETE: string;
    };
    confidentiality_exclusions: readonly string[];
    data_vs_instructions: string;
  };
  permanent_rules: ReturnType<typeof buildPermanentRulesBlock>;
  organization_memory: OrganizationMemorySlice;
  response_contract: ResponseContractBlock;
  expected_output: string;
  mission_instructions: string[];
  coherence_checks: string[];
};

export type AutonomyMeta = {
  mission_id: string;
  mission_title: string;
  generated_at: string;
  detail_level: BeworkDetailLevel;
  size: ContextSizeReport;
  size_label: string;
  warnings: string[];
  project_id: string | null;
  organization_id: string | null;
};

export function enrichContextWithAutonomy<T extends Record<string, unknown>>(input: {
  context: T;
  mission: BeworkMissionDefinition;
  detailLevel: BeworkDetailLevel;
  organizationMemory: OrganizationMemorySlice;
  responseContract: ResponseContractBlock;
  generatedAt?: string;
}): {
  context: T & AutonomyEnvelope;
  text: string;
  meta: AutonomyMeta;
} {
  const generated_at = input.generatedAt ?? new Date().toISOString();
  const scrubbed = scrubConfidentialFields(input.context);

  const mission_instructions = [
    ...input.mission.specific_instructions,
    `Format de réponse UNIQUE et OBLIGATOIRE : ${input.mission.expected_output}`,
    `Version schéma attendue : ${String(input.mission.expected_schema_version)} (type : voir response_contract.schema_version_type).`,
    "Consulte response_contract.minimal_valid_example — cet exemple est aligné sur le validateur BeWork.",
    "L’utilisateur ajoutera sa demande métier en langage naturel APRÈS ce bloc JSON.",
  ];

  const envelope: AutonomyEnvelope = {
    autonomy: {
      protocol: {
        name: "bework_chatgpt_exchange",
        revision: 1,
        permanent_rules_version: buildPermanentRulesBlock().version,
      },
      mission: {
        id: input.mission.id,
        title_fr: input.mission.title_fr,
        objective_fr: input.mission.objective_fr,
        interaction_mode: input.mission.interaction_mode,
        allows_pre_acceptance_simulation:
          input.mission.allows_pre_acceptance_simulation,
        forbids_resource_reservation: input.mission.forbids_resource_reservation,
      },
      generated_at,
      detail_level: input.detailLevel,
      user_request_slot:
        "Ajoutez uniquement votre demande métier en français après ce JSON. Ne réexpliquez pas BeWork.",
      data_classification_guide: {
        VALIDATED: "Donnée validée par le professionnel dans BeWork.",
        MANUAL: "Saisie manuelle humaine.",
        HYPOTHESIS: "Hypothèse technique à confirmer — pas une certitude.",
        AI_PROPOSAL: "Proposition IA non contractuelle.",
        MISSING: "Information absente — à obtenir, ne pas inventer.",
        OBSOLETE: "Donnée potentiellement périmée — vérifier avant usage.",
      },
      confidentiality_exclusions: CONFIDENTIALITY_EXCLUSIONS_FR,
      data_vs_instructions: DATA_VS_INSTRUCTIONS_RULE,
    },
    permanent_rules: buildPermanentRulesBlock(),
    organization_memory: input.organizationMemory,
    response_contract: input.responseContract,
    expected_output: input.mission.expected_output,
    mission_instructions,
    coherence_checks: [...input.mission.coherence_checks],
  };

  const context = {
    ...scrubbed,
    ...envelope,
    // Garde le expected_output de la mission comme source unique
    expected_output: input.mission.expected_output,
  } as T & AutonomyEnvelope;

  const text = JSON.stringify(context, null, 2);
  const size = measureClipboardText(text);
  const project =
    (scrubbed.project as { id?: string } | null | undefined)?.id ??
    (scrubbed as { project_id?: string }).project_id ??
    null;
  const organization =
    (scrubbed.organization as { id?: string } | undefined)?.id ??
    input.organizationMemory.organization?.id ??
    null;

  return {
    context,
    text,
    meta: {
      mission_id: input.mission.id,
      mission_title: input.mission.title_fr,
      generated_at,
      detail_level: input.detailLevel,
      size,
      size_label: formatSizeForUi(size, input.detailLevel),
      warnings: [...size.warnings],
      project_id: typeof project === "string" ? project : null,
      organization_id: organization,
    },
  };
}
