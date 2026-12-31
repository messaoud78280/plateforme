import type { Metadata } from "next";
import Link from "next/link";
import { VitrineShell } from "@/components/vitrine/VitrineShell";
import { VITRINE_ADDRESS, VITRINE_CONTACT_EMAIL, VITRINE_EDITOR } from "@/lib/vitrine/site";
import { buildMarketingPageMetadata } from "@/lib/seo-formation-pages";

export const metadata: Metadata = buildMarketingPageMetadata({
  path: "/contact",
  title: "Contact maîtrise d’œuvre",
  description:
    "Contactez BeWork pour une étude, une estimation ou un suivi de travaux dans les Yvelines et en Île-de-France.",
});

export default function ContactPage() {
  return (
    <VitrineShell>
      <section className="vt-section">
        <div className="vt-wrap">
          <p className="vt-kicker">Contact</p>
          <h1 className="vt-h1" style={{ fontSize: "clamp(2.1rem, 4vw, 3.4rem)" }}>
            Être recontacté
          </h1>
          <p className="vt-lead">
            Pour un premier échange, présentez votre projet. Vous pouvez aussi écrire directement.
          </p>
          <ul className="vt-plain-list">
            <li>E-mail : {VITRINE_CONTACT_EMAIL}</li>
            <li>
              Téléphone :{" "}
              <a href="tel:+33695661818">06 95 66 18 18</a>
            </li>
            <li>
              Éditeur : {VITRINE_EDITOR}, {VITRINE_ADDRESS}
            </li>
          </ul>
          <div className="vt-actions">
            <Link className="vt-btn" href="/demande-de-devis">
              Présenter mon projet
            </Link>
            <a className="vt-link" href={`mailto:${VITRINE_CONTACT_EMAIL}`}>
              Écrire à {VITRINE_CONTACT_EMAIL} ›
            </a>
          </div>
        </div>
      </section>
    </VitrineShell>
  );
}
