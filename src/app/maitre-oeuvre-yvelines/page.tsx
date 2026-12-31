import type { Metadata } from "next";
import Link from "next/link";
import { YvelinesMap } from "@/components/vitrine/VitrineIllustrations";
import { VitrineShell } from "@/components/vitrine/VitrineShell";
import { VITRINE_COMMUNES } from "@/lib/vitrine/site";
import { buildMarketingPageMetadata } from "@/lib/seo-formation-pages";

export const metadata: Metadata = buildMarketingPageMetadata({
  path: "/maitre-oeuvre-yvelines",
  title: "Maître d’œuvre Yvelines (78)",
  description:
    "Maître d’œuvre et bureau d’études dans les Yvelines : étude, estimation, consultation et suivi de travaux autour de Guyancourt, Versailles et Saint-Quentin-en-Yvelines.",
});

export default function MaitreOeuvreYvelinesPage() {
  return (
    <VitrineShell>
      <section className="vt-section">
        <div className="vt-wrap">
          <p className="vt-kicker">Yvelines · 78</p>
          <h1 className="vt-h1" style={{ fontSize: "clamp(2.1rem, 4vw, 3.4rem)" }}>
            Maître d’œuvre dans les Yvelines.
          </h1>
          <p className="vt-lead">
            Basés à Guyancourt, nous intervenons dans les Yvelines et accompagnons vos projets de
            rénovation, d’extension et d’aménagement en Île-de-France. Versailles, Saint-Quentin-en-Yvelines
            et les communes voisines font partie du secteur prioritaire.
          </p>
          <div className="vt-map" style={{ marginTop: "1.5rem" }}>
            <ul className="vt-communes">
              {VITRINE_COMMUNES.map((commune) => (
                <li key={commune}>{commune}</li>
              ))}
            </ul>
            <YvelinesMap />
          </div>
          <p className="vt-copy" style={{ marginTop: "1.5rem" }}>
            L’intervention se confirme selon l’accès au bien, la nature des travaux et le
            calendrier. Un premier échange permet de vérifier si la mission peut être engagée dans
            de bonnes conditions.
          </p>
          <div className="vt-actions">
            <Link className="vt-btn" href="/demande-de-devis">
              Faire étudier mon projet
            </Link>
            <Link className="vt-link" href="/estimation-travaux-avant-achat">
              Avant d’acheter ›
            </Link>
          </div>
        </div>
      </section>
    </VitrineShell>
  );
}
