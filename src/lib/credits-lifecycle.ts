/**
 * Validité des crédits : 30 jours à compter de l'achat ou du crédit (tous forfaits).
 * `User.actionsResetAt` = date d'expiration (fin de validité), pas reset calendaire.
 */

import { prisma } from "@/lib/prisma";
import {
  areCreditsExpired,
  getCreditsExpirationDate,
} from "@/lib/credits-lifecycle-pure";

export {
  areCreditsExpired,
  formatCreditsExpiryLabel,
  getCreditsExpirationDate,
} from "@/lib/credits-lifecycle-pure";

export function buildCreditsGrantUpdate(
  actionsIncluded: number,
  from: Date = new Date(),
  options?: { preserveUsed?: number }
) {
  const used =
    options?.preserveUsed != null ? Math.max(0, Math.round(options.preserveUsed)) : 0;
  return {
    monthlyActionsTotal: actionsIncluded,
    monthlyActionsUsed: used,
    actionsResetAt: getCreditsExpirationDate(from),
  };
}

/** Périmètre crédits expirés : solde remis à zéro (crédits non utilisés perdus). */
export async function syncUserCreditsExpiry(userId: string): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      actionsResetAt: true,
      monthlyActionsTotal: true,
      monthlyActionsUsed: true,
    },
  });
  if (!user || !areCreditsExpired(user.actionsResetAt)) return false;
  if ((user.monthlyActionsTotal ?? 0) === 0 && (user.monthlyActionsUsed ?? 0) === 0) {
    return false;
  }

  await prisma.user.update({
    where: { id: userId },
    data: {
      monthlyActionsTotal: 0,
      monthlyActionsUsed: 0,
      actionsResetAt: null,
    },
  });
  return true;
}

