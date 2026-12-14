/**
 * Récapitulatif lisible du contenu transmis à ChatGPT — données réelles uniquement.
 */

export type ContextSummaryBullet = {
  label: string;
  detail?: string | null;
};

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function countArray(value: unknown): number {
  return Array.isArray(value) ? value.length : 0;
}

/**
 * Construit des puces à partir du contexte autonome déjà assemblé.
 */
export function buildContextSummaryBullets(
  context: Record<string, unknown>,
): ContextSummaryBullet[] {
  const bullets: ContextSummaryBullet[] = [];
  const project = asRecord(context.project);
  const site = asRecord(context.site);
  const client = asRecord(context.client);
  const takeoff = asRecord(context.takeoff);
  const visit = asRecord(context.visit);
  const quote = asRecord(context.quote);
  const planning = asRecord(context.planning ?? context.schedule);
  const supply = asRecord(context.supply);
  const autonomy = asRecord(context.autonomy);

  const projectName =
    (typeof project.name === "string" && project.name) ||
    (typeof project.title === "string" && project.title) ||
    (typeof site.name === "string" && site.name) ||
    null;
  if (projectName) {
    bullets.push({ label: "Informations générales du chantier", detail: projectName });
  } else {
    bullets.push({ label: "Informations générales du chantier" });
  }

  const clientLabel =
    (typeof client.company === "string" && client.company) ||
    (typeof client.fullName === "string" && client.fullName) ||
    (typeof client.name === "string" && client.name) ||
    null;
  if (clientLabel) {
    bullets.push({ label: "Client commercial", detail: clientLabel });
  }

  const visitCount =
    countArray(context.visits) ||
    (visit.id || visit.title || Object.keys(visit).length > 0 ? 1 : 0);
  if (visitCount > 0) {
    bullets.push({
      label:
        visitCount === 1
          ? "1 visite technique"
          : `${visitCount} visites techniques`,
    });
  }

  const lines = Array.isArray(takeoff.lines) ? takeoff.lines : [];
  if (lines.length > 0) {
    bullets.push({
      label:
        lines.length === 1
          ? "1 ligne de métré"
          : `${lines.length} lignes de métré`,
    });
  }

  const quoteCount =
    countArray(context.quotes) ||
    (quote.id || quote.title || Object.keys(quote).length > 2 ? 1 : 0);
  if (quoteCount > 0) {
    bullets.push({
      label:
        quoteCount === 1 ? "1 devis existant" : `${quoteCount} devis existants`,
    });
  }

  const planTasks =
    countArray(planning.tasks) ||
    countArray(asRecord(planning.plan).tasks);
  if (planTasks > 0 || planning.id || planning.plan_id) {
    bullets.push({
      label:
        planTasks > 0
          ? `1 planning (${planTasks} tâche${planTasks > 1 ? "s" : ""})`
          : "1 planning",
    });
  }

  const constraints =
    countArray(visit.constraints) ||
    countArray(context.constraints) ||
    countArray(asRecord(context.visit_summary).constraints);
  if (constraints > 0) {
    bullets.push({
      label:
        constraints === 1
          ? "1 contrainte technique"
          : `${constraints} contraintes techniques`,
    });
  }

  const supplyReqs =
    countArray(supply.requirements) || countArray(supply.needs);
  if (supplyReqs > 0) {
    bullets.push({
      label:
        supplyReqs === 1
          ? "1 besoin d’approvisionnement"
          : `${supplyReqs} besoins d’approvisionnement`,
    });
  }

  const missing = Array.isArray(autonomy.missing_information)
    ? autonomy.missing_information.filter((x) => typeof x === "string")
    : [];
  if (missing.length === 0) {
    const warnings = Array.isArray(asRecord(context.meta).warnings)
      ? (asRecord(context.meta).warnings as unknown[])
      : [];
    void warnings;
  }

  return bullets;
}

export function extractMissingFromContext(
  context: Record<string, unknown>,
): string[] {
  const autonomy = asRecord(context.autonomy);
  const mission = asRecord(autonomy.mission);
  const missing: string[] = [];

  if (Array.isArray(autonomy.missing_information)) {
    for (const m of autonomy.missing_information) {
      if (typeof m === "string" && m.trim()) missing.push(m.trim());
    }
  }
  if (Array.isArray(context.missing_information)) {
    for (const m of context.missing_information) {
      if (typeof m === "string" && m.trim()) missing.push(m.trim());
    }
  }
  if (Array.isArray(mission.missing)) {
    for (const m of mission.missing) {
      if (typeof m === "string" && m.trim()) missing.push(m.trim());
    }
  }

  return [...new Set(missing)];
}
