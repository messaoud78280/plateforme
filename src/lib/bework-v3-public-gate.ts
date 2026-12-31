/**
 * Chemins publics legacy — confidentialité / migration SEO vers la vitrine maîtrise d’œuvre.
 * Utilisé par proxy + robots — le contenu ne doit plus être servi comme offre commerciale.
 */

import {
  isVitrineGonePath,
  resolveVitrineRedirect,
} from "@/lib/vitrine/redirects";

/** Ressources qui exposent outils, prompts, méthode ou stack. */
export const BEWORK_V3_CONFIDENTIAL_PREFIXES = [
  "/ressources/tuto-skill-",
  "/ressources/tuto-dispatch",
  "/ressources/tuto-tri-dce",
  "/ressources/guide-",
  "/ressources/bework-maitrise-doeuvre",
  "/ressources/compte-rendu-chantier-guide-btp",
  "/ressources/pdf/",
  "/programmes/",
] as const;

export const BEWORK_V3_LEGACY_RESOURCE_HUBS = [
  "/ressources",
  "/ressources/guides",
  "/ressources/tutos",
] as const;

export const BEWORK_V3_LEGACY_BTP_PREFIXES = [
  "/services",
  "/assistant-travaux-",
  "/assistant-administratif-",
  "/assistants-administratifs-taches",
  "/externaliser-administratif",
  "/externalisation-administrative-btp-",
  "/reponse-appel-offres-btp",
  "/facturation-chorus-pro-btp",
  "/gestion-marche-public-btp",
  "/promoteurs-immobiliers",
  "/admin-btp-sans-recruter",
  "/comparatif-assistance-travaux-btp",
  "/checklist-depot-appel-offres-btp",
  "/relance-devis-btp",
  "/impayes-btp-relances",
  "/situation-travaux-btp",
  "/dict-dt-travaux",
  "/avenant-chantier",
  "/suivi-fournisseurs-chantier",
  "/devis-retard-btp",
  "/chantier-mal-suivi",
  "/facture-impayee-btp",
  "/artisan-deborde-administratif",
  "/cas-clients",
  "/pilotage-travaux",
  "/blog",
] as const;

export const BEWORK_FORMATION_COMMERCIAL_EXACT = [
  "/formation",
  "/pour-qui",
  "/tarifs",
  "/faq",
  "/essayer",
  "/essayer/confirmation",
  "/notre-facon-de-travailler",
  "/formation-professionnelle-btp",
  "/formation-conducteur-de-travaux",
  "/formation-chef-de-chantier",
  "/formation-chef-equipe-tp-vrd",
  "/formation-compagnons-chantier",
  "/formation-modes-operatoires-chantier",
  "/organisme-formation",
] as const;

export const BEWORK_FORMATION_COMMERCIAL_PREFIXES = [
  "/demonstrations",
] as const;

/** Ancien silo formation — plus allowlisté. */
export const BEWORK_FORMATION_BTP_ALLOWLIST = [] as const;

export const BEWORK_LEGACY_REDIRECT_MAP: Record<string, string> = {
  "/pilotage-travaux": "/pilotage-chantier",
  "/reponse-appel-offres-btp": "/consultation-entreprises",
  "/gestion-marche-public-btp": "/consultation-entreprises",
  "/checklist-depot-appel-offres-btp": "/consultation-entreprises",
  "/situation-travaux-btp": "/pilotage-chantier",
  "/chantier-mal-suivi": "/suivi-chantier",
  "/services": "/maitrise-oeuvre",
  "/formation": "/maitrise-oeuvre",
  "/pour-qui": "/a-propos",
  "/tarifs": "/demande-de-devis",
  "/demonstrations": "/notre-methode",
  "/faq": "/contact",
  "/essayer": "/demande-de-devis",
  "/essayer/confirmation": "/contact",
  "/notre-facon-de-travailler": "/notre-methode",
  "/conduite-de-travaux": "/maitrise-oeuvre",
  "/equipes-tp-vrd": "/terrassement-vrd",
  "/ingenierie-et-marches-btp": "/bureau-etudes-batiment",
};

export function isBeworkV3ConfidentialPath(pathname: string): boolean {
  const p = pathname.toLowerCase();
  if (p.startsWith("/ressources/pdf/")) return true;
  if (p.startsWith("/programmes/")) return true;
  return BEWORK_V3_CONFIDENTIAL_PREFIXES.some((prefix) =>
    p.startsWith(prefix.toLowerCase()),
  );
}

export function isBeworkV3LegacyBtpPath(pathname: string): boolean {
  const p = pathname.toLowerCase();
  if (BEWORK_V3_LEGACY_RESOURCE_HUBS.some((h) => p === h || p === `${h}/`)) {
    return true;
  }
  if (p.startsWith("/ressources/")) return true;
  return BEWORK_V3_LEGACY_BTP_PREFIXES.some((prefix) => {
    const pre = prefix.toLowerCase();
    return p === pre || p === `${pre}/` || p.startsWith(pre);
  });
}

export function isBeworkFormationBtpAllowlisted(pathname: string): boolean {
  void pathname;
  return false;
}

export function isBeworkFormationCommercialPath(pathname: string): boolean {
  const p = pathname.toLowerCase().replace(/\/$/, "") || "/";
  if (BEWORK_FORMATION_COMMERCIAL_EXACT.some((path) => p === path.toLowerCase())) {
    return true;
  }
  return BEWORK_FORMATION_COMMERCIAL_PREFIXES.some((prefix) => {
    const pre = prefix.toLowerCase();
    return p === pre || p.startsWith(`${pre}/`);
  });
}

export function resolveLegacyMarketingRedirect(pathname: string): string {
  const vitrine = resolveVitrineRedirect(pathname);
  if (vitrine) return vitrine;
  const p = pathname.toLowerCase().replace(/\/$/, "") || "/";
  if (BEWORK_LEGACY_REDIRECT_MAP[p]) return BEWORK_LEGACY_REDIRECT_MAP[p];

  if (p.startsWith("/demonstrations")) return "/notre-methode";
  if (p === "/formation" || p.startsWith("/formation/")) {
    return "/maitrise-oeuvre";
  }
  if (p.startsWith("/assistant-travaux") || p.startsWith("/pilotage")) {
    return "/pilotage-chantier";
  }
  if (
    p.includes("appel-offres") ||
    p.includes("marche-public") ||
    p.includes("chorus")
  ) {
    return "/consultation-entreprises";
  }
  if (isBeworkV3LegacyBtpPath(pathname)) return "/maitrise-oeuvre";
  if (isBeworkFormationCommercialPath(pathname)) return "/maitrise-oeuvre";
  return "/";
}

export { isVitrineGonePath };
