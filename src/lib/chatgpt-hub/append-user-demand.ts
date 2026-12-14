/**
 * Ajoute la demande métier utilisateur après le contexte autonome.
 * Ne modifie pas le JSON de contexte — section texte séparée.
 */

export function appendUserDemandToClipboard(
  contextText: string,
  userDemand: string | null | undefined,
): string {
  const demand = typeof userDemand === "string" ? userDemand.trim() : "";
  if (!demand) return contextText;
  return `${contextText.trimEnd()}

══════════════════════════════════════
DEMANDE MÉTIER (utilisateur BeWork)
══════════════════════════════════════
${demand}
`;
}
