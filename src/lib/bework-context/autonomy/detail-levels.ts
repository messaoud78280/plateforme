/**
 * Niveaux de détail du contexte autonome — Phase 8.1.
 * Standard par défaut. Ne jamais retirer silencieusement une info indispensable.
 */

export const BEWORK_DETAIL_LEVELS = ["essential", "standard", "detailed"] as const;
export type BeworkDetailLevel = (typeof BEWORK_DETAIL_LEVELS)[number];

export const DEFAULT_DETAIL_LEVEL: BeworkDetailLevel = "standard";

/** Seuils d’alerte taille (octets UTF-8 du JSON pretty). */
export const CONTEXT_SIZE_SOFT_WARN_BYTES = 400_000;
export const CONTEXT_SIZE_HARD_WARN_BYTES = 800_000;

export type DetailLevelPolicy = {
  level: BeworkDetailLevel;
  include_non_transferable_takeoff_lines: boolean;
  include_takeoff_params: boolean;
  include_hypotheses_checks: boolean;
  include_visit_constraints: boolean;
  include_org_library_refs: boolean;
  max_library_refs: number;
  max_schedule_tasks_in_context: number;
};

export function resolveDetailLevelPolicy(
  level: BeworkDetailLevel = DEFAULT_DETAIL_LEVEL,
): DetailLevelPolicy {
  switch (level) {
    case "essential":
      return {
        level,
        include_non_transferable_takeoff_lines: false,
        include_takeoff_params: true,
        include_hypotheses_checks: false,
        include_visit_constraints: true,
        include_org_library_refs: false,
        max_library_refs: 0,
        max_schedule_tasks_in_context: 80,
      };
    case "detailed":
      return {
        level,
        include_non_transferable_takeoff_lines: true,
        include_takeoff_params: true,
        include_hypotheses_checks: true,
        include_visit_constraints: true,
        include_org_library_refs: true,
        max_library_refs: 40,
        max_schedule_tasks_in_context: 500,
      };
    case "standard":
    default:
      return {
        level: "standard",
        include_non_transferable_takeoff_lines: true,
        include_takeoff_params: true,
        include_hypotheses_checks: true,
        include_visit_constraints: true,
        include_org_library_refs: true,
        max_library_refs: 20,
        max_schedule_tasks_in_context: 200,
      };
  }
}

export function parseDetailLevel(raw: unknown): BeworkDetailLevel {
  if (raw === "essential" || raw === "detailed" || raw === "standard") return raw;
  return DEFAULT_DETAIL_LEVEL;
}
