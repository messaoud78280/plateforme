/**
 * Périmètre d’identifiants autorisés pour un patch — calculé côté serveur
 * à partir du sous-graphe réellement chargé (org + chantier + entité).
 * Ne jamais faire confiance à une liste fournie par le navigateur ou ChatGPT.
 */
import type { ImpactSubgraph } from "@/lib/bework-patch/impact/types";

/** True si le sous-graphe contient des entités exploitables pour le contrôle. */
export function subgraphHasScopedEntities(subgraph: ImpactSubgraph): boolean {
  return Boolean(
    subgraph.study ||
      subgraph.quotes.length > 0 ||
      subgraph.plans.length > 0 ||
      subgraph.visit ||
      subgraph.followUp ||
      subgraph.report ||
      subgraph.notice ||
      subgraph.supply,
  );
}

export function collectAllowedTargetIdsFromSubgraph(
  subgraph: ImpactSubgraph,
): string[] {
  const ids = new Set<string>();

  if (subgraph.projectId) ids.add(subgraph.projectId);

  const study = subgraph.study;
  if (study) {
    ids.add(study.id);
    for (const line of study.lines) ids.add(line.id);
    for (const param of study.params) ids.add(param.id);
  }

  for (const quote of subgraph.quotes) {
    ids.add(quote.id);
    if (quote.versionId) ids.add(quote.versionId);
    for (const line of quote.lines) ids.add(line.id);
  }

  for (const link of subgraph.quoteLinks) {
    ids.add(link.id);
    ids.add(link.quoteLineId);
  }

  for (const plan of subgraph.plans) {
    ids.add(plan.id);
    for (const task of plan.tasks) ids.add(task.id);
  }

  if (subgraph.visit) ids.add(subgraph.visit.id);
  if (subgraph.followUp) {
    ids.add(subgraph.followUp.id);
    if (subgraph.followUp.prepSchedulePlanId) {
      ids.add(subgraph.followUp.prepSchedulePlanId);
    }
  }
  if (subgraph.report) ids.add(subgraph.report.id);
  if (subgraph.notice) ids.add(subgraph.notice.id);

  return [...ids];
}
