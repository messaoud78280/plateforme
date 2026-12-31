import type { Metadata } from "next";
import Link from "next/link";
import { VitrineShell } from "@/components/vitrine/VitrineShell";
import { SEO_NOINDEX_ROBOTS } from "@/lib/seo-search-engines";

export const metadata: Metadata = {
  title: { absolute: "Page introuvable | BeWork" },
  description:
    "Cette page BeWork n’existe pas. Revenez à l’accueil ou présentez votre projet de travaux.",
  robots: SEO_NOINDEX_ROBOTS,
};

export default function NotFound() {
  return (
    <VitrineShell>
      <section className="vt-section">
        <div className="vt-wrap">
          <p className="vt-kicker">Erreur 404</p>
          <h1 className="vt-h1" style={{ fontSize: "clamp(2.1rem, 5vw, 3.6rem)" }}>
            Cette page n’existe pas.
          </h1>
          <p className="vt-lead">
            Le lien a peut-être changé. Revenez à l’accueil ou présentez votre projet d’étude,
            d’estimation ou de suivi de travaux.
          </p>
          <div className="vt-actions">
            <Link className="vt-btn" href="/">
              Retour à l’accueil
            </Link>
            <Link className="vt-link" href="/maitrise-oeuvre">
              Nos missions ›
            </Link>
          </div>
        </div>
      </section>
    </VitrineShell>
  );
}
