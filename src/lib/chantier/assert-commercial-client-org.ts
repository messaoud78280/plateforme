/**
 * Contrôles d’appartenance — client commercial (ExternalOrganization).
 * Lecture seule sauf l’appelant qui décide d’écrire Project.clientExternalOrgId.
 */
import { prisma } from "@/lib/prisma";

const CLIENT_TYPES = ["CLIENT_EXT", "CLIENT"] as const;

export type CommercialClientOrgCheck =
  | { ok: true; org: { id: string; name: string; tradeName: string | null; type: string } }
  | { ok: false; error: string; code: "NOT_FOUND" | "WRONG_HOST" | "WRONG_TYPE" };

/**
 * Vérifie qu’une ExternalOrganization peut être liée comme client commercial
 * d’un chantier de `hostOrganizationId`.
 */
export async function assertCommercialClientOrg(input: {
  hostOrganizationId: string;
  externalOrgId: string;
}): Promise<CommercialClientOrgCheck> {
  const org = await prisma.externalOrganization.findFirst({
    where: { id: input.externalOrgId },
    select: {
      id: true,
      name: true,
      tradeName: true,
      type: true,
      hostOrganizationId: true,
    },
  });
  if (!org) {
    return { ok: false, error: "Client commercial introuvable.", code: "NOT_FOUND" };
  }
  if (org.hostOrganizationId !== input.hostOrganizationId) {
    return {
      ok: false,
      error: "Ce client n’appartient pas à votre entreprise.",
      code: "WRONG_HOST",
    };
  }
  if (!(CLIENT_TYPES as readonly string[]).includes(org.type)) {
    return {
      ok: false,
      error: "Seules les fiches de type client peuvent être rattachées.",
      code: "WRONG_TYPE",
    };
  }
  return {
    ok: true,
    org: {
      id: org.id,
      name: org.name,
      tradeName: org.tradeName,
      type: org.type,
    },
  };
}
