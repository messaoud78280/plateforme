import { VITRINE_PHOTOS, type VitrinePhoto } from "@/lib/vitrine/photos";

export type ProjectCaseStudy = {
  id: string;
  title: string;
  label: string;
  photo: VitrinePhoto;
  context: string;
  need: string;
  constraints: string[];
  analysis: string;
  solutions: string[];
  services: string[];
  documents: string[];
  steps: string[];
  href: string;
  ctaNeed: string;
};

/** Études de cas pédagogiques — exemples illustratifs, pas des références clients. */
export const PROJECT_CASE_STUDIES: ProjectCaseStudy[] = [
  {
    id: "renovation-maison",
    title: "Rénovation complète d’une maison",
    label: "Exemple d’étude",
    photo: VITRINE_PHOTOS.renovationMaison,
    context:
      "Maison individuelle occupée ou à reprendre, avec second œuvre fatigué, réseaux à reprendre et besoin de prioriser.",
    need: "Savoir quels travaux engager, dans quel ordre, et avec quel budget d’orientation.",
    constraints: [
      "État apparent incomplet tant que certains ouvrages ne sont pas ouverts.",
      "Interfaces entre lots : structure, réseaux, isolation, finitions.",
      "Possibilité de phaser si le budget ou l’occupation l’imposent.",
    ],
    analysis:
      "La visite distingue l’entretien courant des reprises structurantes. Les métrés portent sur les ouvrages principaux. L’estimation est présentée par corps d’état, avec les hypothèses encore ouvertes.",
    solutions: [
      "Phaser les travaux selon l’urgence et les interfaces.",
      "Consulter sur un descriptif commun plutôt que sur des devis disparates.",
      "Prévoir une mission de suivi si plusieurs entreprises interviennent.",
    ],
    services: ["Visite et relevés", "Estimation par corps d’état", "Consultation", "Suivi selon contrat"],
    documents: ["Rapport de visite", "Estimation détaillée", "Dossier de consultation", "Planning prévisionnel"],
    steps: ["Échange", "Visite", "Estimation", "Consultation", "Suivi et réception"],
    href: "/renovation-maison",
    ctaNeed: "estimation_travaux",
  },
  {
    id: "extension",
    title: "Extension d’une maison individuelle",
    label: "Cas illustratif",
    photo: VITRINE_PHOTOS.extension,
    context:
      "Agrandissement d’une pièce de vie ou création d’un volume neuf, à relier à l’existant.",
    need: "Vérifier la faisabilité apparente, les travaux induits et le budget avant de consulter.",
    constraints: [
      "Jonction avec l’existant : structure, étanchéité, seuils, réseaux.",
      "Autorisations d’urbanisme et, selon les cas, intervention d’un architecte.",
      "Accès chantier, voisinage et maintien du logement pendant les travaux.",
    ],
    analysis:
      "L’étude identifie les points à confirmer avant engagement. L’extension n’est pas isolée : les reprises dans la maison existante sont intégrées au périmètre.",
    solutions: [
      "Traiter la faisabilité avant la consultation.",
      "Décrire les interfaces avec l’existant dans le descriptif.",
      "Budgéter les études complémentaires lorsqu’elles sont nécessaires.",
    ],
    services: ["Étude de faisabilité", "Estimation", "Consultation", "Suivi des raccords sensibles"],
    documents: ["Note de faisabilité", "Estimation", "Points de vigilance", "Planning prévisionnel"],
    steps: ["Cadrage", "Visite", "Faisabilité", "Estimation", "Consultation"],
    href: "/extension-maison",
    ctaNeed: "etude_faisabilite",
  },
  {
    id: "avant-achat",
    title: "Étude avant acquisition",
    label: "Exemple d’étude",
    photo: VITRINE_PHOTOS.avantAchat,
    context:
      "Bien à rénover visité avant offre ou avant décision définitive d’achat.",
    need: "Connaître les travaux prioritaires et le budget global acquisition + travaux.",
    constraints: [
      "Accès parfois partiel le jour de la visite.",
      "Parties non visibles à confirmer après acquisition.",
      "Délai de décision souvent court.",
    ],
    analysis:
      "La visite porte sur l’état apparent. Les travaux sont classés par priorité. L’estimation s’additionne au prix d’acquisition, aux frais et à une provision d’imprévus.",
    solutions: [
      "Produire un rapport d’aide à la décision avant engagement.",
      "Séparer les travaux indispensables des améliorations souhaitées.",
      "Identifier les études à lancer si la structure ou l’urbanisme doivent être confirmés.",
    ],
    services: ["Visite avant acquisition", "Estimation par lot", "Budget global", "Rapport d’aide à la décision"],
    documents: ["Rapport de visite", "Travaux prioritaires", "Estimation", "Points à vérifier"],
    steps: ["Accès", "Visite", "Estimation", "Synthèse", "Décision du client"],
    href: "/estimation-travaux-avant-achat",
    ctaNeed: "etude_avant_achat",
  },
  {
    id: "copropriete",
    title: "Préparation de travaux en copropriété",
    label: "Cas illustratif",
    photo: VITRINE_PHOTOS.copro,
    context:
      "Ravalement, toiture ou parties communes, avec décision collective et besoin de pièces lisibles.",
    need: "Présenter un périmètre, un budget et un calendrier compréhensibles avant consultation ou vote.",
    constraints: [
      "Décision collective et calendrier d’assemblée.",
      "Occupants, accès et phasage des parties communes.",
      "Offres à comparer sur le même descriptif.",
    ],
    analysis:
      "Le dossier distingue le besoin, les postes, les limites et les documents utiles au conseil syndical ou au syndic, selon le mandat.",
    solutions: [
      "Rédiger un descriptif avant de consulter.",
      "Comparer les offres sur le même périmètre.",
      "Suivre comptes rendus et réserves si la mission le prévoit.",
    ],
    services: ["Visite", "Estimation", "Consultation", "Suivi selon mission"],
    documents: ["Note de présentation", "Estimation", "Comparatif", "Comptes rendus"],
    steps: ["Mandat", "Visite", "Estimation", "Consultation", "Suivi"],
    href: "/coproprietes",
    ctaNeed: "consultation_entreprises",
  },
];
