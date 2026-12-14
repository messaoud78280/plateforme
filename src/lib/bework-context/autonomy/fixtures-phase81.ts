/**
 * Fixtures fictives Phase 8.1 — deux chantiers distincts (VRD + rénovation).
 * Aucune écriture DB. Pour tests + exemple clipboard complet.
 */
import { BEWORK_CONTEXT_FORMAT, BEWORK_CONTEXT_SCHEMA_VERSION } from "@/lib/bework-patch/types";
import { BEWORK_QUOTE_BUNDLE_FORMAT } from "@/lib/commercial/chatgpt-bundle/types";
import { BEWORK_PATCH_FORMAT } from "@/lib/bework-patch/types";
import { PREP_BUNDLE_FORMAT } from "@/lib/preparation/types";
import { BEWORK_SITE_SURVEY_FORMAT } from "@/lib/site-visits/survey-types";
import { BEWORK_SCHEDULE_AI_FORMAT_V2 } from "@/lib/schedule-domain/ai-contract";
import { getMission } from "./missions";
import { stubOrganizationMemory } from "./organization-memory";
import { buildMissionResponseContract } from "./response-contracts";
import { enrichContextWithAutonomy } from "./enrich-autonomy";
import type { BeworkMissionId } from "./missions";
import type { BeworkDetailLevel } from "./detail-levels";

export const FIXTURE_ORG_A = {
  id: "org_fixture_vrd_demo_8_1",
  name: "Demo VRD Les Pins SAS",
  kind: "STANDARD",
} as const;

export const FIXTURE_ORG_B = {
  id: "org_fixture_reno_demo_8_1",
  name: "Demo Rénovation Intérieure SARL",
  kind: "STANDARD",
} as const;

export const FIXTURE_PROJECT_A = {
  id: "prj_fixture_vrd_les_pins_8_1",
  title: "Lotissement Les Pins — VRD",
  description: "Voirie, réseaux divers, assainissement et espaces publics — dossier fictif Phase 8.1.",
  site_address: "Chemin des Pins",
  site_city: "31400 Toulouse",
  status: "ACTIVE",
  chantier_status: "PREPARATION",
  client: { name: "SCI Les Pins", company: "SCI Les Pins" },
} as const;

export const FIXTURE_PROJECT_B = {
  id: "prj_fixture_reno_appart_8_1",
  title: "Appartement Rue du Midi — rénovation intérieure",
  description: "Dépose, cloisons, électricité, plomberie, revêtements, peinture — dossier fictif Phase 8.1.",
  site_address: "12 rue du Midi",
  site_city: "31000 Toulouse",
  status: "ACTIVE",
  chantier_status: "PREPARATION",
  client: { name: "M. Martin", company: null },
} as const;

const STUDY_A = "study_fixture_vrd_pins_01";
const STUDY_B = "study_fixture_reno_midi_01";
const VISIT_A = "visit_fixture_vrd_pins_01";
const VISIT_B = "visit_fixture_reno_midi_01";
const PLAN_A = "plan_fixture_vrd_pins_01";
const PLAN_B = "plan_fixture_reno_midi_01";
const QUOTE_A = "quote_fixture_vrd_pins_draft";
const QUOTE_B = "quote_fixture_reno_midi_draft";

type TakeoffLine = {
  code: string;
  designation: string;
  description: string | null;
  unit: string;
  lot: string | null;
  role: string;
  provenance: string;
  validated_quantity: number | null;
  computed_quantity: number | null;
  declared_quantity: number | null;
  quantity_for_quote: number | null;
  quantity_status: string;
  notes: string | null;
  transferable: boolean;
};

