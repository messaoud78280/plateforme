/**
 * Helpers metadata marketing + registry legacy (anciennes URLs formation IA).
 * Les pages /formation, /tarifs, /pour-qui, etc. sont redirigées vers le site BTP.
 * Ce registry ne doit plus exposer le positionnement « créer avec l’IA ».
 */

import type { Metadata } from "next";
import {
  BEWORK_BRAND_SIGNATURE,
  SEO_PUBLIC_ROBOTS,
  clampMetaDescription,
  hreflangFrancophonieLanguages,
} from "@/lib/seo";
import { absoluteUrl, SITE_URL } from "@/lib/site";
import { TRAINING_OFFERS } from "@/lib/bework-formation";

const OG_IMAGE = absoluteUrl("/opengraph-image");

export type MarketingSeoInput = {
  path: string;
  /** Title segment (sans « | BeWork » si template layout). Pour absolute, passer absoluteTitle. */
  title: string;
  description: string;
  /** Remplace le template layout. */
  absoluteTitle?: string;
  ogTitle?: string;
  ogDescription?: string;
  noIndex?: boolean;
};

/** Construit metadata Next cohérentes (canonical, hreflang, OG, Twitter, robots). */
export function buildMarketingPageMetadata(input: MarketingSeoInput): Metadata {
  const pageUrl = absoluteUrl(input.path);
  const titleAbsolute = input.absoluteTitle ?? `${input.title} | BeWork`;
  const ogTitle = input.ogTitle ?? titleAbsolute;
  const ogDescription = input.ogDescription ?? input.description;

  return {
    title: input.absoluteTitle ? { absolute: input.absoluteTitle } : input.title,
    description: input.description,
    alternates: {
      canonical: pageUrl,
      languages: hreflangFrancophonieLanguages(input.path),
    },
    robots: input.noIndex
      ? { index: false, follow: false }
      : SEO_PUBLIC_ROBOTS,
    openGraph: {
      type: "website",
      locale: "fr_FR",
      url: pageUrl,
      siteName: "BeWork",
      title: ogTitle,
      description: ogDescription,
      images: [
        {
          url: OG_IMAGE,
          width: 1200,
          height: 630,
          alt: `BeWork — ${BEWORK_BRAND_SIGNATURE}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description: ogDescription,
      images: [OG_IMAGE],
    },
  };
}

export function breadcrumbJsonLd(
  items: { name: string; path: string }[],
): Record<string, unknown> {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

/** Offre parcours 7 h — réutilisable Course / Product. */
export function beworkSessionOfferJsonLd(
  path = "/contact?parcours=essential#participer",
): Record<string, unknown> {
  return {
    "@type": "Offer",
    name: `${TRAINING_OFFERS.essential.title} — ${TRAINING_OFFERS.essential.hours} h`,
    price: String(TRAINING_OFFERS.essential.price),
    priceCurrency: "EUR",
    url: absoluteUrl(path),
    category: "Formation",
  };
}

/** Offre parcours 14 h. */
export function beworkCompleteOfferJsonLd(
  path = "/contact?parcours=complete#participer",
): Record<string, unknown> {
  return {
    "@type": "Offer",
    name: `${TRAINING_OFFERS.complete.title} — ${TRAINING_OFFERS.complete.hours} h`,
    price: String(TRAINING_OFFERS.complete.price),
    priceCurrency: "EUR",
    url: absoluteUrl(path),
    category: "Formation",
  };
}

/**
 * JSON-LD Course — silo formation BTP (sans tarifs IA hérités).
 * Les anciennes URLs /formation restent redirigées ; ne plus publier 300 € / 600 €.
 */
export function beworkCourseJsonLd(overrides?: {
  name?: string;
  description?: string;
  url?: string;
}): Record<string, unknown> {
  const courseUrl =
    overrides?.url ?? absoluteUrl("/formation-professionnelle-btp");
  return {
    "@type": "Course",
    "@id": `${courseUrl}#course`,
    name:
      overrides?.name ??
      "Formation professionnelle BTP — pratiques sur chantier",
    description:
      overrides?.description ??
      "Formations pratiques orientées conduite de travaux, encadrement de chantier, équipes TP/VRD et modes opératoires — offre en développement, sur devis.",
    provider: { "@id": `${SITE_URL}/#organization` },
    url: courseUrl,
    inLanguage: "fr-FR",
    isAccessibleForFree: false,
    educationalLevel: "Professionnel BTP",
    audience: {
      "@type": "Audience",
      audienceType:
        "Salariés et entreprises du BTP — conducteurs, chefs de chantier, chefs d’équipe, compagnons",
    },
    teaches: [
      "Organisation et pilotage de chantier",
      "Modes opératoires et exigences techniques",
      "Encadrement d’équipes TP/VRD",
      "Contrôle qualité et exécution",
    ],
    about: [
      { "@type": "Thing", name: "Formation professionnelle BTP" },
      { "@type": "Thing", name: "Formation conducteur de travaux" },
      { "@type": "Thing", name: "Formation modes opératoires chantier" },
    ],
  };
}

/**
 * Registry legacy — métadonnées BTP si une ancienne page est encore rendue.
 * Les URLs correspondantes sont redirigées (301) vers le site BTP.
 */
export const SEO_PAGES = {
  home: {
    path: "/",
    absoluteTitle: "Maître d’œuvre dans les Yvelines (78) | BeWork",
    description:
      "BeWork accompagne vos projets de rénovation et d’extension dans les Yvelines. Estimation des travaux, consultation des entreprises, pilotage et suivi de chantier.",
  },
  formation: {
    path: "/formation",
    title: "Offre retirée",
    absoluteTitle: "Offre retirée | BeWork",
    description:
      "Cette ancienne page n’est plus proposée. BeWork intervient désormais en bureau d’études et maîtrise d’œuvre.",
  },
  demonstrations: {
    path: "/demonstrations",
    title: "Méthode et outils de suivi de travaux",
    description:
      "Outils collaboratifs et méthode BeWork utilisés pour préparer, suivre et documenter les missions d’étude et de maîtrise d’œuvre.",
  },
  pourQui: {
    path: "/pour-qui",
    title: "Particuliers et professionnels accompagnés par BeWork",
    description:
      "BeWork accompagne les particuliers et les professionnels dans l’étude, l’estimation et le suivi de leurs projets de travaux.",
  },
  tarifs: {
    path: "/tarifs",
    title: "Proposition d’honoraires BeWork",
    description:
      "Les missions BeWork d’étude, d’estimation, de consultation et de maîtrise d’œuvre sont proposées après étude du besoin.",
  },
  faq: {
    path: "/faq",
    title: "FAQ — Maîtrise d’œuvre BeWork",
    description:
      "Questions fréquentes sur le rôle du maître d’œuvre, l’estimation des travaux, la consultation des entreprises et le suivi de chantier.",
  },
  contact: {
    path: "/contact",
    title: "Contact maîtrise d’œuvre",
    description:
      "Contactez BeWork pour une étude, une estimation ou un suivi de travaux dans les Yvelines et en Île-de-France.",
  },
  organismeFormation: {
    path: "/organisme-formation",
    title: "Offre retirée",
    absoluteTitle: "Offre retirée | BeWork",
    description:
      "Cette ancienne page n’est plus proposée. BeWork intervient désormais en bureau d’études et maîtrise d’œuvre.",
  },
} as const;

export function demoPageMetadata(slug: string, title: string, usage: string): Metadata {
  return buildMarketingPageMetadata({
    path: `/demonstrations/${slug}`,
    title: `Démo ${title}`,
    description: clampMetaDescription(
      `${usage} Démonstration BeWork interactive avec des données fictives.`,
    ),
    ogTitle: `${title} — démonstration BeWork`,
  });
}
