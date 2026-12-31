import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { VitrineShell } from "@/components/vitrine/VitrineShell";
import { VITRINE_PHOTOS } from "@/lib/vitrine/photos";
import { VITRINE_EDITOR } from "@/lib/vitrine/site";
import { buildMarketingPageMetadata } from "@/lib/seo-formation-pages";

export const metadata: Metadata = buildMarketingPageMetadata({
  path: "/a-propos",
  title: "À propos de BeWork, bureau d’études et maîtrise d’œuvre",
  description:
    "BeWork s’appuie sur plus de 20 ans d’expérience terrain et une plateforme métier pour étudier, estimer, préparer et suivre des travaux dans les Yvelines.",
});

export default function AProposPage() {
  return (
    <VitrineShell>
      <section className="vt-section">
        <div className="vt-wrap vt-split">
          <div>
            <p className="vt-kicker">À propos</p>
            <h1 className="vt-h1" style={{ fontSize: "clamp(2.1rem, 4vw, 3.4rem)" }}>
              L’expérience du terrain au service de vos projets.
            </h1>
            <p className="vt-lead">
              BeWork est un bureau d’études bâtiment et un prestataire de maîtrise d’œuvre. Nous
              aidons à clarifier un projet, à le chiffrer, à consulter les entreprises et à suivre
              les travaux jusqu’à la réception.
            </p>
          </div>
          <div className="vt-photo">
            <Image
              src={VITRINE_PHOTOS.reunion.src}
              alt={VITRINE_PHOTOS.reunion.alt}
              width={VITRINE_PHOTOS.reunion.width}
              height={VITRINE_PHOTOS.reunion.height}
              sizes="(max-width: 900px) 100vw, 50vw"
            />
          </div>
        </div>
      </section>

      <section className="vt-section vt-section-gray">
        <div className="vt-wrap">
          <h2 className="vt-h2">Une lecture concrète du chantier.</h2>
          <p className="vt-lead">
            Plus de 20 ans d’expérience terrain au service de la préparation et du suivi de vos
            travaux. Cette expérience porte sur le bâtiment, les travaux publics, les métrés, la
            lecture de plans, les études de prix et la gestion de chantier.
          </p>
          <div className="vt-about-grid">
            <article className="vt-offer">
              <h3 className="vt-h3">Comprendre l’existant</h3>
              <p className="vt-copy" style={{ marginTop: "0.8rem" }}>
                Visite, relevés, métrés et lecture des contraintes d’exécution : accès, réseaux,
                interfaces entre lots et points encore à confirmer.
              </p>
            </article>
            <article className="vt-offer">
              <h3 className="vt-h3">Préparer avant de consulter</h3>
              <p className="vt-copy" style={{ marginTop: "0.8rem" }}>
                Un descriptif clair, des quantités utiles et une estimation par corps d’état
                permettent de comparer les entreprises sur le même périmètre.
              </p>
            </article>
            <article className="vt-offer">
              <h3 className="vt-h3">Suivre avec des documents</h3>
              <p className="vt-copy" style={{ marginTop: "0.8rem" }}>
                Réunions, comptes rendus, planning, dépenses et réserves : le suivi sert à décider
                sur des faits datés, selon le contrat de mission.
              </p>
            </article>
            <article className="vt-offer">
              <h3 className="vt-h3">S’appuyer sur une plateforme métier</h3>
              <p className="vt-copy" style={{ marginTop: "0.8rem" }}>
                Les études, budgets, plannings et documents de suivi sont structurés dans une
                plateforme propriétaire, pour garder une vision claire du projet.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section className="vt-section">
        <div className="vt-wrap">
          <h2 className="vt-h2">Une relation de proximité.</h2>
          <p className="vt-lead">
            Basés à Guyancourt, nous intervenons dans les Yvelines et en Île-de-France. Chaque
            mission commence par un échange sur le bien, l’objectif et le calendrier.
          </p>
          <p className="vt-copy" style={{ marginTop: "1.2rem" }}>
            BeWork est une marque de {VITRINE_EDITOR}. Les informations juridiques de l’éditeur
            figurent dans les mentions légales. BeWork n’intervient pas comme cabinet
            d’architecture.
          </p>
          <div className="vt-actions">
            <Link className="vt-btn" href="/demande-de-devis">
              Présenter mon projet
            </Link>
            <Link className="vt-link" href="/mentions-legales">
              Mentions légales ›
            </Link>
          </div>
        </div>
      </section>
    </VitrineShell>
  );
}
