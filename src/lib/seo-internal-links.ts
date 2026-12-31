/** Maillage interne SEO — vitrine maîtrise d’œuvre. */

export type SeoInternalLink = { href: string; label: string };

export const SEO_INTERNAL_LINKS: Record<string, SeoInternalLink[]> = {
  "/": [
    { href: "/maitrise-oeuvre", label: "Maîtrise d’œuvre" },
    { href: "/estimation-travaux", label: "Estimation des travaux" },
    { href: "/estimation-travaux-avant-achat", label: "Avant d’acheter" },
    { href: "/maitre-oeuvre-yvelines", label: "Yvelines" },
    { href: "/demande-de-devis", label: "Présenter mon projet" },
    { href: "/contact", label: "Contact" },
  ],
  "/contact": [
    { href: "/demande-de-devis", label: "Présenter mon projet" },
    { href: "/maitrise-oeuvre", label: "Nos missions" },
  ],
  "/maitrise-oeuvre": [
    { href: "/estimation-travaux", label: "Estimation" },
    { href: "/pilotage-chantier", label: "Pilotage" },
    { href: "/reception-travaux", label: "Réception" },
  ],
};

export function getSeoInternalLinks(path: string): SeoInternalLink[] {
  return SEO_INTERNAL_LINKS[path] ?? SEO_INTERNAL_LINKS["/"] ?? [];
}
