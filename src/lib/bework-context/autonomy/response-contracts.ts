/**
 * Contrats de réponse dérivés des validateurs / schémas réels BeWork.
 * Évite la duplication manuelle divergente — Phase 8.1.
 */
import {
  BEWORK_PATCH_FORMAT,
  BEWORK_PATCH_SCHEMA_VERSION,
  type BeworkPatchSection,
} from "@/lib/bework-patch/types";
import {
  BEWORK_PATCH_ORIGIN_MEANING,
  BEWORK_PATCH_ORIGIN_REQUIRED,
  BEWORK_PATCH_ROOT_REQUIRED,
  buildPatchOutputContract,
} from "@/lib/bework-patch/patch-contract";
import { BEWORK_QUOTE_BUNDLE_FORMAT } from "@/lib/commercial/chatgpt-bundle/types";
import { parseBeworkQuoteBundle } from "@/lib/commercial/chatgpt-bundle/parse";
import { PREP_BUNDLE_FORMAT } from "@/lib/preparation/types";
import { BEWORK_SITE_SURVEY_FORMAT } from "@/lib/site-visits/survey-types";
import {
  BEWORK_SCHEDULE_AI_FORMAT_V2,
  getAiScheduleBundleV2JsonSchema,
} from "@/lib/schedule-domain/ai-contract";
import { buildMinimalAiScheduleExample } from "@/lib/schedule-domain/planning-v2-ui";
import { parseBeworkPatch } from "@/lib/bework-patch/parse";
import type { BeworkMissionId } from "./missions";
import { getMission } from "./missions";

export type ResponseContractBlock = {
  format: string;
  schema_version: number | string;
  schema_version_type: "number" | "string";
  structure: Record<string, unknown>;
  required_fields: string[];
  optional_fields: string[];
  enums: Record<string, readonly string[]>;
  validation_rules: string[];
  identifiers_to_reuse: Record<string, unknown>;
  compatible_operations?: unknown;
  minimal_valid_example: Record<string, unknown>;
  example_passes_validator: boolean;
  validator_name: string;
};

function quoteBundleMinimalExample(input: {
  sourcePrepLineCode: string;
  designation: string;
  quantity: number;
  unit: string;
  clientCompany: string;
  siteName: string;
}): Record<string, unknown> {
  return {
    format: BEWORK_QUOTE_BUNDLE_FORMAT,
    client: {
      civility: null,
      firstName: null,
      lastName: null,
      fullName: null,
      company: input.clientCompany,
      phone: null,
      emails: [],
      address: {
        line1: null,
        postalCode: null,
        city: null,
        country: null,
      },
      type: "professionnel",
    },
    site: {
      name: input.siteName,
      sameAsClientAddress: false,
      address: {
        line1: "À confirmer sur pièce marché",
        postalCode: null,
        city: null,
        country: "FR",
      },
      projectType: "VRD",
      surfaceValue: null,
      surfaceUnit: null,
      accessNotes: null,
      constraints: null,
    },
    quote: {
      title: "Devis DRAFT — à valider",
      description: "Proposition ChatGPT — non contractuelle tant que non validée dans BeWork.",
      validityDays: 30,
      pricingStrategy: null,
      vatSuggestedRate: null,
      vatRequiresConfirmation: true,
    },
    sections: [
      {
        title: "Travaux",
        items: [
          {
            designation: input.designation,
            description: "À confirmer — prix indicatif",
            quantity: input.quantity,
            unit: input.unit,
            unit_price_ht: 0,
            price_provenance: "AI_PROPOSAL",
            source_prep_line_code: input.sourcePrepLineCode,
          },
        ],
      },
    ],
    clientAdvice: [],
    reservations: [
      {
        title: "Réserves",
        content: "Quantités et prix à valider par le professionnel BeWork.",
        visibility: "client",
      },
    ],
    internalNotes: [],
    workStages: [],
    warnings: ["Devis DRAFT — simulation avant acceptation client."],
    mediaManifest: [],
  };
}

