/**
 * Dates et libellés crédits — calcul pur, sans I/O.
 * Importable côté client : le widget d’accueil ne doit pas tirer Prisma dans le navigateur.
 */
import { CREDITS_VALIDITY_DAYS } from "@/lib/subscription-plans";

export function getCreditsExpirationDate(from: Date = new Date()): Date {
  const d = new Date(from);
  d.setDate(d.getDate() + CREDITS_VALIDITY_DAYS);
  return d;
}

export function areCreditsExpired(expiresAt: Date | string | null | undefined): boolean {
  if (!expiresAt) return false;
  return Date.now() >= new Date(expiresAt).getTime();
}

export function formatCreditsExpiryLabel(expiresAt: Date | string | null | undefined): string | null {
  if (!expiresAt) return null;
  return new Date(expiresAt).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
