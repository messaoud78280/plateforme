import { VITRINE_PHOTOS, type VitrinePhoto } from "@/lib/vitrine/photos";

export type OfferVariant = "mission" | "project" | "hub";

export type OfferPageContent = {
  slug: string;
  path: string;
  variant: OfferVariant;
  eyebrow: string;
  h1: string;
  title: string;
  description: string;
  intro: string;
  photo: VitrinePhoto;
  needs: string[];
  intervention: string[];
  deliverables: string[];
  limits: string[];
  benefits: string[];
  related: Array<{ href: string; label: string }>;
  faq: Array<{ q: string; a: string }>;
  ctaNeed: string;
  ctaLabel: string;
};

const sharedLimits = [
  "BeWork n’intervient pas comme cabinet d’architecture et ne revendique pas le titre d’architecte.",
  "Les études spécialisées de structure, thermiques, géotechniques ou réglementaires sont confiées, lorsque nécessaire, à des professionnels compétents.",
  "Aucun coût définitif n’est garanti avant contractualisation des entreprises et validation du maître d’ouvrage.",
];

export const VITRINE_OFFERS: Record<string, OfferPageContent> = {
  "maitrise-oeuvre": {
    slug: "maitrise-oeuvre",
    path: "/maitrise-oeuvre",
    variant: "hub",
    eyebrow: "Mission globale",
    h1: "Maîtrise d’œuvre pour préparer, organiser et suivre vos travaux.",
    title: "Maîtrise d’œuvre rénovation et extension",
    description:
      "BeWork assure la maîtrise d’œuvre de vos travaux dans les Yvelines : études, consultation, coordination, suivi et réception.",
    intro:
      "La maîtrise d’œuvre donne un interlocuteur technique unique pour clarifier le projet, consulter les entreprises, suivre le chantier et préparer la réception. Le périmètre est défini avant engagement.",
    photo: VITRINE_PHOTOS.hero,
    needs: [
      "Vous rénovez, agrandissez ou réorganisez un bien et vous voulez un cadre clair.",
      "Plusieurs entreprises doivent intervenir sans se renvoyer les interfaces.",
      "Vous avez besoin d’un suivi d’avancement, des dépenses et des réserves.",
    ],
    intervention: [
      "Cadrage du besoin, visite et lecture des pièces disponibles.",
      "Définition des prestations, consultation et analyse des offres.",
      "Organisation des interventions, réunions et comptes rendus.",
      "Suivi technique et financier selon le contrat de mission.",
      "Assistance à la réception et suivi des réserves.",
    ],
    deliverables: [
      "Note de cadrage et points de vigilance",
      "Estimation actualisée par corps d’état",
      "Dossier de consultation",
      "Tableau comparatif des offres",
      "Planning prévisionnel",
      "Comptes rendus et liste de réserves",
    ],
    limits: sharedLimits,
    benefits: [
      "Un projet lisible avant de signer les devis.",
      "Des entreprises consultées sur une base comparable.",
      "Un suivi documenté jusqu’à la réception.",
    ],
    related: [
      { href: "/estimation-travaux", label: "Estimation des travaux" },
      { href: "/consultation-entreprises", label: "Consultation des entreprises" },
      { href: "/pilotage-chantier", label: "Pilotage de chantier" },
      { href: "/notre-methode", label: "Notre méthode" },
    ],
    faq: [
      {
        q: "La maîtrise d’œuvre remplace-t-elle l’architecte ?",
        a: "Non. Lorsque le projet exige un architecte, notamment pour certaines autorisations, cette mission reste distincte. BeWork intervient sur l’étude, la préparation, l’organisation et le suivi des travaux selon le contrat.",
      },
      {
        q: "Puis-je confier seulement une partie de la mission ?",
        a: "Oui. Une estimation, une consultation ou un suivi peuvent être commandés séparément, selon le besoin réel.",
      },
    ],
    ctaNeed: "maitrise_oeuvre",
    ctaLabel: "Demander une proposition",
  },
  "bureau-etudes-batiment": {
    slug: "bureau-etudes-batiment",
    path: "/bureau-etudes-batiment",
    variant: "hub",
    eyebrow: "Bureau d’études",
    h1: "Un bureau d’études pour comprendre le bâtiment avant de décider.",
    title: "Bureau d’études bâtiment Yvelines",
    description:
      "BeWork étudie vos projets de travaux : visite, relevés, métrés, faisabilité et estimation dans les Yvelines et en Île-de-France.",
    intro:
      "Avant de consulter des entreprises, il faut savoir ce qui existe, ce qui est possible et ce que cela implique. Le bureau d’études BeWork structure cette lecture technique.",
    photo: VITRINE_PHOTOS.bureau,
    needs: [
      "Vous voulez vérifier si le projet est réalisable.",
      "Les plans ou diagnostics disponibles sont incomplets.",
      "Vous devez chiffrer avant un achat, un arbitrage ou une consultation.",
    ],
    intervention: [
      "Visite technique et relevés utiles à l’étude.",
      "Analyse de l’état apparent et des contraintes visibles.",
      "Métrés et quantitatifs pour les postes identifiés.",
      "Estimation et identification des études complémentaires à faire réaliser.",
    ],
    deliverables: [
      "Rapport de visite",
      "Relevés et métrés",
      "Estimation par poste",
      "Liste des points à confirmer",
    ],
    limits: sharedLimits,
    benefits: [
      "Une base factuelle pour décider.",
      "Moins d’oublis avant consultation.",
      "Des questions techniques posées au bon moment.",
    ],
    related: [
      { href: "/etude-faisabilite", label: "Étude de faisabilité" },
      { href: "/estimation-travaux", label: "Estimation des travaux" },
      { href: "/estimation-travaux-avant-achat", label: "Avant d’acheter" },
    ],
    faq: [
      {
        q: "Le bureau d’études produit-il des plans d’exécution ?",
        a: "Les documents remis servent à comprendre, estimer et consulter. Ils ne se substituent pas à des plans d’exécution d’entreprise ni à une mission d’architecte.",
      },
    ],
    ctaNeed: "etude_faisabilite",
    ctaLabel: "Faire étudier mon projet",
  },
  "etude-faisabilite": {
    slug: "etude-faisabilite",
    path: "/etude-faisabilite",
    variant: "mission",
    eyebrow: "Mission d’étude",
    h1: "Votre projet est-il réalisable, et à quelles conditions ?",
    title: "Étude de faisabilité travaux",
    description:
      "Étude de faisabilité BeWork : contraintes apparentes, potentiel d’aménagement, points bloquants et budget d’ordre de grandeur.",
    intro:
      "Une étude de faisabilité évite d’engager une consultation sur un projet encore flou. Elle distingue ce qui est établi, ce qui reste à vérifier et ce qui peut bloquer le calendrier.",
    photo: VITRINE_PHOTOS.visite,
    needs: [
      "Extension, surélévation ou réorganisation encore au stade d’intention.",
      "Doutes sur la structure, les accès, les réseaux ou le voisinage.",
      "Besoin d’un avis technique avant d’acheter ou de lancer les études.",
    ],
    intervention: [
      "Entretien sur l’objectif et les contraintes d’usage.",
      "Visite et lecture de l’existant.",
      "Identification des autorisations et études à confirmer.",
      "Première estimation des postes structurants.",
    ],
    deliverables: ["Compte rendu de faisabilité", "Points bloquants", "Ordre de grandeur budgétaire", "Prochaines décisions"],
    limits: [
      ...sharedLimits,
      "La faisabilité réglementaire définitive dépend des règles d’urbanisme et des avis compétents.",
    ],
    benefits: ["Décider de poursuivre ou d’ajuster le projet.", "Anticiper les études manquantes.", "Éviter une consultation prématurée."],
    related: [
      { href: "/bureau-etudes-batiment", label: "Bureau d’études" },
      { href: "/extension-maison", label: "Extension de maison" },
      { href: "/surelevation-maison", label: "Surélévation" },
    ],
    faq: [
      {
        q: "L’étude de faisabilité garantit-elle l’obtention d’un permis ?",
        a: "Non. Elle identifie les points à vérifier. L’autorisation dépend de l’instruction par l’autorité compétente.",
      },
    ],
    ctaNeed: "etude_faisabilite",
    ctaLabel: "Demander une étude de faisabilité",
  },
  "estimation-travaux": {
    slug: "estimation-travaux",
    path: "/estimation-travaux",
    variant: "mission",
    eyebrow: "Mission d’estimation",
    h1: "Combien prévoir pour vos travaux, poste par poste ?",
    title: "Estimation travaux rénovation",
    description:
      "Estimation des travaux de rénovation et d’extension : métrés, postes, points de vigilance et budget à prévoir, selon le périmètre visité.",
    intro:
      "Une estimation utile ne se résume pas à un prix au mètre carré. Elle décrit les ouvrages, les quantités, les limites et les incertitudes encore ouvertes.",
    photo: VITRINE_PHOTOS.estimation,
    needs: [
      "Vous voulez connaître un budget avant de consulter.",
      "Vous comparez un achat, une rénovation ou une extension.",
      "Vous devez anticiper les dépenses annexes et les imprévus.",
    ],
    intervention: [
      "Visite et relevés.",
      "Décomposition par corps d’état.",
      "Métrés des ouvrages principaux.",
      "Estimation et liste des hypothèses.",
    ],
    deliverables: ["Métré quantitatif", "Estimation détaillée", "Hypothèses et exclusions", "Points à vérifier"],
    limits: [
      ...sharedLimits,
      "L’estimation n’est pas un devis d’entreprise. Les prix définitifs résultent des offres retenues.",
    ],
    benefits: ["Un budget argumenté.", "Des postes oubliés rendus visibles.", "Une base pour comparer plus tard les devis."],
    related: [
      { href: "/estimation-travaux-avant-achat", label: "Estimation avant achat" },
      { href: "/analyse-devis-travaux", label: "Analyse des devis" },
      { href: "/renovation-maison", label: "Rénovation de maison" },
    ],
    faq: [
      {
        q: "Peut-on commander uniquement une estimation ?",
        a: "Oui. L’estimation peut constituer une mission autonome, sans obligation de poursuivre en maîtrise d’œuvre.",
      },
    ],
    ctaNeed: "estimation_travaux",
    ctaLabel: "Demander une estimation",
  },
  "estimation-travaux-avant-achat": {
    slug: "estimation-travaux-avant-achat",
    path: "/estimation-travaux-avant-achat",
    variant: "mission",
    eyebrow: "Avant acquisition",
    h1: "Avant d’acheter, estimez les travaux à prévoir.",
    title: "Estimation travaux avant achat immobilier",
    description:
      "Visite et estimation des travaux avant achat dans les Yvelines : état apparent, priorités, budget travaux et points de vigilance.",
    intro:
      "Un bien à rénover peut être une opportunité. Encore faut-il connaître les travaux nécessaires, les contraintes visibles et le budget à additionner au prix d’acquisition.",
    photo: VITRINE_PHOTOS.avantAchat,
    needs: [
      "Vous visitez une maison ou un appartement à rénover.",
      "Vous voulez distinguer l’entretien courant des travaux structurants.",
      "Vous devez arbitrer une offre d’achat avec un budget global.",
    ],
    intervention: [
      "Visite avant acquisition, selon accès autorisé.",
      "Lecture de l’état apparent.",
      "Travaux prioritaires et potentiel d’aménagement.",
      "Estimation par poste et coût global indicatif acquisition + travaux.",
    ],
    deliverables: ["Rapport de visite", "Travaux prioritaires", "Estimation", "Points de vigilance avant offre"],
    limits: [
      ...sharedLimits,
      "La visite ne remplace pas un diagnostic réglementaire ni une étude structurelle.",
      "Les parties non accessibles le jour de la visite restent à vérifier.",
    ],
    benefits: ["Négocier ou renoncer en connaissance de cause.", "Prévoir la trésorerie après l’achat.", "Éviter de découvrir le chantier trop tard."],
    related: [
      { href: "/estimation-travaux", label: "Estimation des travaux" },
      { href: "/renovation-maison", label: "Rénovation de maison" },
      { href: "/investisseurs-immobiliers", label: "Investisseurs" },
    ],
    faq: [
      {
        q: "Intervenez-vous avant la signature du compromis ?",
        a: "Oui, lorsque l’accès au bien est possible. Plus la visite est tôt, plus elle peut éclairer la décision d’achat.",
      },
    ],
    ctaNeed: "etude_avant_achat",
    ctaLabel: "Faire étudier un bien avant achat",
  },
  "consultation-entreprises": {
    slug: "consultation-entreprises",
    path: "/consultation-entreprises",
    variant: "mission",
    eyebrow: "Préparation",
    h1: "Consulter les entreprises sur une base comparable.",
    title: "Consultation des entreprises travaux",
    description:
      "BeWork prépare la consultation des entreprises : définition des prestations, dossier, analyse des offres et aide au choix.",
    intro:
      "Des devis ne se comparent que s’ils portent sur les mêmes prestations. La consultation commence donc par un descriptif clair, pas par une demande de prix trop vague.",
    photo: VITRINE_PHOTOS.consultation,
    needs: [
      "Vous allez solliciter plusieurs entreprises.",
      "Les premiers devis reçus ne se recoupent pas.",
      "Vous voulez garder vos artisans tout en clarifiant le périmètre.",
    ],
    intervention: [
      "Définition des prestations comprises et non comprises.",
      "Constitution du dossier de consultation.",
      "Consultation des entreprises proposées ou retenues avec vous.",
      "Lecture des offres et questions de clarification.",
    ],
    deliverables: ["Descriptif des prestations", "Dossier de consultation", "Questions aux entreprises", "Synthèse des retours"],
    limits: [
      ...sharedLimits,
      "Le maître d’ouvrage reste signataire des devis. BeWork n’impose pas une entreprise.",
    ],
    benefits: ["Des offres plus lisibles.", "Moins d’écarts découverts après signature.", "Un choix argumenté."],
    related: [
      { href: "/analyse-devis-travaux", label: "Analyse des devis" },
      { href: "/estimation-travaux", label: "Estimation" },
      { href: "/maitrise-oeuvre", label: "Maîtrise d’œuvre" },
    ],
    faq: [
      {
        q: "Puis-je conserver mes propres artisans ?",
        a: "Oui. Ils peuvent être consultés comme les autres entreprises, sur le même descriptif.",
      },
    ],
    ctaNeed: "consultation_entreprises",
    ctaLabel: "Préparer une consultation",
  },
  "analyse-devis-travaux": {
    slug: "analyse-devis-travaux",
    path: "/analyse-devis-travaux",
    variant: "mission",
    eyebrow: "Aide à la décision",
    h1: "Comparer des devis de travaux sans se fier au seul total.",
    title: "Analyse devis travaux",
    description:
      "Analyse comparative de devis de travaux : périmètre, quantités, exclusions, options et points à clarifier avant signature.",
    intro:
      "Un devis moins cher peut être incomplet. L’analyse replace chaque offre dans le même cadre : ouvrages, quantités, fournitures, délais et limites.",
    photo: VITRINE_PHOTOS.estimation,
    needs: [
      "Vous avez reçu plusieurs devis difficiles à rapprocher.",
      "Certaines lignes sont trop vagues pour être exécutées.",
      "Vous voulez savoir ce qui manque avant de signer.",
    ],
    intervention: [
      "Lecture ligne à ligne.",
      "Rapprochement des prestations communes.",
      "Repérage des exclusions et options.",
      "Questions à poser aux entreprises.",
    ],
    deliverables: ["Tableau comparatif", "Écarts de périmètre", "Points à faire préciser", "Synthèse d’aide à la décision"],
    limits: [
      ...sharedLimits,
      "L’analyse n’est pas une validation juridique des contrats d’entreprise.",
    ],
    benefits: ["Voir ce qui est vraiment comparable.", "Réduire le risque de plus-value évitable.", "Signer avec moins d’angles morts."],
    related: [
      { href: "/consultation-entreprises", label: "Consultation" },
      { href: "/estimation-travaux", label: "Estimation" },
    ],
    faq: [
      {
        q: "Qui signe les devis ?",
        a: "Le maître d’ouvrage, en principe le client. BeWork aide à lire et comparer ; la décision et la signature restent les vôtres.",
      },
    ],
    ctaNeed: "analyse_devis",
    ctaLabel: "Faire analyser mes devis",
  },
  "pilotage-chantier": {
    slug: "pilotage-chantier",
    path: "/pilotage-chantier",
    variant: "mission",
    eyebrow: "Exécution",
    h1: "Piloter le chantier pour garder le projet lisible.",
    title: "Pilotage de travaux Yvelines",
    description:
      "Pilotage de chantier pour particuliers et professionnels : organisation, réunions, comptes rendus, suivi technique et financier.",
    intro:
      "Une fois les entreprises retenues, le risque se déplace vers les interfaces, les délais et les décisions non tracées. Le pilotage sert à tenir ce fil.",
    photo: VITRINE_PHOTOS.suivi,
    needs: [
      "Plusieurs corps d’état interviennent.",
      "Vous ne pouvez pas être présent à chaque étape.",
      "Vous voulez un compte rendu clair après chaque réunion utile.",
    ],
    intervention: [
      "Préparation du démarrage.",
      "Organisation des interventions selon le planning convenu.",
      "Réunions de chantier et comptes rendus.",
      "Suivi des points ouverts, des dépenses et des écarts.",
    ],
    deliverables: ["Planning de suivi", "Comptes rendus", "Points bloquants", "Tableau de suivi financier"],
    limits: [
      ...sharedLimits,
      "Le pilotage ne transfère pas à BeWork la responsabilité d’exécution des entreprises.",
    ],
    benefits: ["Savoir qui fait quoi, et quand.", "Décider sur des faits datés.", "Limiter les oublis entre lots."],
    related: [
      { href: "/suivi-chantier", label: "Suivi de chantier" },
      { href: "/coordination-travaux-opc", label: "OPC" },
      { href: "/reception-travaux", label: "Réception" },
    ],
    faq: [
      {
        q: "Comment sont organisées les réunions de chantier ?",
        a: "Selon le rythme convenu au contrat. Chaque réunion utile donne lieu à un compte rendu : constat, décision, responsable, échéance.",
      },
    ],
    ctaNeed: "suivi_chantier",
    ctaLabel: "Parler du suivi de mon chantier",
  },
  "suivi-chantier": {
    slug: "suivi-chantier",
    path: "/suivi-chantier",
    variant: "mission",
    eyebrow: "Suivi",
    h1: "Suivre l’avancement réel, pas seulement le planning prévu.",
    title: "Suivi de chantier particulier",
    description:
      "Suivi de chantier : visites, contrôles d’avancement, points techniques et documents utiles au maître d’ouvrage.",
    intro:
      "Le suivi consiste à constater l’avancement, relever les écarts et préparer les décisions. Il complète le pilotage lorsque la mission le prévoit.",
    photo: VITRINE_PHOTOS.reunion,
    needs: [
      "Vous voulez un regard technique régulier.",
      "Des finitions ou des interfaces doivent être vérifiées.",
      "Vous avez besoin de traces pour le paiement ou la réception.",
    ],
    intervention: [
      "Visites de suivi.",
      "Contrôle des prestations visibles.",
      "Signalement des écarts et réserves en cours.",
      "Mise à jour des documents de suivi.",
    ],
    deliverables: ["Fiches ou comptes rendus de visite", "Photos datées si la mission le prévoit", "Liste des points ouverts"],
    limits: sharedLimits,
    benefits: ["Voir l’état réel du chantier.", "Traiter les écarts avant qu’ils ne s’accumulent.", "Préparer la réception."],
    related: [
      { href: "/pilotage-chantier", label: "Pilotage" },
      { href: "/reception-travaux", label: "Réception" },
    ],
    faq: [
      {
        q: "Le suivi empêche-t-il toute malfaçon ?",
        a: "Non. Il permet de repérer des écarts visibles et de les faire traiter. Il ne constitue pas une garantie d’absence de désordre.",
      },
    ],
    ctaNeed: "suivi_chantier",
    ctaLabel: "Demander un suivi de chantier",
  },
  "coordination-travaux-opc": {
    slug: "coordination-travaux-opc",
    path: "/coordination-travaux-opc",
    variant: "mission",
    eyebrow: "OPC",
    h1: "Ordonnancer les interventions pour que les lots s’enchaînent.",
    title: "Coordination de travaux OPC",
    description:
      "Ordonnancement, pilotage et coordination des travaux : enchaînement des lots, interfaces et planning d’intervention.",
    intro:
      "L’OPC organise l’ordre des interventions. Il ne remplace ni la direction technique de chaque entreprise, ni une mission de coordination SPS lorsqu’elle est obligatoire.",
    photo: VITRINE_PHOTOS.suivi,
    needs: [
      "Les lots dépendent les uns des autres.",
      "Un retard sur un poste bloque la suite.",
      "Les accès, livraisons ou coactivités doivent être anticipés.",
    ],
    intervention: [
      "Lecture des dépendances entre lots.",
      "Planning d’intervention.",
      "Points de coordination.",
      "Ajustements lorsque le chantier dérive.",
    ],
    deliverables: ["Planning d’ordonnancement", "Points d’interface", "Alertes de glissement"],
    limits: [
      ...sharedLimits,
      "La mission OPC est distincte de la coordination SPS réglementaire, qui relève d’un coordonnateur désigné lorsque le chantier l’exige.",
    ],
    benefits: ["Moins d’attente entre entreprises.", "Des interfaces nommées.", "Un planning utilisable en réunion."],
    related: [
      { href: "/pilotage-chantier", label: "Pilotage" },
      { href: "/notre-methode", label: "Méthode" },
    ],
    faq: [
      {
        q: "L’OPC inclut-il la coordination sécurité SPS ?",
        a: "Non, sauf mission spécifique confiée à un coordonnateur habilité. BeWork peut identifier le besoin et vous orienter.",
      },
    ],
    ctaNeed: "maitrise_oeuvre",
    ctaLabel: "Étudier la coordination de mon chantier",
  },
  "reception-travaux": {
    slug: "reception-travaux",
    path: "/reception-travaux",
    variant: "mission",
    eyebrow: "Réception",
    h1: "Préparer la réception et suivre les réserves jusqu’au bout.",
    title: "Assistance réception des travaux",
    description:
      "Assistance à la réception des travaux : visite, liste de réserves, suivi des levées et documents utiles à la clôture.",
    intro:
      "La réception est un acte du maître d’ouvrage. L’assistance sert à voir l’ouvrage, formuler les réserves et suivre leur levée, sans se substituer à votre décision.",
    photo: VITRINE_PHOTOS.reception,
    needs: [
      "Le chantier arrive à son terme.",
      "Des finitions ou essais doivent être vérifiés.",
      "Des réserves doivent être numérotées et suivies.",
    ],
    intervention: [
      "Visite de pré-réception si prévue.",
      "Assistance lors de la réception.",
      "Liste de réserves.",
      "Suivi des levées et recontrôles.",
    ],
    deliverables: ["Liste de réserves", "Suivi des levées", "Points restant ouverts"],
    limits: [
      ...sharedLimits,
      "La réception et la levée des réserves restent des décisions du maître d’ouvrage, dans le cadre des marchés signés.",
    ],
    benefits: ["Une réception préparée.", "Des réserves écrites.", "Un suivi jusqu’au recontrôle."],
    related: [
      { href: "/suivi-chantier", label: "Suivi de chantier" },
      { href: "/maitrise-oeuvre", label: "Maîtrise d’œuvre" },
    ],
    faq: [
      {
        q: "Que se passe-t-il si une réserve n’est pas levée ?",
        a: "Elle reste ouverte, datée et rattachée à l’entreprise concernée. La suite dépend du marché et des décisions du maître d’ouvrage.",
      },
    ],
    ctaNeed: "maitrise_oeuvre",
    ctaLabel: "Préparer la réception de mes travaux",
  },
};