const VRD_LINES: TakeoffLine[] = [
  {
    code: "TERR-01",
    designation: "Terrassement plateforme voirie",
    description: "Déblai / remblai plateforme — lit de pose inclus selon étude de sol à confirmer",
    unit: "m3",
    lot: "VRD",
    role: "quote",
    provenance: "RELEVE",
    validated_quantity: 850,
    computed_quantity: 850,
    declared_quantity: null,
    quantity_for_quote: 850,
    quantity_status: "Quantité validée",
    notes: null,
    transferable: true,
  },
  {
    code: "BORD-01",
    designation: "Fourniture et pose bordures T2",
    description: "Bordures béton type T2, joints, calage",
    unit: "ml",
    lot: "VRD",
    role: "quote",
    provenance: "RELEVE",
    validated_quantity: 420,
    computed_quantity: 420,
    declared_quantity: null,
    quantity_for_quote: 420,
    quantity_status: "Quantité validée",
    notes: null,
    transferable: true,
  },
  {
    code: "ASSA-01",
    designation: "Assainissement EU — pose tuyaux PVC",
    description: "Tranchée, lit de pose, PVC, remblai, essais — diamètres selon plan",
    unit: "ml",
    lot: "ASS",
    role: "quote",
    provenance: "RELEVE_A_VERIFIER",
    validated_quantity: null,
    computed_quantity: 180,
    declared_quantity: 180,
    quantity_for_quote: 180,
    quantity_status: "Quantité calculée",
    notes: "Diamètre à confirmer sur plan d’exécution",
    transferable: true,
  },
  {
    code: "FORM-01",
    designation: "Couche de forme grave non traitée 0/31,5",
    description: "Fourniture et mise en œuvre GNT, compactage",
    unit: "t",
    lot: "VRD",
    role: "quote",
    provenance: "RELEVE",
    validated_quantity: 320,
    computed_quantity: 320,
    declared_quantity: null,
    quantity_for_quote: 320,
    quantity_status: "Quantité validée",
    notes: null,
    transferable: true,
  },
  {
    code: "PAV-01",
    designation: "Pavage béton — pose sur lit de sable",
    description: "Pavés béton 15×15, joints, découpes",
    unit: "m2",
    lot: "VRD",
    role: "quote",
    provenance: "RELEVE",
    validated_quantity: 95,
    computed_quantity: 95,
    declared_quantity: null,
    quantity_for_quote: 95,
    quantity_status: "Quantité validée",
    notes: null,
    transferable: true,
  },
  {
    code: "IND-SURF",
    designation: "Surface voirie (indicateur)",
    description: null,
    unit: "m2",
    lot: "VRD",
    role: "indicator",
    provenance: "CALCULE",
    validated_quantity: null,
    computed_quantity: 1200,
    declared_quantity: null,
    quantity_for_quote: null,
    quantity_status: "Indicateur technique — non chiffrable",
    notes: null,
    transferable: false,
  },
];

const RENO_LINES: TakeoffLine[] = [
  {
    code: "DEP-01",
    designation: "Dépose cloisons existantes",
    description: "Dépose, évacuation gravats",
    unit: "m2",
    lot: "DEM",
    role: "quote",
    provenance: "RELEVE",
    validated_quantity: 45,
    computed_quantity: 45,
    declared_quantity: null,
    quantity_for_quote: 45,
    quantity_status: "Quantité validée",
    notes: null,
    transferable: true,
  },
  {
    code: "CLO-01",
    designation: "Cloisons BA13 sur ossature métallique",
    description: "Fourniture et pose, bandes, enduit",
    unit: "m2",
    lot: "CLO",
    role: "quote",
    provenance: "RELEVE",
    validated_quantity: 62,
    computed_quantity: 62,
    declared_quantity: null,
    quantity_for_quote: 62,
    quantity_status: "Quantité validée",
    notes: null,
    transferable: true,
  },
  {
    code: "ELE-01",
    designation: "Réseau électrique — points lumineux et prises",
    description: "Selon schéma à valider",
    unit: "u",
    lot: "ELE",
    role: "quote",
    provenance: "HYPOTHESE",
    validated_quantity: null,
    computed_quantity: null,
    declared_quantity: 28,
    quantity_for_quote: 28,
    quantity_status: "Quantité déclarée",
    notes: "À confirmer avec électricien",
    transferable: true,
  },
  {
    code: "PLO-01",
    designation: "Plomberie — alimentation et évacuations SDB",
    description: "Cuivre/PER et PVC — hypothèse",
    unit: "ens",
    lot: "PLO",
    role: "quote",
    provenance: "HYPOTHESE",
    validated_quantity: null,
    computed_quantity: null,
    declared_quantity: 1,
    quantity_for_quote: 1,
    quantity_status: "Quantité déclarée",
    notes: null,
    transferable: true,
  },
  {
    code: "REV-01",
    designation: "Revêtement sol carrelage",
    description: "Fourniture et pose carrelage 60×60",
    unit: "m2",
    lot: "REV",
    role: "quote",
    provenance: "RELEVE",
    validated_quantity: 38,
    computed_quantity: 38,
    declared_quantity: null,
    quantity_for_quote: 38,
    quantity_status: "Quantité validée",
    notes: null,
    transferable: true,
  },
  {
    code: "PEI-01",
    designation: "Peinture murs et plafonds",
    description: "Deux couches acrylique",
    unit: "m2",
    lot: "PEI",
    role: "quote",
    provenance: "RELEVE",
    validated_quantity: 110,
    computed_quantity: 110,
    declared_quantity: null,
    quantity_for_quote: 110,
    quantity_status: "Quantité validée",
    notes: null,
    transferable: true,
  },
];

