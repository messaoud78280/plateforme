/**
 * Constantes et helpers SEO / GEO / AEO partagés (titres, définitions citables par les IA, métadonnées).
 */
import { BEWORK_AEO_DEFINITION, BEWORK_BRAND_SIGNATURE } from "@/lib/seo-keywords";
export { BEWORK_VALUE_PILLAR_LABELS, BEWORK_VALUE_PILLARS } from "@/lib/bework-value-pillars";
export { buildTarifsPageJsonLd, buildLlmsTarifsOffersSection, TARIFS_SEO_DESCRIPTION, TARIFS_SEO_TITLE } from "@/lib/seo-tarifs";
export type { BeWorkValuePillar } from "@/lib/bework-value-pillars";
export {
  BEWORK_AEO_DEFINITION,
  BEWORK_BRAND_SIGNATURE,
  BEWORK_SLOGAN,
  BEWORK_SLOGAN_DECISION,
  SEO_KEYWORDS_GLOBAL,
  SEO_KEYWORDS_HOME,
  SEO_KEYWORDS_PARTENAIRE_CORE,
  SEO_SITE_TITLE_DEFAULT,
  SEO_SITE_TITLE_OG,
  SEO_VALUE_PROPOSITION,
  SEO_VALUE_PROPOSITION_SHORT,
} from "@/lib/seo-keywords";

export {
  SEO_CRAWLER_USER_AGENTS,
  SEO_DISALLOW_PATHS,
  SEO_NOINDEX_ROBOTS,
  SEO_PUBLIC_ROBOTS,
  buildSearchEngineVerification,
} from "@/lib/seo-search-engines";
export { getIndexNowKey, getIndexNowKeyLocation, pingIndexNow } from "@/lib/indexnow";
export {
  SEO_AI_CRAWLER_USER_AGENTS,
  SEO_AI_PRIORITY_PATHS,
  buildAiTxt,
  buildLlmsAiPolicySection,
  getIndexNowPriorityUrls,
} from "@/lib/seo-ai-discovery";
export {
  SEO_GEO_SCOPE_SHORT,
  SEO_GEO_SCOPE_TAG,
  SEO_OG_ALTERNATE_LOCALES,
  SEO_OG_LOCALE_PRIMARY,
  clampMetaDescription,
  hreflangFrancophonieLanguages,
  hreflangExternalisationAdministrativeBtpCluster,
  metaDescriptionFrancophonie,
} from "@/lib/seo-francophonie";
export { landingPageMetadata, landingPageMetadataFromPath } from "@/lib/seo-landing-metadata";
export { resourceEditorialMetadata } from "@/lib/seo-resource-metadata";
export { tutoPageMetadata, getTutoPageDescription } from "@/lib/seo-tuto-metadata";

export type GeoAeoBriefItem = { question: string; answer: string };

/** Réponses courtes aux questions GEO/AEO — positionnement commercial BTP. */
export function getGeoAeoBriefItems(_priceFromLabel?: string): readonly GeoAeoBriefItem[] {
  return [
    {
      question: "Qui est BeWork ?",
      answer: `BeWork — ${BEWORK_BRAND_SIGNATURE}. ${BEWORK_AEO_DEFINITION} Société française établie à Guyancourt (Yvelines).`,
    },
    {
      question: "À qui s’adresse BeWork ?",
      answer:
        "Aux particuliers et aux professionnels qui préparent une rénovation, une extension, un achat avec travaux ou un suivi de chantier, principalement dans les Yvelines et en Île-de-France.",
    },
    {
      question: "Quel problème BeWork résout-il ?",
      answer:
        "Budget flou, devis difficiles à comparer, coordination des entreprises et suivi jusqu’à la réception — via des missions d’étude et de maîtrise d’œuvre à périmètre défini.",
    },
    {
      question: "Quels services BeWork propose-t-il ?",
      answer:
        "Étude de faisabilité, visite, métrés, estimation, consultation des entreprises, analyse de devis, pilotage, suivi et assistance à la réception. La plateforme numérique sert cette prestation.",
    },
    {
      question: "Pourquoi faire confiance à BeWork ?",
      answer:
        "Approche fondée sur plus de 20 ans d’expérience terrain, des missions à périmètre défini et une plateforme développée pour le chantier.",
    },
    {
      question: "Combien coûte BeWork ?",
      answer:
        "Les prestations sont proposées sur devis personnalisé selon le profil, la durée et le périmètre de mission.",
    },
    {
      question: "Comment commencer avec BeWork ?",
      answer:
        "Décrivez votre besoin via /demande-de-devis (prestation préremplie possible) ou /contact. BeWork étudie l’opération et propose une intervention adaptée.",
    },
    {
      question: "BeWork propose-t-il du travail temporaire ?",
      answer:
        "Non. BeWork propose des missions de prestation de services contractualisées, avec périmètre, responsabilités et livrables — pas du prêt de salariés.",
    },
  ] as const;
}