const projectPages: Array<Omit<OfferPageContent, "variant" | "limits" | "ctaNeed"> & { ctaNeed?: string }> = [
  {
    slug: "renovation-maison",
    path: "/renovation-maison",
    eyebrow: "Maison",
    h1: "Rénover une maison en connaissant le coût, l’ordre des travaux et les points sensibles.",
    title: "Maître d’œuvre rénovation maison Yvelines",
    description:
      "Accompagnement pour rénover une maison dans les Yvelines : étude, estimation, consultation des entreprises et suivi de chantier.",
    intro:
      "Une rénovation de maison mêle souvent structure, réseaux, second œuvre et extérieur. Le projet tient s’il est décomposé avant de consulter.",
    photo: VITRINE_PHOTOS.renovationMaison,
    needs: ["Maison à rafraîchir ou à reprendre plus lourdement.", "Besoin de prioriser les travaux.", "Souhait d’un interlocuteur jusqu’à la réception."],
    intervention: ["Visite et état apparent.", "Estimation par corps d’état.", "Consultation puis suivi selon la formule retenue."],
    deliverables: ["Rapport de visite", "Estimation", "Dossier de consultation", "Suivi si mission de maîtrise d’œuvre"],
    benefits: ["Un budget par poste.", "Des priorités claires.", "Un chantier organisé."],
    related: [
      { href: "/estimation-travaux", label: "Estimation" },
      { href: "/renovation-energetique", label: "Rénovation énergétique" },
      { href: "/extension-maison", label: "Extension" },
    ],
    faq: [{ q: "Faut-il tout rénover d’un coup ?", a: "Pas nécessairement. L’étude sert aussi à phaser les travaux selon l’urgence, le budget et les interfaces." }],
    ctaLabel: "Faire étudier ma rénovation",
  },
  {
    slug: "renovation-appartement",
    path: "/renovation-appartement",
    eyebrow: "Appartement",
    h1: "Rénover un appartement en tenant compte de la copropriété et des réseaux existants.",
    title: "Rénovation appartement maîtrise d’œuvre",
    description:
      "Étude et suivi de rénovation d’appartement : contraintes de copropriété, estimation, consultation et coordination des entreprises.",
    intro:
      "En appartement, les horaires, les colonnes, les parties communes et le règlement de copropriété pèsent autant que les finitions.",
    photo: VITRINE_PHOTOS.appartement,
    needs: ["Réorganisation intérieure.", "Mise à niveau des réseaux.", "Travaux en site occupé ou avant emménagement."],
    intervention: ["Visite et contraintes d’immeuble.", "Estimation.", "Consultation et suivi des interfaces."],
    deliverables: ["Points copropriété à vérifier", "Estimation", "Planning d’intervention"],
    benefits: ["Anticiper les autorisations d’immeuble.", "Limiter les reprises.", "Coordonner des entreprises en espace contraint."],
    related: [
      { href: "/coproprietes", label: "Copropriétés" },
      { href: "/estimation-travaux", label: "Estimation" },
    ],
    faq: [{ q: "Faut-il l’accord du syndic ?", a: "Certains travaux touchant les parties communes, la structure ou l’aspect extérieur nécessitent une autorisation. Ce point est vérifié dès l’étude." }],
    ctaLabel: "Faire étudier mon appartement",
  },
  {
    slug: "extension-maison",
    path: "/extension-maison",
    eyebrow: "Extension",
    h1: "Préparer une extension en reliant l’existant, le budget et les entreprises.",
    title: "Maître d’œuvre extension maison",
    description:
      "Accompagnement pour une extension de maison : faisabilité, estimation, consultation et suivi des travaux dans les Yvelines.",
    intro:
      "Une extension se joue à la jonction avec l’existant : structure, étanchéité, réseaux, seuils et finitions. Ces interfaces doivent être décrites avant les devis.",
    photo: VITRINE_PHOTOS.extension,
    needs: ["Agrandir une pièce de vie.", "Créer une chambre ou un bureau.", "Relier un volume neuf à une maison existante."],
    intervention: ["Faisabilité.", "Estimation des postes structurants.", "Consultation et suivi des interfaces."],
    deliverables: ["Points de vigilance", "Estimation", "Planning prévisionnel"],
    benefits: ["Voir les travaux induits sur l’existant.", "Consulter sur un périmètre complet.", "Suivre les raccords sensibles."],
    related: [
      { href: "/etude-faisabilite", label: "Faisabilité" },
      { href: "/surelevation-maison", label: "Surélévation" },
    ],
    faq: [{ q: "L’extension nécessite-t-elle un architecte ?", a: "Selon la surface et les règles locales, un architecte peut être obligatoire. Ce point est vérifié ; BeWork ne se substitue pas à cette mission lorsqu’elle s’impose." }],
    ctaLabel: "Faire étudier mon extension",
  },
  {
    slug: "surelevation-maison",
    path: "/surelevation-maison",
    eyebrow: "Surélévation",
    h1: "Étudier une surélévation avant d’engager la structure et le budget.",
    title: "Surélévation maison étude et suivi",
    description:
      "Étude et accompagnement d’une surélévation : faisabilité apparente, points structurels à faire vérifier, estimation et suivi.",
    intro:
      "Une surélévation dépend de la capacité de l’existant, des règles d’urbanisme et des accès de chantier. Ces sujets se traitent avant la consultation.",
    photo: VITRINE_PHOTOS.surelevation,
    needs: ["Créer un niveau.", "Vérifier si la maison peut le recevoir.", "Estimer un projet encore incertain."],
    intervention: ["Visite et lecture de l’existant.", "Identification des études structurelles à faire réaliser.", "Estimation et phasage."],
    deliverables: ["Note de faisabilité", "Liste des études à commander", "Estimation d’ordre de grandeur"],
    benefits: ["Ne pas consulter trop tôt.", "Budgéter les études préalables.", "Voir l’impact sur le logement existant."],
    related: [
      { href: "/etude-faisabilite", label: "Faisabilité" },
      { href: "/extension-maison", label: "Extension" },
    ],
    faq: [{ q: "BeWork réalise-t-il l’étude de structure ?", a: "Non. Lorsque la structure doit être vérifiée, l’étude est confiée à un bureau compétent. BeWork peut intégrer ce besoin au calendrier et au budget." }],
    ctaLabel: "Faire étudier une surélévation",
  },
  {
    slug: "renovation-energetique",
    path: "/renovation-energetique",
    eyebrow: "Énergie",
    h1: "Préparer une rénovation énergétique à partir de l’enveloppe et des usages.",
    title: "Accompagnement rénovation énergétique",
    description:
      "Préparation d’une rénovation énergétique : lecture du projet, estimation des postes d’enveloppe et coordination des entreprises.",
    intro:
      "Isoler, changer des menuiseries ou revoir le chauffage n’a de sens que si l’ordre des travaux et les interfaces sont clairs. Aucun gain énergétique n’est promis sans étude dédiée.",
    photo: VITRINE_PHOTOS.energie,
    needs: ["Améliorer le confort.", "Préparer des travaux d’enveloppe.", "Coordonner isolation, menuiseries et chauffage."],
    intervention: ["Visite et lecture des postes concernés.", "Estimation.", "Consultation et suivi des interfaces."],
    deliverables: ["Postes prioritaires", "Estimation", "Points à confirmer par une étude thermique si nécessaire"],
    benefits: ["Éviter des travaux isolés incohérents.", "Budgéter l’enveloppe.", "Coordonner les entreprises."],
    related: [
      { href: "/renovation-maison", label: "Rénovation de maison" },
      { href: "/estimation-travaux", label: "Estimation" },
    ],
    faq: [{ q: "BeWork garantit-il des aides ou un niveau de performance ?", a: "Non. Les aides et les performances dépendent des dispositifs en vigueur et d’études spécifiques. Ces points sont signalés, jamais garantis." }],
    ctaLabel: "Faire étudier ma rénovation énergétique",
  },
  {
    slug: "amenagement-exterieur",
    path: "/amenagement-exterieur",
    eyebrow: "Extérieurs",
    h1: "Organiser terrasse, accès et abords avec les mêmes exigences que le bâti.",
    title: "Aménagement extérieur étude et suivi",
    description:
      "Étude et suivi d’aménagements extérieurs : terrasse, accès, niveaux, eaux pluviales et interfaces avec la maison.",
    intro:
      "Les extérieurs concentrent souvent niveaux, évacuation des eaux et limites de propriété. Un oubli à ce stade devient une reprise coûteuse.",
    photo: VITRINE_PHOTOS.exterieur,
    needs: ["Créer une terrasse ou des allées.", "Reprendre des accès.", "Coordonner paysage, VRD et seuils de la maison."],
    intervention: ["Relevé des niveaux utiles.", "Estimation.", "Consultation et suivi."],
    deliverables: ["Points de niveaux et d’eaux", "Estimation", "Planning"],
    benefits: ["Voir les ouvrages cachés.", "Clarifier les limites de prestation.", "Coordonner avec le gros œuvre."],
    related: [
      { href: "/terrassement-vrd", label: "Terrassement et VRD" },
      { href: "/extension-maison", label: "Extension" },
    ],
    faq: [{ q: "Les plantations sont-elles incluses ?", a: "Uniquement si le périmètre de mission le prévoit. Chaque consultation précise ce qui est compris." }],
    ctaLabel: "Faire étudier mes extérieurs",
  },
  {
    slug: "terrassement-vrd",
    path: "/terrassement-vrd",
    eyebrow: "VRD",
    h1: "Étudier, préparer et suivre les travaux de terrassement et de réseaux.",
    title: "Terrassement VRD étude et pilotage",
    description:
      "Mission d’étude, de préparation et de suivi pour terrassement, voirie et réseaux divers, avec consultation et suivi des entreprises.",
    intro:
      "Les VRD conditionnent souvent le démarrage du reste du chantier : accès, réseaux, assainissement, niveaux. BeWork intervient pour les étudier, les faire consulter et en suivre l’exécution.",
    photo: VITRINE_PHOTOS.vrd,
    needs: ["Viabiliser un terrain.", "Reprendre des réseaux.", "Coordonner VRD et construction."],
    intervention: ["Lecture des contraintes visibles et des pièces disponibles.", "Estimation et consultation.", "Suivi des interfaces et des réceptions partielles."],
    deliverables: ["Points réseaux à confirmer", "Estimation", "Suivi de chantier VRD"],
    benefits: ["Anticiper les réseaux avant les autres lots.", "Consulter sur un descriptif clair.", "Suivre un poste souvent critique pour le délai."],
    related: [
      { href: "/amenagement-exterieur", label: "Aménagement extérieur" },
      { href: "/pilotage-chantier", label: "Pilotage" },
    ],
    faq: [{ q: "BeWork fournit-il une équipe VRD ?", a: "Non. L’offre publique porte sur l’étude, la préparation, la consultation et le suivi. Les travaux sont réalisés par les entreprises retenues." }],
    ctaLabel: "Faire étudier mes travaux VRD",
  },
  {
    slug: "coproprietes",
    path: "/coproprietes",
    eyebrow: "Copropriété",
    h1: "Préparer et suivre des travaux de copropriété avec un dossier lisible.",
    title: "Maîtrise d’œuvre copropriété",
    description:
      "Accompagnement des syndics et conseils syndicaux : étude, estimation, consultation et suivi de travaux en copropriété.",
    intro:
      "En copropriété, la décision est collective. Les documents doivent permettre de comprendre le périmètre, le budget et le calendrier avant le vote puis pendant le chantier.",
    photo: VITRINE_PHOTOS.copro,
    needs: ["Ravalement, toiture, parties communes.", "Besoin d’un chiffrage avant assemblée.", "Suivi d’un chantier voté."],
    intervention: ["Visite et lecture des pièces.", "Estimation et consultation.", "Suivi, comptes rendus et réception selon mission."],
    deliverables: ["Note de présentation", "Estimation", "Comparatif", "Comptes rendus"],
    benefits: ["Un dossier compréhensible pour le conseil syndical.", "Des offres comparables.", "Un suivi documenté."],
    related: [
      { href: "/consultation-entreprises", label: "Consultation" },
      { href: "/reception-travaux", label: "Réception" },
    ],
    faq: [{ q: "Intervenez-vous pour le syndic ou pour le conseil syndical ?", a: "Selon le mandat. Le donneur d’ordre et le périmètre sont précisés avant toute mission." }],
    ctaLabel: "Présenter un projet de copropriété",
  },
  {
    slug: "investisseurs-immobiliers",
    path: "/investisseurs-immobiliers",
    eyebrow: "Investisseurs",
    h1: "Estimer et organiser des travaux avant d’immobiliser un budget d’investissement.",
    title: "Accompagnement travaux investisseurs immobiliers",
    description:
      "Étude, estimation et suivi de travaux pour investisseurs, marchands de biens et propriétaires bailleurs dans les Yvelines.",
    intro:
      "Pour un investissement, le coût des travaux, le délai et les aléas pèsent sur l’opération. L’étude doit rester factuelle, sans rendement promis.",
    photo: VITRINE_PHOTOS.avantAchat,
    needs: ["Avant achat.", "Remise en état locative.", "Rénovation plus lourde avant revente ou exploitation."],
    intervention: ["Visite et estimation.", "Phasage.", "Consultation et suivi selon le calendrier de l’opération."],
    deliverables: ["Budget travaux", "Points de vigilance", "Planning prévisionnel"],
    benefits: ["Intégrer les travaux au coût global.", "Éviter un chantier sous-estimé.", "Suivre l’exécution si la mission le prévoit."],
    related: [
      { href: "/estimation-travaux-avant-achat", label: "Avant achat" },
      { href: "/estimation-travaux", label: "Estimation" },
    ],
    faq: [{ q: "BeWork intervient-il comme marchand de biens ?", a: "Non. BeWork n’achète pas le bien et ne finance pas les travaux. La mission porte sur l’étude, l’estimation et, si elle est confiée, le suivi." }],
    ctaLabel: "Faire étudier un projet d’investissement",
  },
];

for (const page of projectPages) {
  VITRINE_OFFERS[page.slug] = {
    ...page,
    variant: "project",
    limits: sharedLimits,
    ctaNeed: page.ctaNeed ?? "etude_faisabilite",
  };
}

export function getOfferBySlug(slug: string): OfferPageContent | null {
  return VITRINE_OFFERS[slug] ?? null;
}

export const VITRINE_OFFER_SLUGS = Object.keys(VITRINE_OFFERS);