function buildQuoteCreateRaw(which: "A" | "B") {
  const org = which === "A" ? FIXTURE_ORG_A : FIXTURE_ORG_B;
  const project = which === "A" ? FIXTURE_PROJECT_A : FIXTURE_PROJECT_B;
  const studyId = which === "A" ? STUDY_A : STUDY_B;
  const visitId = which === "A" ? VISIT_A : VISIT_B;
  const lines = which === "A" ? VRD_LINES : RENO_LINES;
  return {
    type: BEWORK_CONTEXT_FORMAT,
    schema_version: BEWORK_CONTEXT_SCHEMA_VERSION,
    section: "QUOTE" as const,
    interaction_mode: "CREATE" as const,
    expected_output: BEWORK_QUOTE_BUNDLE_FORMAT,
    organization: { id: org.id, name: org.name },
    project: { ...project },
    takeoff: {
      study_id: studyId,
      version: 3,
      title: which === "A" ? "Métré VRD Les Pins" : "Métré rénovation Rue du Midi",
      scope: { id: `scope_${which.toLowerCase()}`, name: "Lot principal", code: "L1" },
      lines,
      params:
        which === "A"
          ? [
              {
                key: "longueur_voirie",
                label: "Longueur voirie",
                value: 210,
                unit: "m",
                provenance: "RELEVE",
              },
              {
                key: "rendement_terrassement",
                label: "Rendement terrassement indicatif",
                value: 45,
                unit: "m3/j",
                provenance: "HYPOTHESE",
              },
            ]
          : [
              {
                key: "surface_appart",
                label: "Surface appartement",
                value: 68,
                unit: "m2",
                provenance: "RELEVE",
              },
            ],
      hypotheses:
        which === "A"
          ? [{ id: "h1", text: "Étude de sol G2 à confirmer avant terrassement", status: "OPEN" }]
          : [{ id: "h1", text: "Présence éventuelle d’amiante — diagnostic à fournir", status: "OPEN" }],
      checks: [],
    },
    visit_summary: {
      id: visitId,
      subject: which === "A" ? "Visite technique VRD" : "Visite appartement",
      client_need:
        which === "A"
          ? "Réaliser la voirie et les réseaux du lotissement"
          : "Rénover l’appartement complet",
      constraints:
        which === "A"
          ? { access: "Camion possible", coactivity: "Oui — autres lots" }
          : { access: "Ascenseur étroit", occupied: true },
    },
    sources_fingerprint: which === "A" ? "fp_vrd_pins_quote_create" : "fp_reno_midi_quote_create",
    data: {
      quote: null,
      note: "Discutez d’abord du chiffrage. Puis produisez bework_quote_bundle_v1.",
      missing_information: which === "A"
        ? ["Diamètres assainissement sur plan EXE", "Étude de sol G2"]
        : ["Diagnostic amiante", "Schéma électrique définitif"],
    },
    instructions: [
      "Produis uniquement bework_quote_bundle_v1.",
      "Ne crée pas de planning dans ce JSON.",
    ],
    target: {
      entity_type: "COMMERCIAL_QUOTE",
      id: null,
      version: 0,
      base_version: 0,
      create_from_study_id: studyId,
      create_on_project_id: project.id,
    },
  };
}

