import type { Metadata } from "next";
import Link from "next/link";
import { MethodTimeline } from "@/components/vitrine/VitrineInteractive";
import { VitrineShell } from "@/components/vitrine/VitrineShell";
import { buildMarketingPageMetadata } from "@/lib/seo-formation-pages";

export const metadata: Metadata = buildMarketingPageMetadata({
  path: "/notre-methode",
  title: "Méthode d’étude et de suivi des travaux",
  description:
    "La méthode BeWork : premier échange, visite, estimation, consultation, préparation, pilotage, réception et suivi des réserves.",
});

export default function NotreMethodePage() {
  return (
    <VitrineShell>
      <section className="vt-section">
        <div className="vt-wrap">
          <p className="vt-kicker">Méthode</p>
          <h1 className="vt-h1" style={{ fontSize: "clamp(2.1rem, 4vw, 3.4rem)" }}>
            Une méthode claire. Du début à la fin.
          </h1>
          <p className="vt-lead">
            Chaque étape distingue le rôle de BeWork, celui du client, les documents produits et la
            décision attendue.
          </p>
          <div style={{ marginTop: "2rem" }}>
            <MethodTimeline />
          </div>
          <div className="vt-actions">
            <Link className="vt-btn" href="/demande-de-devis">
              Commencer par un premier échange
            </Link>
          </div>
        </div>
      </section>
    </VitrineShell>
  );
}
