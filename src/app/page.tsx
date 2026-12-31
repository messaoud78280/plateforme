import type { Metadata } from "next";
import { VitrineHomePage } from "@/components/vitrine/HomePage";
import { VitrineShell } from "@/components/vitrine/VitrineShell";
import { VITRINE_SLOGAN, VITRINE_VALUE } from "@/lib/vitrine/site";
import { buildMarketingPageMetadata } from "@/lib/seo-formation-pages";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = buildMarketingPageMetadata({
  path: "/",
  title: "Maître d’œuvre dans les Yvelines (78)",
  absoluteTitle: "Maître d’œuvre dans les Yvelines (78) | BeWork",
  description:
    "Bureau d’études et maîtrise d’œuvre dans les Yvelines : faisabilité, estimation, consultation des entreprises, pilotage de chantier et suivi jusqu’à la réception.",
});

const homeJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": `${SITE_URL}/#webpage`,
      url: SITE_URL,
      name: "Maître d’œuvre dans les Yvelines (78) | BeWork",
      description: VITRINE_VALUE,
      isPartOf: { "@id": `${SITE_URL}/#website` },
    },
    {
      "@type": "ProfessionalService",
      "@id": `${SITE_URL}/#service-moe`,
      name: "BeWork — Bureau d’études et maîtrise d’œuvre",
      description: VITRINE_VALUE,
      slogan: VITRINE_SLOGAN,
      areaServed: ["Yvelines", "Île-de-France"],
      url: SITE_URL,
      provider: { "@id": `${SITE_URL}/#organization` },
    },
  ],
};

export default function HomePage() {
  return (
    <VitrineShell plainHeader>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(homeJsonLd) }} />
      <VitrineHomePage />
    </VitrineShell>
  );
}