function buildVisitRaw(which: "A" | "B") {
  const org = which === "A" ? FIXTURE_ORG_A : FIXTURE_ORG_B;
  const project = which === "A" ? FIXTURE_PROJECT_A : FIXTURE_PROJECT_B;
  const visitId = which === "A" ? VISIT_A : VISIT_B;
  return {
    type: BEWORK_CONTEXT_FORMAT,
    schema_version: BEWORK_CONTEXT_SCHEMA_VERSION,
    section: "VISIT" as const,
    interaction_mode: "CREATE" as const,
    expected_output: BEWORK_SITE_SURVEY_FORMAT,
    organization: { id: org.id, name: org.name },
    project: { id: project.id, title: project.title },
    target: {
      entity_type: "SITE_VISIT",
      id: visitId,
      version: 2,
      base_version: 2,
    },
    sources_fingerprint: `fp_visit_${which}`,
    data: {
      visit: {
        id: visitId,
        subject: which === "A" ? "Visite VRD" : "Visite rénovation",
        client_need: which === "A" ? "Voirie et réseaux" : "Rénovation intérieure",
        observations:
          which === "A"
            ? ["Terrain en pente douce", "Accès engins OK"]
            : ["Appartement occupé", "Plomberie ancienne"],
      },
      missing_information: which === "A" ? ["Cotes précises tranchées"] : ["Hauteurs sous plafond exactes"],
    },
  };
}

function buildTakeoffCreateRaw(which: "A" | "B") {
  const base = buildVisitRaw(which);
  return {
    ...base,
    section: "TAKEOFF" as const,
    expected_output: PREP_BUNDLE_FORMAT,
    interaction_mode: "CREATE" as const,
    data: {
      ...base.data,
      note: "Produisez bework_prep_bundle_v1 après clarification.",
    },
    target: {
      entity_type: "PREP_STUDY",
      id: null,
      version: 0,
      create_from_visit_id: which === "A" ? VISIT_A : VISIT_B,
      create_on_project_id: which === "A" ? FIXTURE_PROJECT_A.id : FIXTURE_PROJECT_B.id,
    },
  };
}

function buildPlanningCreateRaw(which: "A" | "B") {
  const org = which === "A" ? FIXTURE_ORG_A : FIXTURE_ORG_B;
  const project = which === "A" ? FIXTURE_PROJECT_A : FIXTURE_PROJECT_B;
  const lines = which === "A" ? VRD_LINES : RENO_LINES;
  return {
    type: BEWORK_CONTEXT_FORMAT,
    schema_version: BEWORK_CONTEXT_SCHEMA_VERSION,
    section: "PLANNING" as const,
    interaction_mode: "CREATE" as const,
    expected_output: BEWORK_SCHEDULE_AI_FORMAT_V2,
    organization: { id: org.id, name: org.name },
    project: { ...project },
    takeoff: {
      study_id: which === "A" ? STUDY_A : STUDY_B,
      version: 3,
      title: which === "A" ? "Métré VRD" : "Métré rénovation",
      lines: lines.filter((l) => l.transferable).map((l) => ({
        code: l.code,
        designation: l.designation,
        unit: l.unit,
        quantity: l.quantity_for_quote,
        role: l.role,
      })),
    },
    quote: {
      id: which === "A" ? QUOTE_A : QUOTE_B,
      number: which === "A" ? "D-VRD-DRAFT" : "D-RENO-DRAFT",
      status: "DRAFT",
      version_number: 1,
      subject: "Devis brouillon — non accepté",
      lines: [],
    },
    sources_fingerprint: `fp_plan_${which}`,
    target: {
      entity_type: "PREP_SCHEDULE_PLAN",
      id: null,
      create_from_study_id: which === "A" ? STUDY_A : STUDY_B,
      create_on_project_id: project.id,
    },
  };
}

function buildModifyRaw(which: "A" | "B", section: "TAKEOFF" | "QUOTE" | "PLANNING") {
  const org = which === "A" ? FIXTURE_ORG_A : FIXTURE_ORG_B;
  const project = which === "A" ? FIXTURE_PROJECT_A : FIXTURE_PROJECT_B;
  const entityId =
    section === "TAKEOFF"
      ? which === "A"
        ? STUDY_A
        : STUDY_B
      : section === "QUOTE"
        ? which === "A"
          ? QUOTE_A
          : QUOTE_B
        : which === "A"
          ? PLAN_A
          : PLAN_B;
  const entityType =
    section === "TAKEOFF"
      ? "PREP_STUDY"
      : section === "QUOTE"
        ? "COMMERCIAL_QUOTE"
        : "PREP_SCHEDULE_PLAN";
  return {
    type: BEWORK_CONTEXT_FORMAT,
    schema_version: BEWORK_CONTEXT_SCHEMA_VERSION,
    section,
    interaction_mode: "MODIFY" as const,
    expected_output: BEWORK_PATCH_FORMAT,
    organization: { id: org.id, name: org.name },
    project: { id: project.id, title: project.title },
    target: {
      entity_type: entityType,
      id: entityId,
      version: 4,
      base_version: 4,
    },
    data: {
      note: "Modification ciblée — produire bework_patch_v1 uniquement.",
      lines_sample:
        section === "TAKEOFF"
          ? (which === "A" ? VRD_LINES : RENO_LINES).slice(0, 3)
          : undefined,
    },
    supported_operations: [],
    supported_change_intents: [],
  };
}

