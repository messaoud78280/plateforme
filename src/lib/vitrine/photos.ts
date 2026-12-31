/** Bibliothèque photographique de la vitrine. Aucune image n’est une réalisation BeWork. */

export type VitrinePhoto = {
  src: string;
  alt: string;
  width: number;
  height: number;
};

export const VITRINE_PHOTOS = {
  hero: {
    src: "/vitrine/01-hero.jpg",
    alt: "Maison contemporaine aux larges baies, photographie d’illustration architecturale",
    width: 2000,
    height: 1333,
  },
  architecture: {
    src: "/vitrine/09-renovation.jpg",
    alt: "Volume contemporain d’une maison, bois, verre et métal — photographie d’illustration",
    width: 1800,
    height: 2700,
  },
  bureau: {
    src: "/vitrine/02-bureau.jpg",
    alt: "Professionnel analysant des plans et un planning dans un bureau d’études — illustration",
    width: 1600,
    height: 900,
  },
  visite: {
    src: "/vitrine/03-visite.jpg",
    alt: "Relevé et contrôle d’un ouvrage sur chantier — photographie d’illustration",
    width: 1600,
    height: 1067,
  },
  estimation: {
    src: "/vitrine/04-estimation.jpg",
    alt: "Analyse de documents et métrés pour estimer des travaux — illustration",
    width: 1600,
    height: 1068,
  },
  consultation: {
    src: "/vitrine/02-bureau.jpg",
    alt: "Lecture de plans avant consultation des entreprises — illustration",
    width: 1600,
    height: 900,
  },
  reunion: {
    src: "/vitrine/06-reunion.jpg",
    alt: "Échange technique autour d’un plan sur un chantier — photographie d’illustration",
    width: 1600,
    height: 1060,
  },
  suivi: {
    src: "/vitrine/07-suivi.jpg",
    alt: "Professionnel consultant un plan devant un bâtiment en construction — illustration",
    width: 1600,
    height: 1060,
  },
  finitions: {
    src: "/vitrine/08-finitions.jpg",
    alt: "Intérieur rénové lumineux, matériaux et finitions soignées — illustration",
    width: 1600,
    height: 1200,
  },
  renovationMaison: {
    src: "/vitrine/12-surelevation.jpg",
    alt: "Maison individuelle à étages — illustration d’un projet de rénovation",
    width: 1800,
    height: 1200,
  },
  appartement: {
    src: "/vitrine/10-appartement.jpg",
    alt: "Séjour d’appartement lumineux — illustration d’une rénovation intérieure",
    width: 1800,
    height: 1339,
  },
  extension: {
    src: "/vitrine/14-exterieur.jpg",
    alt: "Maison contemporaine avec volume ajouté et accès extérieur — illustration",
    width: 1800,
    height: 1200,
  },
  surelevation: {
    src: "/vitrine/09-renovation.jpg",
    alt: "Volume haut d’une maison contemporaine — illustration d’une surélévation",
    width: 1800,
    height: 2700,
  },
  energie: {
    src: "/vitrine/08-finitions.jpg",
    alt: "Intérieur rénové, support d’une réflexion sur le confort et l’enveloppe — illustration",
    width: 1600,
    height: 1200,
  },
  exterieur: {
    src: "/vitrine/14-exterieur.jpg",
    alt: "Accès, volumes et aménagements extérieurs d’une maison — illustration",
    width: 1800,
    height: 1200,
  },
  vrd: {
    src: "/vitrine/15-vrd.jpg",
    alt: "Chantier de dalle et réseaux en cours — illustration d’une mission VRD d’étude et de suivi",
    width: 1800,
    height: 1200,
  },
  copro: {
    src: "/vitrine/16-copro.jpg",
    alt: "Façade d’immeuble résidentiel avec balcons — illustration copropriété",
    width: 1800,
    height: 1200,
  },
  avantAchat: {
    src: "/vitrine/12-surelevation.jpg",
    alt: "Maison existante à étudier avant acquisition — photographie d’illustration",
    width: 1800,
    height: 1200,
  },
  reception: {
    src: "/vitrine/01b-architecture.jpg",
    alt: "Pièce de vie achevée, prête pour une visite de réception — illustration",
    width: 2000,
    height: 1360,
  },
  interieur: {
    src: "/vitrine/01b-architecture.jpg",
    alt: "Pièce de vie contemporaine ouverte sur l’extérieur — illustration",
    width: 2000,
    height: 1360,
  },
  detail: {
    src: "/vitrine/08-finitions.jpg",
    alt: "Détail de matériaux et de mobilier dans un intérieur rénové — illustration",
    width: 1600,
    height: 1200,
  },
  tech: {
    src: "/vitrine/02-bureau.jpg",
    alt: "Ordinateur utilisé pour le suivi d’un dossier de travaux — illustration",
    width: 1600,
    height: 900,
  },
} as const satisfies Record<string, VitrinePhoto>;
