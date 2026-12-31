import Image from "next/image";
import Link from "next/link";
import {
  BeforeAfterCompare,
  BudgetCalculator,
  DocumentLibrary,
  MethodTimeline,
  MissionExplorer,
  OfferCompare,
  PlatformDemo,
} from "@/components/vitrine/VitrineInteractive";
import { YvelinesMap } from "@/components/vitrine/VitrineIllustrations";
import { HOME_DOMAINS, HOME_FAQ, HOME_PROFILES } from "@/lib/vitrine/home";
import { VITRINE_PHOTOS } from "@/lib/vitrine/photos";
import {
  VITRINE_COMMUNES,
  VITRINE_CTA_MISSIONS,
  VITRINE_CTA_STUDY,
  VITRINE_HERO_KICKER,
  devisHref,
} from "@/lib/vitrine/site";

export function VitrineHomePage() {
  return (
    <>
      <section className="vt-hero">
        <div className="vt-wrap vt-hero-grid">
          <div>
            <p className="vt-kicker">{VITRINE_HERO_KICKER}</p>
            <h1 className="vt-h1">
              Vos travaux maîtrisés,
              <br />
              de la première estimation à la réception.
            </h1>
            <p className="vt-lead">
              Nous étudions la faisabilité de votre projet, chiffrons vos travaux, consultons les
              entreprises et pilotons votre chantier dans les Yvelines et en Île‑de‑France.
            </p>
            <div className="vt-actions">
              <Link className="vt-btn" href={VITRINE_CTA_STUDY.href}>
                {VITRINE_CTA_STUDY.label}
              </Link>
              <Link className="vt-link" href={VITRINE_CTA_MISSIONS.href}>
                {VITRINE_CTA_MISSIONS.label} ›
              </Link>
            </div>
          </div>
          <div className="vt-hero-photo">
            <Image
              src={VITRINE_PHOTOS.hero.src}
              alt={VITRINE_PHOTOS.hero.alt}
              width={VITRINE_PHOTOS.hero.width}
              height={VITRINE_PHOTOS.hero.height}
              priority
              sizes="(max-width: 900px) 100vw, 50vw"
            />
          </div>
        </div>
      </section>

      <section className="vt-section">
        <div className="vt-wrap">
          <h2 className="vt-h2">Les questions qui décident d’un chantier.</h2>
          <p className="vt-lead">
            Avant de signer, d’acheter ou de démarrer, trois points doivent être clairs : le budget,
            les entreprises et le suivi.
          </p>
          <div className="vt-questions vt-questions-visual" style={{ marginTop: "2.5rem" }}>
            <article className="vt-question">
              <div className="vt-photo">
                <Image
                  src={VITRINE_PHOTOS.estimation.src}
                  alt={VITRINE_PHOTOS.estimation.alt}
                  width={VITRINE_PHOTOS.estimation.width}
                  height={VITRINE_PHOTOS.estimation.height}
                  sizes="(max-width: 900px) 100vw, 30vw"
                />
              </div>
              <h3 className="vt-h3">Combien vont coûter mes travaux&nbsp;?</h3>
              <p className="vt-copy">
                Nous visitons, relevons et estimons par corps d’état. Vous obtenez un budget
                argumenté, avec les hypothèses encore ouvertes.
              </p>
            </article>
            <article className="vt-question">
              <div className="vt-photo">
                <Image
                  src={VITRINE_PHOTOS.bureau.src}
                  alt={VITRINE_PHOTOS.bureau.alt}
                  width={VITRINE_PHOTOS.bureau.width}
                  height={VITRINE_PHOTOS.bureau.height}
                  sizes="(max-width: 900px) 100vw, 30vw"
                />
              </div>
              <h3 className="vt-h3">Comment choisir les bonnes entreprises&nbsp;?</h3>
              <p className="vt-copy">
                Nous définissons les prestations, consultons et comparons les devis sur le même
                périmètre. Vous restez signataire.
              </p>
            </article>
            <article className="vt-question">
              <div className="vt-photo">
                <Image
                  src={VITRINE_PHOTOS.suivi.src}
                  alt={VITRINE_PHOTOS.suivi.alt}
                  width={VITRINE_PHOTOS.suivi.width}
                  height={VITRINE_PHOTOS.suivi.height}
                  sizes="(max-width: 900px) 100vw, 30vw"
                />
              </div>
              <h3 className="vt-h3">Qui va suivre mon chantier&nbsp;?</h3>
              <p className="vt-copy">
                Selon la mission, nous organisons les interventions, rendons compte et vous
                assistons jusqu’à la réception et aux réserves.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section className="vt-section vt-section-gray" id="missions">
        <div className="vt-wrap">
          <h2 className="vt-h2">Les missions BeWork, de l’étude au suivi.</h2>
          <p className="vt-lead">
            Faisabilité, métrés, estimation, consultation, pilotage et réception : chaque mission a
            un objectif, un déroulement et des documents remis.
          </p>
          <div style={{ marginTop: "2rem" }}>
            <MissionExplorer />
          </div>
        </div>
      </section>

      <section className="vt-section">
        <div className="vt-wrap">
          <h2 className="vt-h2">Trois niveaux d’accompagnement.</h2>
          <p className="vt-lead">
            De l’estimation ponctuelle au suivi complet de votre chantier, choisissez
            l’accompagnement adapté à votre projet.
          </p>
          <div style={{ marginTop: "2rem" }}>
            <OfferCompare />
          </div>
        </div>
      </section>

      <section className="vt-section vt-section-gray">
        <div className="vt-wide">
          <div className="vt-wrap" style={{ width: "100%", marginBottom: "1.5rem" }}>
            <h2 className="vt-h2">Les projets que nous étudions.</h2>
            <p className="vt-lead">
              Maison, appartement, extension, énergie, extérieurs, VRD ou copropriété : le
              périmètre se définit selon le bien et votre objectif.
            </p>
          </div>
          <div className="vt-gallery" tabIndex={0} aria-label="Domaines d’intervention">
            {HOME_DOMAINS.map((domain) => {
              const photo = VITRINE_PHOTOS[domain.photo];
              return (
                <Link key={domain.label} href={domain.href} className="vt-gallery-card">
                  <div className="vt-card-photo">
                    <Image src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} sizes="22rem" />
                  </div>
                  <span>{domain.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="vt-section" id="avant-achat">
        <div className="vt-wrap vt-split">
          <div>
            <h2 className="vt-h2">Avant d’acheter, connaissez le véritable budget de votre projet.</h2>
            <p className="vt-lead">
              Une visite technique et une estimation permettent d’additionner le prix du bien, les
              travaux prioritaires et les contraintes encore à vérifier, avant une décision
              définitive.
            </p>
            <ul className="vt-plain-list">
              <li>Visite avant acquisition et analyse de l’état apparent</li>
              <li>Travaux prioritaires et potentiel de transformation</li>
              <li>Possibilités d’extension, sous réserve des vérifications utiles</li>
              <li>Estimation par lot et identification des contraintes</li>
              <li>Études complémentaires à faire réaliser si besoin</li>
              <li>Budget global acquisition et travaux, planning selon mission</li>
              <li>Rapport d’aide à la décision</li>
            </ul>
            <p className="vt-note" style={{ marginTop: "1rem" }}>
              La visite porte sur l’état apparent. Elle ne constitue ni un diagnostic réglementaire,
              ni une validation de structure, ni une garantie d’autorisation d’urbanisme.
            </p>
            <div className="vt-actions">
              <Link className="vt-btn" href={devisHref("etude_avant_achat")}>
                Faire étudier un bien avant achat
              </Link>
            </div>
          </div>
          <BeforeAfterCompare />
        </div>
        <div className="vt-wrap" style={{ marginTop: "2.5rem" }}>
          <h3 className="vt-h3">Calculez le budget global de votre acquisition</h3>
          <BudgetCalculator />
        </div>
      </section>

      <section className="vt-section vt-section-dark" id="technologie">
        <div className="vt-wrap">
          <p className="vt-kicker">Plateforme métier</p>
          <h2 className="vt-h2">Votre projet suivi avec précision, à chaque étape.</h2>
          <p className="vt-lead" style={{ color: "#d2d2d7" }}>
            Notre plateforme métier centralise les études, les budgets, les plannings et les
            documents de suivi pour faciliter les décisions et conserver une vision claire de votre
            projet.
          </p>
          <div style={{ marginTop: "2rem" }}>
            <PlatformDemo />
          </div>
        </div>
      </section>

      <section className="vt-section">
        <div className="vt-wrap vt-split">
          <div>
            <h2 className="vt-h2">Des documents pour décider, puis pour suivre.</h2>
            <p className="vt-lead">
              Rapport de visite, estimation, comparatif, planning, compte rendu ou réserves : voici
              le type de pièces qu’une mission peut produire.
            </p>
          </div>
          <DocumentLibrary />
        </div>
      </section>

      <section className="vt-section vt-section-gray">
        <div className="vt-wrap">
          <h2 className="vt-h2">Une méthode claire, du premier échange à la réception.</h2>
          <div style={{ marginTop: "2rem" }}>
            <MethodTimeline />
          </div>
        </div>
      </section>

      <section className="vt-section">
        <div className="vt-wrap">
          <h2 className="vt-h2">Un accompagnement selon votre situation.</h2>
          <div className="vt-profiles" style={{ marginTop: "2rem" }}>
            {HOME_PROFILES.map((profile) => (
              <article key={profile.title} className="vt-profile">
                <h3 className="vt-h3">{profile.title}</h3>
                <p className="vt-copy">{profile.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="vt-section vt-section-gray">
        <div className="vt-wrap vt-split">
          <div>
            <h2 className="vt-h2">Plus de 20 ans d’expérience terrain.</h2>
            <p className="vt-lead">
              Plus de 20 ans d’expérience terrain au service de la préparation et du suivi de vos
              travaux. Cette expérience porte sur le bâtiment, les travaux publics, les métrés, la
              lecture de plans et la gestion de chantier.
            </p>
            <ul className="vt-plain-list">
              <li>Techniques de construction et contraintes d’exécution</li>
              <li>Relevés, métrés, études de prix et préparation des travaux</li>
              <li>Coordination des entreprises et suivi documentaire</li>
              <li>Outils numériques propriétaires au service de la mission</li>
            </ul>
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

      <section className="vt-section">
        <div className="vt-wrap vt-map">
          <div>
            <h2 className="vt-h2">Yvelines et Île-de-France.</h2>
            <p className="vt-lead">
              Basés à Guyancourt, nous intervenons dans les Yvelines et accompagnons vos projets
              dans toute l’Île-de-France.
            </p>
            <p style={{ marginTop: "1rem" }}>
              <Link className="vt-link" href="/maitre-oeuvre-yvelines">
                Maître d’œuvre dans les Yvelines ›
              </Link>
            </p>
            <ul className="vt-communes" style={{ marginTop: "1.25rem" }}>
              {VITRINE_COMMUNES.map((commune) => (
                <li key={commune}>{commune}</li>
              ))}
            </ul>
          </div>
          <YvelinesMap />
        </div>
      </section>

      <section className="vt-section vt-section-gray">
        <div className="vt-wrap vt-faq">
          <h2 className="vt-h2">Questions fréquentes</h2>
          <div style={{ marginTop: "1.5rem" }}>
            {HOME_FAQ.map((item) => (
              <details key={item.q}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="vt-section">
        <div className="vt-wrap">
          <h2 className="vt-h2">Parlons de votre projet.</h2>
          <p className="vt-lead">
            Décrivez le bien, l’objectif et le calendrier. Nous revenons vers vous pour préciser le
            besoin et l’accompagnement adapté.
          </p>
          <div className="vt-actions">
            <Link className="vt-btn" href="/demande-de-devis">
              Présenter mon projet
            </Link>
            <Link className="vt-link" href="/contact">
              Être recontacté ›
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