export function buildFixtureAutonomousContext(input: {
  which: "A" | "B";
  missionId: BeworkMissionId;
  detailLevel?: BeworkDetailLevel;
  modifySection?: "TAKEOFF" | "QUOTE" | "PLANNING";
}) {
  const which = input.which;
  const org = which === "A" ? FIXTURE_ORG_A : FIXTURE_ORG_B;
  const project = which === "A" ? FIXTURE_PROJECT_A : FIXTURE_PROJECT_B;
  const mission = getMission(input.missionId);
  const detailLevel = input.detailLevel ?? "standard";

  let raw: Record<string, unknown>;
  switch (input.missionId) {
    case "create_quote_from_takeoff":
      raw = buildQuoteCreateRaw(which) as unknown as Record<string, unknown>;
      break;
    case "fill_visit":
      raw = buildVisitRaw(which) as unknown as Record<string, unknown>;
      break;
    case "create_takeoff_from_visit":
      raw = buildTakeoffCreateRaw(which) as unknown as Record<string, unknown>;
      break;
    case "create_planning_v2":
      raw = buildPlanningCreateRaw(which) as unknown as Record<string, unknown>;
      break;
    case "planning_only":
      raw = buildModifyRaw(which, "PLANNING") as unknown as Record<string, unknown>;
      break;
    case "supply_research":
      raw = {
        ...buildModifyRaw(which, "TAKEOFF"),
        section: "SUPPLY",
        target: {
          entity_type: "SUPPLY_WORKSPACE",
          id: project.id,
          version: 1,
          base_version: 1,
        },
        data: {
          supply_needs: [],
          note: "Étude appro — simulation avant acceptation devis. Aucune commande.",
        },
      };
      break;
    case "modify_section":
    default:
      raw = buildModifyRaw(which, input.modifySection ?? "TAKEOFF") as unknown as Record<
        string,
        unknown
      >;
      break;
  }

  const lines = which === "A" ? VRD_LINES : RENO_LINES;
  const first = lines.find((l) => l.transferable)!;
  const responseContract = buildMissionResponseContract(input.missionId, {
    section: (raw.section as "TAKEOFF" | "QUOTE" | "PLANNING" | "VISIT" | "SUPPLY") ?? mission.section,
    projectId: project.id,
    entityId:
      typeof (raw.target as { id?: string | null })?.id === "string"
        ? ((raw.target as { id: string }).id)
        : project.id,
    baseVersion:
      typeof (raw.target as { version?: number })?.version === "number"
        ? (raw.target as { version: number }).version
        : 1,
    organizationId: org.id,
    studyId: which === "A" ? STUDY_A : STUDY_B,
    takeoffCodes: lines.filter((l) => l.transferable).map((l) => l.code),
    quoteExampleLine: {
      code: first.code,
      designation: first.designation,
      quantity: first.quantity_for_quote ?? 1,
      unit: first.unit,
    },
    clientCompany: project.client.company ?? project.client.name ?? org.name,
    siteName: project.title,
    data: (raw.data as Record<string, unknown>) ?? {},
  });

  return enrichContextWithAutonomy({
    context: raw,
    mission,
    detailLevel,
    organizationMemory: stubOrganizationMemory({
      id: org.id,
      name: org.name,
      kind: org.kind,
      trades: which === "A" ? ["VRD", "terrassement", "assainissement"] : ["second œuvre", "rénovation"],
      library_refs:
        which === "A"
          ? [
              { id: "lib_vrd_1", designation: "Bordure T2", unit: "ml", lot: "VRD" },
              { id: "lib_vrd_2", designation: "GNT 0/31,5", unit: "t", lot: "VRD" },
            ]
          : [
              { id: "lib_reno_1", designation: "BA13 ossature", unit: "m2", lot: "CLO" },
            ],
    }),
    responseContract,
    generatedAt: "2026-12-14T03:00:00.000Z",
  });
}
