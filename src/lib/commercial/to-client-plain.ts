import { Prisma } from "@prisma/client";

/**
 * RSC → Client Component : Prisma Decimal n’est pas un objet plain.
 * Les dates restent des Date ; seuls les Decimal deviennent des number.
 * Fichier serveur uniquement — ne pas importer depuis un composant client.
 */
export function toClientPlain<T>(value: T): T {
  return convertClientPlain(value) as T;
}

function convertClientPlain(value: unknown): unknown {
  if (value == null) return value;
  if (Prisma.Decimal.isDecimal(value)) return value.toNumber();
  if (value instanceof Date) return value;
  if (Array.isArray(value)) return value.map(convertClientPlain);
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      out[key] = convertClientPlain(nested);
    }
    return out;
  }
  return value;
}
