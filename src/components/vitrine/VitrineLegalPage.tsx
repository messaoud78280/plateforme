import type { ReactNode } from "react";
import Link from "next/link";
import { VitrineShell } from "@/components/vitrine/VitrineShell";

export function VitrineLegalPage({
  kicker = "Informations légales",
  h1,
  intro,
  children,
}: {
  kicker?: string;
  h1: string;
  intro: ReactNode;
  children: ReactNode;
}) {
  return (
    <VitrineShell>
      <section className="vt-section">
        <div className="vt-wrap vt-legal">
          <nav aria-label="Fil d’Ariane" className="vt-crumb">
            <Link href="/">Accueil</Link>
            <span aria-hidden> / </span>
            <span>{h1}</span>
          </nav>
          <p className="vt-kicker">{kicker}</p>
          <h1 className="vt-h1" style={{ fontSize: "clamp(2.1rem, 4vw, 3.4rem)" }}>
            {h1}
          </h1>
          <p className="vt-lead">{intro}</p>
          <div className="vt-legal-body">{children}</div>
          <div className="vt-actions">
            <Link className="vt-btn" href="/demande-de-devis">
              Étudier mon projet
            </Link>
            <Link className="vt-link" href="/contact">
              Contact ›
            </Link>
          </div>
        </div>
      </section>
    </VitrineShell>
  );
}