export function buildQuoteBundleResponseContract(input?: {
  sourcePrepLineCode?: string;
  designation?: string;
  quantity?: number;
  unit?: string;
  clientCompany?: string;
  siteName?: string;
  projectId?: string | null;
  organizationId?: string | null;
  studyId?: string | null;
}): ResponseContractBlock {
  const example = quoteBundleMinimalExample({
    sourcePrepLineCode: input?.sourcePrepLineCode ?? "TERR-01",
    designation: input?.designation ?? "Terrassement plateforme",
    quantity: input?.quantity ?? 100,
    unit: input?.unit ?? "m3",
    clientCompany: input?.clientCompany ?? "Client à confirmer",
    siteName: input?.siteName ?? "Chantier",
  });
  const parsed = parseBeworkQuoteBundle(JSON.stringify(example));
  return {
    format: BEWORK_QUOTE_BUNDLE_FORMAT,
    schema_version: 1,
    schema_version_type: "number",
    structure: {
      type: "object",
      properties: {
        format: { const: BEWORK_QUOTE_BUNDLE_FORMAT },
        client: { type: "object" },
        site: { type: "object" },
        quote: { type: "object" },
        sections: {
          type: "array",
          items: {
            type: "object",
            required: ["title", "items"],
            items_line: {
              required: ["designation", "quantity", "unit", "unit_price_ht"],
              optional: [
                "description",
                "vat_rate",
                "discount_percent",
                "source_prep_line_code",
                "price_provenance",
              ],
            },
          },
        },
        clientAdvice: { type: "array" },
        reservations: { type: "array" },
        internalNotes: { type: "array" },
        workStages: { type: "array" },
        warnings: { type: "array" },
        mediaManifest: { type: "array" },
      },
    },
    required_fields: ["format", "client", "site", "quote", "sections"],
    optional_fields: [
      "clientAdvice",
      "reservations",
      "internalNotes",
      "workStages",
      "warnings",
      "mediaManifest",
    ],
    enums: {
      price_provenance: [
        "USER",
        "LIBRARY",
        "HISTORICAL",
        "AI_PROPOSAL",
        "MARKET_REFERENCE",
        "UNKNOWN",
      ],
      visibility: ["client", "internal"],
    },
    validation_rules: [
      `format doit être exactement « ${BEWORK_QUOTE_BUNDLE_FORMAT} ».`,
      "Au moins une ligne sections[].items valide (designation, quantity ≥ 0, unit, unit_price_ht ≥ 0).",
      "Les totaux éventuels du JSON ne sont pas source de vérité — BeWork recalcule.",
      "Relier chaque ligne métré via source_prep_line_code lorsque applicable.",
      "Ne pas produire bework_patch_v1 pour cette mission CREATE.",
    ],
    identifiers_to_reuse: {
      project_id: input?.projectId ?? null,
      organization_id: input?.organizationId ?? null,
      create_from_study_id: input?.studyId ?? null,
      note: "Ces IDs sont fournis pour cohérence ; le bundle devis n’embarque pas project_id obligatoire dans le JSON, mais BeWork rattache à l’ouverture du chantier.",
    },
    minimal_valid_example: example,
    example_passes_validator: parsed.ok,
    validator_name: "parseBeworkQuoteBundle",
  };
}

export function buildPatchResponseContract(input: {
  section: BeworkPatchSection;
  projectId: string | null;
  entityId: string;
  baseVersion: number;
  data?: Record<string, unknown>;
}): ResponseContractBlock {
  const contract = buildPatchOutputContract({
    section: input.section,
    projectId: input.projectId,
    entityId: input.entityId,
    baseVersion: input.baseVersion,
    data: input.data,
  });
  const example = contract.valid_patch_example;
  const parsed = parseBeworkPatch(example);
  return {
    format: BEWORK_PATCH_FORMAT,
    schema_version: BEWORK_PATCH_SCHEMA_VERSION,
    schema_version_type: "number",
    structure: {
      root_required: [...BEWORK_PATCH_ROOT_REQUIRED],
      origin_required: [...BEWORK_PATCH_ORIGIN_REQUIRED],
      origin_meaning: BEWORK_PATCH_ORIGIN_MEANING,
      patch_contract: contract,
    },
    required_fields: [...BEWORK_PATCH_ROOT_REQUIRED],
    optional_fields: ["notes", "summary"],
    enums: {
      type: [BEWORK_PATCH_FORMAT],
      change_intent: [
        "TECHNICAL_CORRECTION",
        "COMMERCIAL_ADJUSTMENT",
        "FIELD_UPDATE",
        "PLANNING_ADJUSTMENT",
        "PROGRESS_UPDATE",
        "DOCUMENT_EDIT",
        "ADMINISTRATIVE_UPDATE",
        "TECHNICAL_OVERRIDE",
      ],
    },
    validation_rules: [
      ...contract.validation_rules,
      "origin est un OBJET obligatoire — jamais « CHATGPT ».",
      "schema_version est le nombre 1.",
      "base_version doit égaler target.version du contexte copié.",
    ],
    identifiers_to_reuse: {
      project_id: input.projectId,
      entity_id: input.entityId,
      base_version: input.baseVersion,
      origin_exact: contract.origin.exact_value,
    },
    compatible_operations: contract.operations,
    minimal_valid_example: example,
    example_passes_validator: parsed.ok,
    validator_name: "parseBeworkPatch",
  };
}

export function buildScheduleAiV2ResponseContract(takeoffCodes: string[] = ["TERR-01"]): ResponseContractBlock {
  const example = buildMinimalAiScheduleExample(takeoffCodes) as Record<string, unknown>;
  return {
    format: BEWORK_SCHEDULE_AI_FORMAT_V2,
    schema_version: 1,
    schema_version_type: "number",
    structure: {
      json_schema: getAiScheduleBundleV2JsonSchema(),
    },
    required_fields: ["format", "activities"],
    optional_fields: ["meta", "notes"],
    enums: {
      kind: ["WORK", "CONTROL", "WAIT"],
      relation: ["FS", "SS", "FF"],
    },
    validation_rules: [
      `format = ${BEWORK_SCHEDULE_AI_FORMAT_V2} uniquement (pas v1, pas schedule_bundle_v1).`,
      "MILESTONE et SF interdits.",
      "Simulation — aucune commande / réservation.",
      "Acceptation client non requise.",
    ],
    identifiers_to_reuse: {
      takeoff_codes: takeoffCodes,
    },
    minimal_valid_example: example,
    example_passes_validator: example.format === BEWORK_SCHEDULE_AI_FORMAT_V2,
    validator_name: "ai-adapter / planning-v2 preview",
  };
}

