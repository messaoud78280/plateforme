/**
 * Facturation visite — recopier l’adresse commerciale distincte du chantier.
 * Aucun rapprochement par titre. Une adresse vide n’est pas une preuve d’identité.
 */
import type { SiteVisitPrep } from "@/lib/site-visits/types";

export type CommercialBillingSource = {
  address?: string | null;
  zipCode?: string | null;
  city?: string | null;
};

function normalizeAddress(value: string | null | undefined): string {
  return (value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function formatCommercialBillingAddress(
  source: CommercialBillingSource | null | undefined,
): string {
  if (!source) return "";
  return [source.address, source.zipCode, source.city]
    .map((part) => (part ?? "").trim())
    .filter(Boolean)
    .join(", ");
}

export function commercialBillingDiffersFromSite(input: {
  siteAddress: string;
  commercial: CommercialBillingSource | null | undefined;
}): boolean {
  const billing = normalizeAddress(formatCommercialBillingAddress(input.commercial));
  const site = normalizeAddress(input.siteAddress);
  if (!billing || !site) return false;
  return billing !== site && !site.includes(billing) && !billing.includes(site);
}

/**
 * Si la visite n’a pas encore d’adresse de facturation saisie et que la fiche
 * commerciale porte une adresse distincte du site, la recopier sans écraser
 * une saisie conducteur déjà présente.
 */
export function applyCommercialBillingToVisitPrep(input: {
  siteAddress: string;
  prep: SiteVisitPrep | null;
  commercial: CommercialBillingSource | null | undefined;
}): SiteVisitPrep | null {
  const prep = input.prep ? { ...input.prep } : {};
  if (prep.clientAddress?.trim()) return input.prep;
  if (prep.billingSameAsSite === false && prep.clientAddress?.trim()) {
    return input.prep;
  }
  if (
    !commercialBillingDiffersFromSite({
      siteAddress: input.siteAddress,
      commercial: input.commercial,
    })
  ) {
    return input.prep;
  }
  return {
    ...prep,
    clientAddress: input.commercial?.address?.trim() || null,
    clientZipCode: input.commercial?.zipCode?.trim() || null,
    clientCity: input.commercial?.city?.trim() || null,
    billingSameAsSite: false,
  };
}
