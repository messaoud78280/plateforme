/**
 * Préremplissage Nouveau devis depuis un chantier vérifié.
 * Aucun rapprochement par titre. Un identifiant inconnu est ignoré.
 */

export function resolveQuoteCreatePrefill(input: {
  requestedProjectId?: string | null;
  projects: Array<{ id: string; clientExternalOrgId?: string | null }>;
  clientIds: string[];
}): { projectId: string; clientId: string } {
  const requested = input.requestedProjectId?.trim() ?? "";
  if (!requested) return { projectId: "", clientId: "" };
  const project = input.projects.find((p) => p.id === requested);
  if (!project) return { projectId: "", clientId: "" };
  const commercialId = project.clientExternalOrgId?.trim() ?? "";
  const clientId =
    commercialId && input.clientIds.includes(commercialId) ? commercialId : "";
  return { projectId: project.id, clientId };
}
