import type { Metadata } from "next";
import Link from "next/link";
import { VitrineLegalPage } from "@/components/vitrine/VitrineLegalPage";
import { absoluteUrl } from "@/lib/site";

const path = "/conditions-generales-vente";
const pageUrl = absoluteUrl(path);

export const metadata: Metadata = {
  title: { absolute: "Conditions générales | BeWork" },
  description:
    "Conditions générales BeWork pour les missions d’étude, d’estimation, de préparation et de maîtrise d’œuvre. Le contrat de mission prévaut.",
  alternates: { canonical: pageUrl, languages: { fr: pageUrl, "x-default": pageUrl } },
  robots: { index: true, follow: true },
};

export default function ConditionsGeneralesVentePage() {
  return (
    <VitrineLegalPage
      h1="Conditions générales"
      intro="Cadre général des missions BeWork. Le contrat de mission signé prévaut. Le périmètre, les livrables et les responsabilités y sont précisés."
    >
      <h2>Objet</h2>
      <p>
        BeWork propose des missions d’étude, d’estimation, de préparation, d’organisation, de coordination, de
        pilotage et de suivi de travaux, dans le cadre d’une prestation de services. BeWork n’est pas un cabinet
        d’architecture et ne revendique pas le titre d’architecte.
      </p>
      <h2>Devis et contrat</h2>
      <p>
        Chaque mission fait l’objet d’une proposition personnalisée. Le périmètre, les livrables, la durée, les
        responsabilités, les assurances et les conditions financières sont définis contractuellement avant
        démarrage. Les honoraires sont définis dans la proposition de mission.
      </p>
      <h2>Responsabilités</h2>
      <p>
        Les modalités d’intervention sont précisées dans le contrat. Elles ne constituent pas une mise à
        disposition de personnel. Les pouvoirs de décision du maître d’ouvrage restent ceux définis
        contractuellement. Aucun coût définitif de travaux n’est garanti avant contractualisation des entreprises
        et validation du maître d’ouvrage.
      </p>
      <p>
        Voir aussi la{" "}
        <Link href="/politique-confidentialite">politique de confidentialité</Link> et les{" "}
        <Link href="/mentions-legales">mentions légales</Link>.
      </p>
    </VitrineLegalPage>
  );
}
