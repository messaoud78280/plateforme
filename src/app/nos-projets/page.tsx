import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { VitrineShell } from "@/components/vitrine/VitrineShell";
import { PROJECT_CASE_STUDIES } from "@/lib/vitrine/projects";
import { devisHref } from "@/lib/vitrine/site";
import { buildMarketingPageMetadata } from "@/lib/seo-formation-pages";

export const metadata: Metadata = buildMarketingPageMetadata({
  path: "/nos-projets",
  title: "Typologies de projets étudiés",
  description:
    "Exemples d’études BeWork : rénovation de maison, extension, étude avant acquisition et préparation de travaux en copropriété dans les Yvelines.",
});

export default function NosProjetsPage() {
  return (
    <VitrineShell>
      <section className="vt-section">
        <div className="vt-wrap">
          <p className="vt-kicker">Projets</p>
          <h1 className="vt-h1" style={{ fontSize: "clamp(2.1rem, 4vw, 3.4rem)" }}>
            Découvrez les possibilités de votre projet
          </h1>
          <p className="vt-lead">
            Quatre études de cas pédagogiques pour comprendre comment une rénovation, une extension,
            un achat ou des travaux de copropriété peuvent être préparés. Les photographies
            illustrent ces typologies de projets.
          </p>
          <div className="vt-cases">
            {PROJECT_CASE_STUDIES.map((item) => (
              <article key={item.id} className="vt-case" id={item.id}>
                <div className="vt-photo">
                  <Image
                    src={item.photo.src}
                    alt={item.photo.alt}
                    width={item.photo.width}
                    height={item.photo.height}
                    sizes="(max-width: 900px) 100vw, 40vw"
                  />
                </div>
                <div>
                  <p className="vt-kicker">{item.label}</p>
                  <h2 className="vt-h2" style={{ fontSize: "clamp(1.6rem, 3vw, 2.3rem)" }}>
                    {item.title}
                  </h2>
                  <p className="vt-copy" style={{ marginTop: "1rem" }}>
                    <strong>Contexte. </strong>
                    {item.context}
                  </p>
                  <p className="vt-copy" style={{ marginTop: "0.7rem" }}>
                    <strong>Besoin. </strong>
                    {item.need}
                  </p>
                  <p className="vt-copy" style={{ marginTop: "0.7rem" }}>
                    <strong>Analyse. </strong>
                    {item.analysis}
                  </p>
                  <h3 className="vt-h3" style={{ marginTop: "1.2rem", fontSize: "1.2rem" }}>
                    Contraintes
                  </h3>
                  <ul className="vt-plain-list">
                    {item.constraints.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                  <h3 className="vt-h3" style={{ marginTop: "1.2rem", fontSize: "1.2rem" }}>
                    Solutions envisageables
                  </h3>
                  <ul className="vt-plain-list">
                    {item.solutions.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                  <p className="vt-copy" style={{ marginTop: "0.9rem" }}>
                    <strong>Prestations. </strong>
                    {item.services.join(" · ")}
                  </p>
                  <p className="vt-copy" style={{ marginTop: "0.45rem" }}>
                    <strong>Documents. </strong>
                    {item.documents.join(" · ")}
                  </p>
                  <p className="vt-copy" style={{ marginTop: "0.45rem" }}>
                    <strong>Étapes. </strong>
                    {item.steps.join(" → ")}
                  </p>
                  <div className="vt-actions">
                    <Link className="vt-btn" href={devisHref(item.ctaNeed)}>
                      Présenter un projet similaire
                    </Link>
                    <Link className="vt-link" href={item.href}>
                      Voir la mission ›
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </VitrineShell>
  );
}
