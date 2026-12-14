/**
 * Messages métier Phase 8.2 — pas de jargon technique en premier niveau.
 */

export const WRONG_CONTEXT_MESSAGE_FR =
  "Vous avez collé les informations du chantier destinées à ChatGPT.\n\nEnvoyez ces informations à ChatGPT, puis copiez sa réponse dans cette fenêtre.";

export const WRONG_CONTEXT_ACTIONS = [
  "recopy_context",
  "paste_response",
  "view_instructions",
] as const;

export function crossModuleMessageFr(opts: {
  detectedLabel: string;
  expectedModule: string | null | undefined;
}): string {
  return `Cette réponse contient un ${opts.detectedLabel.toLowerCase()}. Souhaitez-vous ouvrir sa prévisualisation ?`;
}

export function ambiguousBlocksMessageFr(count: number): string {
  return `${count} blocs JSON ont été détectés. Sélectionnez celui qui correspond à la réponse ChatGPT à importer.`;
}

export function duplicateMessageFr(certain: boolean): string {
  return certain
    ? "Cette réponse a déjà été appliquée (contenu identique). Aucune nouvelle création n’a été effectuée."
    : "Une proposition très similaire a déjà été enregistrée. Confirmez si vous souhaitez vraiment créer un doublon volontaire.";
}

export function dbUnavailableMessageFr(): string {
  return "La base de données est temporairement indisponible. Ce n’est pas une erreur de la réponse ChatGPT. Réessayez lorsque la connexion sera rétablie.";
}

export function bindingMissingMessageFr(): string {
  return "Ce JSON de création ne contient pas l’identifiant du chantier. Confirmez explicitement le chantier cible avant validation — BeWork ne déduit jamais le chantier depuis le seul nom ou l’adresse du client.";
}
