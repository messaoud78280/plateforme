/**
 * Catalogue des missions ChatGPT Phase 8.1 — un format principal par mission.
 */
import type { BeworkPatchSection } from "@/lib/bework-patch/types";
import { BEWORK_PATCH_FORMAT } from "@/lib/bework-patch/types";
import { BEWORK_QUOTE_BUNDLE_FORMAT } from "@/lib/commercial/chatgpt-bundle/types";
import { PREP_BUNDLE_FORMAT } from "@/lib/preparation/types";
import { BEWORK_SITE_SURVEY_FORMAT } from "@/lib/site-visits/survey-types";
import { BEWORK_SCHEDULE_AI_FORMAT_V2 } from "@/lib/schedule-domain/ai-contract";

export const BEWORK_MISSION_IDS = [
  "modify_section",
  "fill_visit",
  "create_takeoff_from_visit",
  "create_quote_from_takeoff",
  "create_planning_v2",
  "supply_research",
  "planning_only",
] as const;

export type BeworkMissionId = (typeof BEWORK_MISSION_IDS)[number];

export type BeworkMissionDefinition = {
  id: BeworkMissionId;
  /** Intitulé FR compréhensible */
  title_fr: string;
  objective_fr: string;
  interaction_mode: "CREATE" | "MODIFY";
  section: BeworkPatchSection;
  /** Un seul format principal de réponse */
  expected_output: string;
  expected_schema_version: number | string;
  required_context: readonly string[];
  optional_context: readonly string[];
  specific_instructions: readonly string[];
  coherence_checks: readonly string[];
  /** Accepte devis DRAFT / métré sans acceptation client */
  allows_pre_acceptance_simulation: boolean;
  /** Interdit commande / réservation */
  forbids_resource_reservation: boolean;
};

