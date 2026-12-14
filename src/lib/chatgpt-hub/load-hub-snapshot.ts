/**
 * Snapshot identité + disponibilité missions pour le hub ChatGPT (lecture seule).
 */
import { prisma } from "@/lib/prisma";
import { chantierStatusDisplayLabel } from "@/lib/chantier/cockpit-ops";
import { projectSignatureRef } from "@/lib/chantier/craft-signature";
import { buildProjectPresentation } from "@/lib/chantier/party-labels";
import {
  listOperationalMissionCards,
  type MissionUiCard,
} from "./mission-ui";
import type { BeworkMissionId } from "@/lib/bework-context/autonomy/missions";

export type MissionAvailability = {
  missionId: BeworkMissionId;
  available: boolean;
  available_info: string[];
  missing_info: string[];
  card: MissionUiCard;
};

export type ChatgptHubSnapshot = {
  project: {
    id: string;
    organizationId: string;
    name: string;
    reference: string;
    clientLabel: string | null;
    addressLabel: string | null;
    status: string;
    statusLabel: string;
    updatedAt: string;
  };
  counts: {
    visits: number;
    metreLines: number;
    quotes: number;
    plans: number;
    supplyRequirements: number;
  };
  ids: {
    latestVisitId: string | null;
    latestStudyId: string | null;
    latestQuoteId: string | null;
    latestPlanId: string | null;
    supplyWorkspaceEntityId: string | null;
  };
  missions: MissionAvailability[];
};

export async function loadChatgptHubSnapshot(
  projectId: string,
  orgId: string,
): Promise<ChatgptHubSnapshot | null> {
  const project = await prisma.project.findFirst({
    where: { id: projectId, organizationId: orgId },
    select: {
      id: true,
      organizationId: true,
      title: true,
      siteAddress: true,
      siteCity: true,
      chantierStatus: true,
      updatedAt: true,
      client: {
        select: {
          id: true,
          name: true,
          company: true,
          personType: true,
          role: true,
          accessStatus: true,
        },
      },
      clientExternalOrg: {
        select: { id: true, name: true, tradeName: true },
      },
      organization: { select: { name: true } },
    },
  });
  if (!project || !project.organizationId) return null;

  const presentation = buildProjectPresentation({
    title: project.title,
    client: project.client,
    assignedTo: null,
    hostOrganizationName: project.organization?.name ?? null,
    clientExternalOrg: project.clientExternalOrg
      ? {
          id: project.clientExternalOrg.id,
          name: project.clientExternalOrg.name,
          tradeName: project.clientExternalOrg.tradeName,
        }
      : null,
  });

  const addressParts = [
    project.siteAddress?.trim() || null,
    project.siteCity?.trim() || null,
  ].filter(Boolean);
  const addressLabel = addressParts.length ? addressParts.join(", ") : null;

  const [visits, studies, quotes, plans, supplyCount] = await Promise.all([
    prisma.siteVisit.findMany({
      where: { projectId, organizationId: orgId },
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: { id: true },
    }),
    prisma.prepStudy.findMany({
      where: { projectId, organizationId: orgId, archivedAt: null },
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: { id: true },
    }),
    prisma.commercialQuote.findMany({
      where: { projectId, organizationId: orgId },
      orderBy: { updatedAt: "desc" },
      take: 10,
      select: { id: true, status: true },
    }),
    prisma.prepSchedulePlan.findMany({
      where: { projectId, organizationId: orgId },
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: { id: true },
    }),
    prisma.materialRequirement.count({
      where: { projectId, organizationId: orgId },
    }),
  ]);

  let metreLines = 0;
  const latestStudyId = studies[0]?.id ?? null;
  if (latestStudyId) {
    metreLines = await prisma.prepTakeoffLine.count({
      where: { studyId: latestStudyId },
    });
  }

  const hasVisit = visits.length > 0;
  const hasMetre = studies.length > 0 && metreLines > 0;
  const hasPlan = plans.length > 0;
  const latestQuoteId = quotes[0]?.id ?? null;

  const cards = listOperationalMissionCards();
  const missions: MissionAvailability[] = cards.map((card) => {
    const available_info: string[] = [];
    const missing_info: string[] = [];
    let available = true;

    switch (card.id) {
      case "fill_visit":
        if (hasVisit) available_info.push(`${visits.length} visite(s)`);
        else {
          available = false;
          missing_info.push("Aucune visite technique sur ce chantier");
        }
        break;
      case "create_takeoff_from_visit":
        if (hasVisit) available_info.push("Visite disponible");
        else missing_info.push("Visite technique recommandée (absente)");
        if (hasMetre) available_info.push(`${metreLines} lignes métré déjà présentes`);
        break;
      case "create_quote_from_takeoff":
        if (hasMetre) available_info.push(`${metreLines} lignes de métré`);
        else {
          available = false;
          missing_info.push("Métré requis avant création du devis");
        }
        if (quotes.length) {
          available_info.push(`${quotes.length} devis existant(s)`);
        }
        break;
      case "create_planning_v2":
        if (hasMetre) available_info.push("Métré disponible");
        else missing_info.push("Métré recommandé (absent)");
        if (hasPlan) available_info.push("Planning déjà présent");
        break;
      case "supply_research":
        available_info.push("Chantier ouvert");
        if (supplyCount) {
          available_info.push(`${supplyCount} besoin(s) déjà listé(s)`);
        }
        break;
      case "modify_section":
        available_info.push("Sélectionnez la section cible dans le hub ou via un raccourci module");
        break;
      case "planning_only":
        if (hasPlan) available_info.push("Planning existant");
        else {
          available = false;
          missing_info.push("Créez d’abord un planning prévisionnel");
        }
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
  });

  return {
    project: {
      id: project.id,
      organizationId: project.organizationId,
      name: presentation.displayTitle,
      reference: projectSignatureRef(project.id),
      clientLabel: presentation.clientLabel,
      addressLabel,
      status: project.chantierStatus,
      statusLabel: chantierStatusDisplayLabel(project.chantierStatus),
      updatedAt: project.updatedAt.toISOString(),
    },
    counts: {
      visits: visits.length,
      metreLines,
      quotes: quotes.length,
      plans: plans.length,
      supplyRequirements: supplyCount,
    },
    ids: {
      latestVisitId: visits[0]?.id ?? null,
      latestStudyId,
      latestQuoteId,
      latestPlanId: plans[0]?.id ?? null,
      supplyWorkspaceEntityId: project.id,
    },
    missions,
  };
}
