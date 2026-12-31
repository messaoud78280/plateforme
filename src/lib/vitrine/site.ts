/**
 * Positionnement public BeWork — bureau d’études & maîtrise d’œuvre.
 * Source unique pour navigation, CTA, signatures et coordonnées vérifiées.
 */

export const VITRINE_SIGNATURE = "Bureau d’études & maîtrise d’œuvre";
export const VITRINE_SIGNATURE_SHORT = "Maîtrise d’œuvre";
export const VITRINE_SLOGAN = "Vos travaux maîtrisés, de la première estimation à la réception.";
export const VITRINE_SLOGAN_SECONDARY = "Estimer. Organiser. Piloter.";
export const VITRINE_HERO_KICKER = "BEWORK — BUREAU D’ÉTUDES & MAÎTRISE D’ŒUVRE";
export const VITRINE_VALUE =
  "BeWork accompagne les particuliers et les professionnels dans la préparation et la maîtrise de leurs projets de travaux, depuis les premières études jusqu’à la réception.";

export const VITRINE_CONTACT_EMAIL = "contact@bework.fr";
export const VITRINE_EDITOR = "OFC Création d’entreprise";
export const VITRINE_ADDRESS = "6 rue Henri Dunant, 78280 Guyancourt";

export const VITRINE_CTA_PRIMARY = {
  href: "/demande-de-devis",
  label: "Étudier mon projet",
} as const;

export const VITRINE_CTA_STUDY = {
  href: "/demande-de-devis",
  label: "Faire étudier mon projet",
} as const;

export const VITRINE_CTA_MISSIONS = {
  href: "/#missions",
  label: "Découvrir nos missions",
} as const;

export type VitrineNavChild = { href: string; label: string };
export type VitrineNavItem = {
  href: string;
  label: string;
  children?: readonly VitrineNavChild[];
};

export const VITRINE_NAV_ITEMS: readonly VitrineNavItem[] = [
  {
    href: "/maitrise-oeuvre",
    label: "Nos missions",
    children: [
      { href: "/maitrise-oeuvre", label: "Maîtrise d’œuvre" },
      { href: "/bureau-etudes-batiment", label: "Bureau d’études bâtiment" },
      { href: "/etude-faisabilite", label: "Étude de faisabilité" },
      { href: "/estimation-travaux", label: "Estimation des travaux" },
      { href: "/consultation-entreprises", label: "Consultation des entreprises" },
      { href: "/analyse-devis-travaux", label: "Analyse des devis" },
      { href: "/pilotage-chantier", label: "Pilotage de chantier" },
      { href: "/suivi-chantier", label: "Suivi de chantier" },
      { href: "/coordination-travaux-opc", label: "Coordination OPC" },
      { href: "/reception-travaux", label: "Réception des travaux" },
    ],
  },
  {
    href: "/renovation-maison",
    label: "Nos expertises",
    children: [
      { href: "/renovation-maison", label: "Rénovation de maison" },
      { href: "/renovation-appartement", label: "Rénovation d’appartement" },
      { href: "/extension-maison", label: "Extension" },
      { href: "/surelevation-maison", label: "Surélévation" },
      { href: "/renovation-energetique", label: "Rénovation énergétique" },
      { href: "/amenagement-exterieur", label: "Aménagement extérieur" },
      { href: "/terrassement-vrd", label: "Terrassement et VRD" },
      { href: "/coproprietes", label: "Copropriétés" },
      { href: "/investisseurs-immobiliers", label: "Investisseurs" },
    ],
  },
  { href: "/estimation-travaux-avant-achat", label: "Avant d’acheter" },
  { href: "/notre-methode", label: "Notre méthode" },
  { href: "/nos-projets", label: "Nos projets" },
  { href: "/a-propos", label: "À propos" },
  { href: "/contact", label: "Contact" },
] as const;

export const VITRINE_FOOTER_MISSIONS = [
  { href: "/maitrise-oeuvre", label: "Maîtrise d’œuvre" },
  { href: "/estimation-travaux", label: "Estimation des travaux" },
  { href: "/consultation-entreprises", label: "Consultation des entreprises" },
  { href: "/pilotage-chantier", label: "Pilotage de chantier" },
  { href: "/reception-travaux", label: "Réception des travaux" },
] as const;

export const VITRINE_FOOTER_EXPERTISES = [
  { href: "/renovation-maison", label: "Rénovation de maison" },
  { href: "/extension-maison", label: "Extension" },
  { href: "/renovation-energetique", label: "Rénovation énergétique" },
  { href: "/coproprietes", label: "Copropriétés" },
  { href: "/terrassement-vrd", label: "Terrassement et VRD" },
] as const;

export const VITRINE_COMMUNES = [
  "Guyancourt",
  "Versailles",
  "Saint-Quentin-en-Yvelines",
  "Montigny-le-Bretonneux",
  "Voisins-le-Bretonneux",
  "Bois-d’Arcy",
  "Saint-Cyr-l’École",
  "Plaisir",
  "Élancourt",
  "Maurepas",
  "Trappes",
  "Le Chesnay-Rocquencourt",
  "Vélizy-Villacoublay",
  "Rambouillet",
] as const;

export const VITRINE_PUBLIC_PATHS = [
  "/",
  "/maitrise-oeuvre",
  "/bureau-etudes-batiment",
  "/etude-faisabilite",
  "/estimation-travaux",
  "/estimation-travaux-avant-achat",
  "/consultation-entreprises",
  "/analyse-devis-travaux",
  "/pilotage-chantier",
  "/suivi-chantier",
  "/coordination-travaux-opc",
  "/reception-travaux",
  "/renovation-maison",
  "/renovation-appartement",
  "/extension-maison",
  "/surelevation-maison",
  "/renovation-energetique",
  "/amenagement-exterieur",
  "/terrassement-vrd",
  "/coproprietes",
  "/investisseurs-immobiliers",
  "/maitre-oeuvre-yvelines",
  "/notre-methode",
  "/nos-projets",
  "/a-propos",
  "/contact",
  "/demande-de-devis",
  "/mentions-legales",
  "/politique-confidentialite",
  "/conditions-generales-vente",
] as const;

export function devisHref(besoin?: string): string {
  return besoin ? `/demande-de-devis?besoin=${encodeURIComponent(besoin)}` : "/demande-de-devis";
}
