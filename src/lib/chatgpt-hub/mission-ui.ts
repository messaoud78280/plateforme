/**
 * Présentation métier des missions Phase 8.1 — sans jargon de formats.
 */
import {
  BEWORK_MISSION_IDS,
  BEWORK_MISSIONS,
  type BeworkMissionId,
} from "@/lib/bework-context/autonomy/missions";

export type MissionUiCard = {
  id: BeworkMissionId;
  title_fr: string;
  description_fr: string;
  expected_result_fr: string;
  /** Infos typiquement nécessaires (libellés FR). */
  needs_fr: string[];
  operational: true;
};

const UI: Record<
  BeworkMissionId,
  Omit<MissionUiCard, "id" | "operational">
> = {
  fill_visit: {
    title_fr: "Compléter une visite technique",
    description_fr:
      "Structurer les constats, mesures et points à confirmer à partir de la visite.",
    expected_result_fr: "Visite technique structurée, prête à vérifier dans BeWork.",
    needs_fr: ["Une visite technique ouverte"],
  },
  create_takeoff_from_visit: {
    title_fr: "Créer un métré depuis une visite",
    description_fr:
      "Produire une étude métré structurée à partir de la visite et des éléments déjà saisis.",
    expected_result_fr: "Brouillon de métré à prévisualiser puis enregistrer.",
    needs_fr: ["Chantier ouvert", "Visite technique (recommandée)"],
  },
  create_quote_from_takeoff: {
    title_fr: "Créer un devis depuis un métré",
    description_fr:
      "Proposer un devis commercial brouillon à partir des lignes métré chiffrables.",
    expected_result_fr: "Brouillon de devis — jamais une acceptation client.",
    needs_fr: ["Métré préparé"],
  },
  create_planning_v2: {
    title_fr: "Générer un planning prévisionnel",
    description_fr:
      "Proposer un planning d’exécution dès le chiffrage, sans exiger d’acceptation du devis.",
    expected_result_fr: "Planning prévisionnel à contrôler avant enregistrement.",
    needs_fr: ["Métré (recommandé)", "Devis brouillon optionnel"],
  },
  supply_research: {
    title_fr: "Étudier les besoins en approvisionnement",
    description_fr:
      "Proposer besoins matériaux, fournisseurs et offres — possible avant acceptation du devis.",
    expected_result_fr: "Proposition d’approvisionnements à valider (aucune commande).",
    needs_fr: ["Chantier ouvert"],
  },
  modify_section: {
    title_fr: "Modifier une partie du chantier",
    description_fr:
      "Ajuster une section déjà existante (métré, devis, visite, suivi, documents, appro…).",
    expected_result_fr: "Modifications ciblées à comparer avant application.",
    needs_fr: ["Document ou section cible ouverte"],
  },
  planning_only: {
    title_fr: "Modifier uniquement le planning",
    description_fr:
      "Ajuster tâches, durées ou dépendances sans toucher au métré ni au devis.",
    expected_result_fr: "Mise à jour du planning uniquement.",
    needs_fr: ["Planning existant"],
  },
};

export function listOperationalMissionCards(): MissionUiCard[] {
  return BEWORK_MISSION_IDS.map((id) => ({
    id,
    ...UI[id],
    operational: true as const,
  }));
}

export function getMissionUiCard(id: BeworkMissionId): MissionUiCard {
  return { id, ...UI[id], operational: true };
}

export function missionExpectedModule(
  id: BeworkMissionId,
): "QUOTE" | "TAKEOFF" | "PLANNING" | "VISIT" | "SUPPLY" | "PATCH" {
  const section = BEWORK_MISSIONS[id].section;
  if (id === "create_quote_from_takeoff") return "QUOTE";
  if (id === "create_takeoff_from_visit") return "TAKEOFF";
  if (id === "create_planning_v2" || id === "planning_only") return "PLANNING";
  if (id === "fill_visit") return "VISIT";
  if (id === "supply_research") return "SUPPLY";
  if (section === "QUOTE") return "QUOTE";
  if (section === "TAKEOFF") return "TAKEOFF";
  if (section === "PLANNING") return "PLANNING";
  if (section === "VISIT") return "VISIT";
  if (section === "SUPPLY") return "SUPPLY";
  return "PATCH";
}

export function chatgptHubHref(
  projectId: string,
  opts?: {
    mission?: BeworkMissionId | string | null;
    visitId?: string | null;
    studyId?: string | null;
    entityId?: string | null;
    section?: string | null;
    step?: "prepare" | "import" | "verify" | "history" | null;
  },
): string {
  const q = new URLSearchParams();
  if (opts?.mission) q.set("mission", opts.mission);
  if (opts?.visitId) q.set("visitId", opts.visitId);
  if (opts?.studyId) q.set("studyId", opts.studyId);
  if (opts?.entityId) q.set("entityId", opts.entityId);
  if (opts?.section) q.set("section", opts.section);
  if (opts?.step) q.set("step", opts.step);
  const qs = q.toString();
  return `/dashboard/projets/${projectId}/chatgpt${qs ? `?${qs}` : ""}`;
}
