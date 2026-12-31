import type { Metadata } from "next";
import { Suspense } from "react";
import { QualificationForm } from "@/components/vitrine/QualificationForm";
import { VitrineShell } from "@/components/vitrine/VitrineShell";
import { buildMarketingPageMetadata } from "@/lib/seo-formation-pages";

export const metadata: Metadata = buildMarketingPageMetadata({
  path: "/demande-de-devis",
  title: "Présenter mon projet de travaux",
  description:
    "Décrivez votre projet de rénovation, d’extension ou d’achat. BeWork étudie le besoin et propose l’accompagnement adapté.",
});

export default function DemandeDeDevisPage() {
  return (
    <VitrineShell>
      <section className="vt-section">
        <div className="vt-wrap" style={{ maxWidth: 760 }}>
          <p className="vt-kicker">Qualification</p>
          <h1 className="vt-h1" style={{ fontSize: "clamp(2.1rem, 4vw, 3.4rem)" }}>
            Présenter mon projet
          </h1>
          <p className="vt-lead">Quelques questions pour comprendre le besoin, le bien et le calendrier.</p>
          <div style={{ marginTop: "2rem" }}>
            <Suspense fallback={<p>Chargement du formulaire…</p>}>
              <QualificationForm />
            </Suspense>
          </div>
        </div>
      </section>
    </VitrineShell>
  );
}