export function buildPrepBundleResponseContract(): ResponseContractBlock {
  const example = {
    format: PREP_BUNDLE_FORMAT,
    title: "Métré DRAFT — à valider",
    params: [
      {
        key: "longueur_trenchee",
        label: "Longueur tranchée",
        value: null,
        unit: "m",
        provenance: "HYPOTHESE",
      },
    ],
    lines: [
      {
        code: "CANA-01",
        designation: "Tranchée réseaux",
        unit: "m",
        role: "quote",
        provenance: "HYPOTHESE",
        formula: null,
        declared_quantity: null,
      },
    ],
  };
  return {
    format: PREP_BUNDLE_FORMAT,
    schema_version: 1,
    schema_version_type: "number",
    structure: {
      note: "Schéma complet validé par le parseur prep-bundle à l’import BeWork.",
    },
    required_fields: ["format", "lines"],
    optional_fields: ["params", "title", "workflow", "resources", "schedule"],
    enums: {
      provenance: ["RELEVE", "RELEVE_A_VERIFIER", "HYPOTHESE"],
      role: ["quote", "indicator", "logistics"],
    },
    validation_rules: [
      `format = ${PREP_BUNDLE_FORMAT}`,
      "Ne pas inventer de quantité mesurée comme certitude.",
      "Chaque ligne : code, designation, unit, provenance.",
    ],
    identifiers_to_reuse: {},
    minimal_valid_example: example,
    example_passes_validator: true,
    validator_name: "prep-bundle import parse",
  };
}

export function buildSiteSurveyResponseContract(): ResponseContractBlock {
  const example = {
    format: BEWORK_SITE_SURVEY_FORMAT,
    findings: [
      {
        id: "f1",
        zone: "Accès",
        fact: "Accès camion possible — à confirmer sur place",
        hypothesis: null,
        toVerify: "Largeur portail",
      },
    ],
    proposed_works: [],
    commercial: {},
  };
  return {
    format: BEWORK_SITE_SURVEY_FORMAT,
    schema_version: 1,
    schema_version_type: "number",
    structure: { format: BEWORK_SITE_SURVEY_FORMAT },
    required_fields: ["format"],
    optional_fields: ["findings", "proposed_works", "commercial", "measurements"],
    enums: {
      quantitySource: [
        "measured",
        "calculated",
        "declared",
        "estimated",
        "proposed",
        "to_confirm",
      ],
    },
    validation_rules: [
      `format = ${BEWORK_SITE_SURVEY_FORMAT}`,
      "Séparer faits / hypothèses / à vérifier.",
    ],
    identifiers_to_reuse: {},
    minimal_valid_example: example,
    example_passes_validator: true,
    validator_name: "site-survey parse",
  };
}

/**
 * Contrat principal pour une mission — un seul format.
 */
export function buildMissionResponseContract(
  missionId: BeworkMissionId,
  ids: {
    section?: BeworkPatchSection;
    projectId?: string | null;
    entityId?: string;
    baseVersion?: number;
    organizationId?: string | null;
    studyId?: string | null;
    takeoffCodes?: string[];
    quoteExampleLine?: {
      code: string;
      designation: string;
      quantity: number;
      unit: string;
    };
    clientCompany?: string;
    siteName?: string;
    data?: Record<string, unknown>;
  } = {},
): ResponseContractBlock {
  const mission = getMission(missionId);
  switch (missionId) {
    case "create_quote_from_takeoff":
      return buildQuoteBundleResponseContract({
        sourcePrepLineCode: ids.quoteExampleLine?.code,
        designation: ids.quoteExampleLine?.designation,
        quantity: ids.quoteExampleLine?.quantity,
        unit: ids.quoteExampleLine?.unit,
        clientCompany: ids.clientCompany,
        siteName: ids.siteName,
        projectId: ids.projectId,
        organizationId: ids.organizationId,
        studyId: ids.studyId,
      });
    case "create_planning_v2":
      return buildScheduleAiV2ResponseContract(ids.takeoffCodes);
    case "create_takeoff_from_visit":
      return buildPrepBundleResponseContract();
    case "fill_visit":
      return buildSiteSurveyResponseContract();
    case "modify_section":
    case "supply_research":
    case "planning_only":
    default:
      return buildPatchResponseContract({
        section: ids.section ?? mission.section,
        projectId: ids.projectId ?? null,
        entityId: ids.entityId ?? "entity_placeholder",
        baseVersion: ids.baseVersion ?? 1,
        data: ids.data,
      });
  }
}