export const BEWORK_MISSIONS: Record<BeworkMissionId, BeworkMissionDefinition> = {
  modify_section: {
    id: "modify_section",
    title_fr: "Modifier une section du dossier",
    objective_fr:
      "Proposer des modifications ciblées (métré, devis, planning, visite, suivi, documents, appro) via patch universel.",
    interaction_mode: "MODIFY",
    section: "TAKEOFF",
    expected_output: BEWORK_PATCH_FORMAT,
    expected_schema_version: 1,
    required_context: [
      "organization.id",
      "project.id",
      "target.id",
      "target.version / base_version",
      "patch_contract",
      "données de la section ouverte",
    ],
    optional_context: ["relationships", "visit_summary", "impact hints"],
    specific_instructions: [
      "Produis uniquement bework_patch_v1.",
      "Reprends origin depuis patch_contract.origin.exact_value.",
      "Limite-toi aux operations listées dans supported_operations / patch_contract.",
    ],
    coherence_checks: [
      "origin.project_id = project.id",
      "origin.entity_id = target.id",
      "origin.base_version = target.version",
      "Chaque operation.target reste dans le chantier",
    ],
    allows_pre_acceptance_simulation: true,
    forbids_resource_reservation: true,
  },
  fill_visit: {
    id: "fill_visit",
    title_fr: "Compléter une visite technique",
    objective_fr:
      "Structurer constats, mesures et propositions à partir de la visite, sans inventer de cotes.",
    interaction_mode: "CREATE",
    section: "VISIT",
    expected_output: BEWORK_SITE_SURVEY_FORMAT,
    expected_schema_version: 1,
    required_context: ["visit.id", "organization", "observations existantes"],
    optional_context: ["project", "photos refs", "client_need"],
    specific_instructions: [
      "Produis uniquement bework_site_survey_v1.",
      "Sépare faits, hypothèses et points à confirmer.",
    ],
    coherence_checks: ["Ne pas modifier l’identité client contractuelle"],
    allows_pre_acceptance_simulation: true,
    forbids_resource_reservation: true,
  },
  create_takeoff_from_visit: {
    id: "create_takeoff_from_visit",
    title_fr: "Créer un métré depuis la visite",
    objective_fr: "Produire une étude métré structurée à partir de la visite (et plans si fournis).",
    interaction_mode: "CREATE",
    section: "TAKEOFF",
    expected_output: PREP_BUNDLE_FORMAT,
    expected_schema_version: 1,
    required_context: ["project.id", "visit", "sources"],
    optional_context: ["plans", "hypotheses"],
    specific_instructions: [
      "Produis uniquement bework_prep_bundle_v1.",
      "Chaque ligne : code, désignation, unité, provenance.",
      "Ne pas inventer de quantité mesurée.",
    ],
    coherence_checks: ["Provenances cohérentes", "Unités présentes"],
    allows_pre_acceptance_simulation: true,
    forbids_resource_reservation: true,
  },
  create_quote_from_takeoff: {
    id: "create_quote_from_takeoff",
    title_fr: "Créer un devis depuis le métré",
    objective_fr:
      "Proposer un devis commercial DRAFT à partir des lignes métré chiffrables, avant toute acceptation client.",
    interaction_mode: "CREATE",
    section: "QUOTE",
    expected_output: BEWORK_QUOTE_BUNDLE_FORMAT,
    expected_schema_version: 1,
    required_context: [
      "project",
      "organization",
      "takeoff.lines (détail)",
      "takeoff.study_id",
      "quantités et unités",
    ],
    optional_context: ["visit_summary", "params", "client"],
    specific_instructions: [
      "Produis uniquement bework_quote_bundle_v1.",
      "Pour chaque ligne issue du métré : source_prep_line_code = code métré.",
      "validated_quantity prioritaire ; sinon computed puis declared.",
      "PU manquant → unit_price_ht = 0 et mention « À confirmer ».",
      "price_provenance obligatoire quand un PU est proposé (AI_PROPOSAL, LIBRARY, …).",
      "Ne crée pas de planning ni de commande dans ce JSON.",
    ],
    coherence_checks: [
      "format = bework_quote_bundle_v1",
      "Au moins une ligne sections[].items",
      "Quantités alignées sur quantity_for_quote sauf écart signalé",
    ],
    allows_pre_acceptance_simulation: true,
    forbids_resource_reservation: true,
  },
  create_planning_v2: {
    id: "create_planning_v2",
    title_fr: "Créer un planning prévisionnel",
    objective_fr:
      "Proposer un planning d’exécution depuis le métré et/ou un devis brouillon, sans exiger d’acceptation client.",
    interaction_mode: "CREATE",
    section: "PLANNING",
    expected_output: BEWORK_SCHEDULE_AI_FORMAT_V2,
    expected_schema_version: 1,
    required_context: ["project", "takeoff lignes exécutables"],
    optional_context: ["quote DRAFT", "visit constraints", "crew hints"],
    specific_instructions: [
      "Produis uniquement bework_schedule_ai_v2 (pas v1, pas schedule_bundle).",
      "kinds : WORK | CONTROL | WAIT. Relations : FS | SS | FF.",
      "Simulation uniquement — aucune réservation de ressources.",
    ],
    coherence_checks: ["takeoff_codes issus du métré", "durées ≥ 0"],
    allows_pre_acceptance_simulation: true,
    forbids_resource_reservation: true,
  },
  supply_research: {
    id: "supply_research",
    title_fr: "Étudier les approvisionnements",
    objective_fr:
      "Proposer besoins matériaux / fournisseurs / offres. Possible dès le chiffrage, avant acceptation du devis.",
    interaction_mode: "MODIFY",
    section: "SUPPLY",
    expected_output: BEWORK_PATCH_FORMAT,
    expected_schema_version: 1,
    required_context: ["project.id", "supply workspace", "base_version"],
    optional_context: ["takeoff quantités", "productUrl", "suppliers existants"],
    specific_instructions: [
      "Produis uniquement bework_patch_v1 (ops SUPPLY).",
      "Ne déclenche aucune commande ni réservation.",
      "Marque les hypothèses clairement.",
    ],
    coherence_checks: ["origin.section = SUPPLY", "project_id cohérent"],
    allows_pre_acceptance_simulation: true,
    forbids_resource_reservation: true,
  },
  planning_only: {
    id: "planning_only",
    title_fr: "Modifier uniquement le planning",
    objective_fr:
      "Ajuster tâches, durées ou dépendances sans altérer métré ni devis.",
    interaction_mode: "MODIFY",
    section: "PLANNING",
    expected_output: BEWORK_PATCH_FORMAT,
    expected_schema_version: 1,
    required_context: ["plan id", "tasks", "base_version"],
    optional_context: ["takeoff refs", "quote refs lecture seule"],
    specific_instructions: [
      "Produis uniquement bework_patch_v1 avec ops PLANNING.",
      "Interdit : update_line métré, update_quote_item, delete devis.",
      "Ne pas proposer de nouveau bework_quote_bundle_v1.",
    ],
    coherence_checks: [
      "Toutes les ops ciblent PREP_SCHEDULE_*",
      "origin.section = PLANNING",
    ],
    allows_pre_acceptance_simulation: true,
    forbids_resource_reservation: true,
  },
};

export function getMission(id: BeworkMissionId): BeworkMissionDefinition {
  return BEWORK_MISSIONS[id];
}

/** Mapping toolbar patch → mission. */
export function missionIdForPatchSection(
  section: BeworkPatchSection,
  purpose?: string | null,
): BeworkMissionId {
  if (section === "SUPPLY") return "supply_research";
  if (section === "PLANNING") return "planning_only";
  if (section === "VISIT" && purpose === "fill") return "fill_visit";
  return "modify_section";
}

export function isBeworkMissionId(value: string): value is BeworkMissionId {
  return (BEWORK_MISSION_IDS as readonly string[]).includes(value);
}
