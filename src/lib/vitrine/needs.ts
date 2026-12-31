/** Besoins du formulaire de qualification — distincts des anciens besoins « conducteur / équipes ». */

export const VITRINE_NEED_IDS = [
  "estimation_travaux",
  "etude_faisabilite",
  "consultation_entreprises",
  "analyse_devis",
  "suivi_chantier",
  "maitrise_oeuvre",
  "conseil",
  "etude_avant_achat",
] as const;

export type VitrineNeedId = (typeof VITRINE_NEED_IDS)[number];

export const VITRINE_NEED_OPTIONS: Array<{ value: VitrineNeedId; label: string }> = [
  { value: "estimation_travaux", label: "Estimation des travaux" },
  { value: "etude_faisabilite", label: "Étude de faisabilité" },
  { value: "consultation_entreprises", label: "Consultation des entreprises" },
  { value: "analyse_devis", label: "Comparaison de devis" },
  { value: "suivi_chantier", label: "Suivi de chantier" },
  { value: "maitrise_oeuvre", label: "Maîtrise d’œuvre globale" },
  { value: "conseil", label: "Je souhaite être conseillé" },
  { value: "etude_avant_achat", label: "Étude d’un bien avant achat" },
];

/** Anciens identifiants commerciaux — conservés pour lire l’historique, jamais proposés. */
export const LEGACY_COMMERCIAL_NEED_IDS = [
  "conducteur_travaux",
  "chef_chantier",
  "equipe_tp_vrd",
  "chef_equipe_tp_vrd",
  "macon_vrd",
  "accompagnement_technique",
] as const;

export function isVitrineNeedId(value: string): value is VitrineNeedId {
  return (VITRINE_NEED_IDS as readonly string[]).includes(value);
}

export function labelVitrineNeed(value: string): string {
  return VITRINE_NEED_OPTIONS.find((option) => option.value === value)?.label ?? value;
}

export function resolveVitrineNeedFromQuery(raw: string | null | undefined): VitrineNeedId | "" {
  const value = String(raw ?? "").trim();
  if (isVitrineNeedId(value)) return value;
  return "";
}
