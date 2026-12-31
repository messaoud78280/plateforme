/**
 * Libellés et codes de lot utilisables côté client.
 * Aucune I/O : le dossier chantier ne doit pas importer Prisma dans le navigateur.
 */

export function codeFromScopeName(name: string): string {
  const cleaned = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9\s-]/g, " ")
    .trim();
  const words = cleaned.split(/[\s-]+/).filter(Boolean);
  if (words.length === 0) return "LOT";
  if (words.length === 1) return words[0]!.slice(0, 16);
  const initials = words.map((w) => w[0]!).join("");
  return (initials.length >= 2 ? initials : words[0]!).slice(0, 12);
}

function humanUnscopedSummary(u: {
  studies: number;
  schedulePlans: number;
  quotes: number;
}): string | null {
  const parts: string[] = [];
  if (u.quotes === 1) parts.push("1 devis");
  else if (u.quotes > 1) parts.push(`${u.quotes} devis`);
  if (u.studies === 1) parts.push("1 métré");
  else if (u.studies > 1) parts.push(`${u.studies} métrés`);
  if (u.schedulePlans === 1) parts.push("1 planning");
  else if (u.schedulePlans > 1) parts.push(`${u.schedulePlans} plannings`);
  if (parts.length === 0) return null;
  const total = u.quotes + u.studies + u.schedulePlans;
  if (parts.length === 1) {
    const singular = total === 1;
    return `${parts[0]} de ce chantier ${singular ? "n’est" : "ne sont"} pas encore ${singular ? "rattaché" : "rattachés"} à un lot de travaux.`;
  }
  const last = parts.pop()!;
  return `${parts.join(", ")} et ${last} de ce chantier ne sont pas encore rattachés à un lot de travaux.`;
}

export function formatUnscopedHumanMessage(u: {
  studies: number;
  schedulePlans: number;
  quotes: number;
}): string | null {
  return humanUnscopedSummary(u);
}
