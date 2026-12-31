/** Redirections permanentes des anciennes URL commerciales vers la nouvelle offre. */

export const VITRINE_PERMANENT_REDIRECTS: Record<string, string> = {
  "/conduite-de-travaux": "/maitrise-oeuvre",
  "/equipes-tp-vrd": "/terrassement-vrd",
  "/ingenierie-et-marches-btp": "/bureau-etudes-batiment",
  "/expertises-tce": "/maitrise-oeuvre",
  "/accompagnement-technique-chantier": "/suivi-chantier",
  "/pilotage-travaux": "/pilotage-chantier",
  "/plateforme-ia": "/notre-methode",
  "/services": "/maitrise-oeuvre",
  "/cas-clients": "/nos-projets",
  "/chantier-mal-suivi": "/suivi-chantier",
  "/situation-travaux-btp": "/pilotage-chantier",
  "/tarifs": "/demande-de-devis",
  "/faq": "/contact",
  "/pour-qui": "/a-propos",
  "/notre-facon-de-travailler": "/notre-methode",
  "/assistant-travaux": "/maitre-oeuvre-yvelines",
  "/assistant-travaux-ia": "/maitrise-oeuvre",
  "/assistant-travaux-paris": "/maitre-oeuvre-yvelines",
  "/assistant-travaux-france": "/maitre-oeuvre-yvelines",
};

/** Offres retirées sans équivalent commercial : réponse 410. */
export const VITRINE_GONE_PATHS = [
  "/formation",
  "/formation-professionnelle-btp",
  "/formation-conducteur-de-travaux",
  "/formation-chef-de-chantier",
  "/formation-chef-equipe-tp-vrd",
  "/formation-compagnons-chantier",
  "/formation-modes-operatoires-chantier",
  "/organisme-formation",
  "/marches-publics-prives",
  "/reponse-appel-offres-btp",
  "/gestion-marche-public-btp",
  "/checklist-depot-appel-offres-btp",
  "/essayer",
  "/essayer/confirmation",
  "/demonstrations",
  "/assistant-travaux-lyon",
  "/assistant-travaux-marseille",
  "/assistant-travaux-lille",
  "/assistant-travaux-bordeaux",
  "/assistant-travaux-toulouse",
  "/assistant-travaux-geneve",
  "/assistant-travaux-bruxelles",
  "/assistant-travaux-luxembourg",
  "/assistant-travaux-suisse",
  "/assistant-travaux-belgique",
] as const;

export function isVitrineGonePath(pathname: string): boolean {
  const p = pathname.toLowerCase().replace(/\/$/, "") || "/";
  if (p === "/formation" || p.startsWith("/formation/")) return true;
  if (p.startsWith("/demonstrations")) return true;
  return (VITRINE_GONE_PATHS as readonly string[]).includes(p);
}

export function resolveVitrineRedirect(pathname: string): string | null {
  const p = pathname.toLowerCase().replace(/\/$/, "") || "/";
  return VITRINE_PERMANENT_REDIRECTS[p] ?? null;
}
