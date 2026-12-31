import type { ReactNode } from "react";
import Link from "next/link";
import {
  VITRINE_ADDRESS,
  VITRINE_CTA_PRIMARY,
  VITRINE_EDITOR,
  VITRINE_FOOTER_EXPERTISES,
  VITRINE_FOOTER_MISSIONS,
  VITRINE_SIGNATURE,
  VITRINE_SLOGAN,
} from "@/lib/vitrine/site";
import { PLAUSIBLE_EVENTS, plausibleTrackProps } from "@/lib/plausible";
import { getOrgSameAs } from "@/lib/site";

const COL_LINK =
  "text-[1.05rem] text-[#515154] transition-colors hover:text-[#1D1D1F] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0066CC]";

function ColumnTitle({ children }: { children: ReactNode }) {
  return (
    <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-[#1D1D1F]">
      {children}
    </h3>
  );
}

function socialLabel(url: string): "linkedin" | "other" {
  return url.toLowerCase().includes("linkedin.com") ? "linkedin" : "other";
}

function SocialIcon({ type }: { type: ReturnType<typeof socialLabel> }) {
  const common = "h-4 w-4";
  if (type === "linkedin") {
    return (
      <svg className={common} fill="currentColor" viewBox="0 0 24 24" aria-hidden>
        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
      </svg>
    );
  }
  return (
    <svg className={common} fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24" aria-hidden>
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" strokeLinecap="round" />
    </svg>
  );
}

/** Pied de page vitrine — bureau d’études & maîtrise d’œuvre. */
export function MarketingSiteFooter() {
  const year = new Date().getFullYear();
  const socialProfiles = getOrgSameAs();

  return (
    <footer className="relative z-10 border-t border-[#D2D2D7] bg-[#F5F5F7] text-[#1D1D1F]">
      <div className="relative z-10 mx-auto max-w-site px-5 py-12 sm:px-6 lg:py-16">
        <div className="grid grid-cols-2 gap-10 sm:gap-12 md:grid-cols-3 lg:grid-cols-5 lg:gap-8">
          <div className="col-span-2 md:col-span-3 lg:col-span-1 lg:max-w-xs">
            <Link
              href="/"
              className="inline-block rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0066CC]"
            >
              <span className="text-xl font-extrabold tracking-tight text-[#1D1D1F]">
                Be<span className="text-[#0066CC]">Work</span>
              </span>
            </Link>
            <p className="mt-3 text-sm font-medium leading-snug text-[#515154]">
              {VITRINE_SIGNATURE}
            </p>
            <p className="mt-3 text-xs leading-relaxed text-[#515154]">
              {VITRINE_SLOGAN}
            </p>
            <p className="mt-4 text-[11px] leading-relaxed text-[#515154]">
              Éditeur : {VITRINE_EDITOR} — {VITRINE_ADDRESS} —{" "}
              <Link href="/mentions-legales" className="underline-offset-2 hover:underline">
                mentions légales
              </Link>
              .
            </p>
            <Link
              href={VITRINE_CTA_PRIMARY.href}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#0066CC] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0055AD] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0066CC]"
              style={{ color: "#ffffff" }}
              {...plausibleTrackProps(PLAUSIBLE_EVENTS.CTA_CONTACT, "footer-devis")}
            >
              {VITRINE_CTA_PRIMARY.label}
              <span aria-hidden>→</span>
            </Link>
          </div>

          <div className="flex flex-col gap-4">
            <ColumnTitle>Nos missions</ColumnTitle>
            <ul className="flex flex-col gap-3">
              {VITRINE_FOOTER_MISSIONS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={COL_LINK}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col gap-4">
            <ColumnTitle>Nos expertises</ColumnTitle>
            <ul className="flex flex-col gap-3">
              {VITRINE_FOOTER_EXPERTISES.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={COL_LINK}>
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/estimation-travaux-avant-achat" className={COL_LINK}>
                  Avant d’acheter
                </Link>
              </li>
              <li>
                <Link href="/notre-methode" className={COL_LINK}>
                  Notre méthode
                </Link>
              </li>
              <li>
                <Link href="/maitre-oeuvre-yvelines" className={COL_LINK}>
                  Yvelines
                </Link>
              </li>
            </ul>
          </div>

          <div className="flex flex-col gap-4">
            <ColumnTitle>Légal</ColumnTitle>
            <ul className="flex flex-col gap-3">
              <li>
                <Link href="/mentions-legales" className={COL_LINK}>
                  Mentions légales
                </Link>
              </li>
              <li>
                <Link href="/politique-confidentialite" className={COL_LINK}>
                  Confidentialité
                </Link>
              </li>
              <li>
                <Link href="/conditions-generales-vente" className={COL_LINK}>
                  Conditions générales
                </Link>
              </li>
              <li>
                <Link href="/a-propos" className={COL_LINK}>
                  À propos
                </Link>
              </li>
            </ul>
          </div>

          <div className="flex flex-col gap-4">
            <ColumnTitle>Contact</ColumnTitle>
            <ul className="flex flex-col gap-3">
              <li>
                <Link
                  href="/contact"
                  className={COL_LINK}
                  {...plausibleTrackProps(PLAUSIBLE_EVENTS.CTA_CONTACT, "footer-column")}
                >
                  Nous écrire
                </Link>
              </li>
              <li>
                <Link href="/demande-de-devis" className={COL_LINK}>
                  Présenter mon projet
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className={COL_LINK}>
                  Accès plateforme
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-[#D2D2D7]">
        <div className="mx-auto flex max-w-site flex-col gap-6 px-5 py-5 sm:px-6 md:flex-row md:items-center md:justify-between md:gap-4">
          <p className="text-sm text-[#515154]">© {year} BeWork. Tous droits réservés.</p>

          <div className="flex flex-wrap items-center gap-5 md:justify-end">
            {socialProfiles.length > 0 ? (
              <>
                <div className="flex items-center gap-2">
                  {socialProfiles.map((url) => {
                    const t = socialLabel(url);
                    return (
                      <a
                        key={url}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D2D2D7] text-[#515154] transition-colors hover:border-[#0066CC] hover:text-[#1D1D1F]"
                        aria-label={t === "other" ? "BeWork — lien externe" : `BeWork sur ${t}`}
                      >
                        <SocialIcon type={t} />
                      </a>
                    );
                  })}
                </div>
                <span className="hidden h-8 w-px bg-[#D2D2D7] sm:block" aria-hidden />
              </>
            ) : null}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-medium text-[#515154]">
              <Link
                href="/demande-de-devis"
                className="transition-colors hover:text-[#1D1D1F] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0066CC]"
              >
                Projet
              </Link>
              <Link
                href="/contact"
                className="transition-colors hover:text-[#1D1D1F] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0066CC]"
                {...plausibleTrackProps(PLAUSIBLE_EVENTS.CTA_CONTACT, "footer-bar")}
              >
                Contact
              </Link>
              <a
                href="/sitemap.xml"
                className="transition-colors hover:text-[#1D1D1F] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0066CC]"
              >
                Plan du site
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
