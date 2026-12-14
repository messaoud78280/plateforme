/**
 * Snapshot hub à partir des fixtures Phase 8.1 (sans DB).
 */
import {
  FIXTURE_ORG_A,
  FIXTURE_PROJECT_A,
} from "@/lib/bework-context/autonomy/fixtures-phase81";
import { listOperationalMissionCards } from "./mission-ui";
import type { ChatgptHubSnapshot } from "./load-hub-snapshot";

const STUDY_A = "study_fixture_vrd_pins_01";
const VISIT_A = "visit_fixture_vrd_pins_01";
const PLAN_A = "plan_fixture_vrd_pins_01";
const QUOTE_A = "quote_fixture_vrd_pins_draft";

/** 5 lignes VRD du métré fixture (aligné Phase 8.1). */
const METRE_LINES = 5;

export function buildFixtureVrdHubSnapshot(): ChatgptHubSnapshot {
  const cards = listOperationalMissionCards();
  const project = FIXTURE_PROJECT_A;
  const org = FIXTURE_ORG_A;

  return {
    project: {
      id: project.id,
      organizationId: org.id,
      name: project.title,
      reference: project.id.slice(-6).toUpperCase(),
      clientLabel: project.client.company ?? project.client.name,
      addressLabel: `${project.site_address}, ${project.site_city}`,
      status: project.chantier_status,
      statusLabel: "Préparation",
      updatedAt: "2026-12-14T03:00:00.000Z",
    },
    counts: {
      visits: 1,
      metreLines: METRE_LINES,
      quotes: 1,
      plans: 1,
      supplyRequirements: 0,
    },
    ids: {
      latestVisitId: VISIT_A,
      latestStudyId: STUDY_A,
      latestQuoteId: QUOTE_A,
      latestPlanId: PLAN_A,
      supplyWorkspaceEntityId: project.id,
    },
    missions: cards.map((card) => {
      const available_info: string[] = [];
      const missing_info: string[] = [];
      let available = true;
      switch (card.id) {
        case "fill_visit":
          available_info.push("1 visite");
          break;
        case "create_takeoff_from_visit":
          available_info.push("Visite disponible", `${METRE_LINES} lignes métré`);
          break;
        case "create_quote_from_takeoff":
          available_info.push(`${METRE_LINES} lignes de métré`, "1 devis existant");
          break;
        case "create_planning_v2":
          available_info.push("Métré disponible", "Planning déjà présent");
          break;
        case "supply_research":
          available_info.push("Chantier ouvert");
          break;
        case "modify_section":
          available_info.push("Sections disponibles (métré, devis, planning…)");
          break;
        case "planning_only":
          available_info.push("Planning existant");
          break;
        default:
          break;
      }
      return {
        missionId: card.id,
        available,
        available_info,
        missing_info,
        card,
      };
    }),
  };
}
