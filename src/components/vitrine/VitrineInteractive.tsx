"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { MissionDrawing } from "@/components/vitrine/VitrineIllustrations";
import { devisHref } from "@/lib/vitrine/site";

const MISSIONS = [
  {
    id: "faisabilite",
    label: "Études de faisabilité",
    objectif: "Vérifier si le projet peut être engagé, et à quelles conditions.",
    intervention: "Visite, lecture de l’existant, identification des études et autorisations à confirmer.",
    benefice: "Décider de poursuivre, d’ajuster ou d’attendre.",
    livrables: "Note de faisabilité, points bloquants, prochaines décisions.",
    href: "/etude-faisabilite",
  },
  {
    id: "releves",
    label: "Visites, relevés et métrés",
    objectif: "Disposer de mesures et d’un état apparent exploitables.",
    intervention: "Visite technique, relevés, métrés et quantitatifs des ouvrages principaux.",
    benefice: "Estimer et consulter sur une base mesurée.",
    livrables: "Rapport de visite, relevés, métré quantitatif.",
    href: "/bureau-etudes-batiment",
  },
  {
    id: "estimation",
    label: "Estimations budgétaires",
    objectif: "Connaître un budget par corps d’état, avec ses hypothèses.",
    intervention: "Décomposition des postes, estimation et liste des incertitudes.",
    benefice: "Prévoir la dépense avant de signer.",
    livrables: "Estimation détaillée, exclusions, points à vérifier.",
    href: "/estimation-travaux",
  },
  {
    id: "avant-achat",
    label: "Études avant acquisition",
    objectif: "Intégrer le coût des travaux à la décision d’achat.",
    intervention: "Visite avant acquisition, travaux prioritaires, budget global indicatif.",
    benefice: "Acheter, négocier ou renoncer en connaissance de cause.",
    livrables: "Rapport de visite, estimation, points de vigilance.",
    href: "/estimation-travaux-avant-achat",
  },
  {
    id: "consultation",
    label: "Consultation et analyse des devis",
    objectif: "Comparer des entreprises sur les mêmes prestations.",
    intervention: "Descriptif, consultation, lecture des offres et questions de clarification.",
    benefice: "Choisir un devis pour son contenu, pas seulement pour son total.",
    livrables: "Dossier de consultation, tableau comparatif.",
    href: "/consultation-entreprises",
  },
  {
    id: "pilotage",
    label: "Pilotage, OPC et suivi",
    objectif: "Organiser les interventions et suivre l’avancement réel.",
    intervention: "Planning, réunions, comptes rendus, suivi technique et financier.",
    benefice: "Savoir où en est le chantier et ce qui reste à décider.",
    livrables: "Planning, comptes rendus, tableau de suivi.",
    href: "/pilotage-chantier",
  },
  {
    id: "reception",
    label: "Réception et réserves",
    objectif: "Préparer la réception et suivre les levées.",
    intervention: "Visite, liste de réserves, recontrôles.",
    benefice: "Clôturer avec des réserves écrites et suivies.",
    livrables: "Liste de réserves, suivi des levées.",
    href: "/reception-travaux",
  },
] as const;

export function MissionExplorer() {
  const [active, setActive] = useState<(typeof MISSIONS)[number]["id"]>(MISSIONS[0].id);
  const current = MISSIONS.find((item) => item.id === active) ?? MISSIONS[0];

  return (
    <div className="vt-missions">
      <div className="vt-mission-list" role="tablist" aria-label="Missions BeWork">
        {MISSIONS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            className="vt-mission-btn"
            aria-selected={item.id === active}
            onClick={() => setActive(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="vt-panel" role="tabpanel">
        <MissionDrawing id={current.id} />
        <p className="vt-kicker">Mission</p>
        <h3 className="vt-h3">{current.label}</h3>
        <p className="vt-copy" style={{ marginTop: "1rem" }}>
          <strong>Objectif. </strong>
          {current.objectif}
        </p>
        <p className="vt-copy" style={{ marginTop: "0.7rem" }}>
          <strong>Intervention. </strong>
          {current.intervention}
        </p>
        <p className="vt-copy" style={{ marginTop: "0.7rem" }}>
          <strong>Bénéfice. </strong>
          {current.benefice}
        </p>
        <p className="vt-copy" style={{ marginTop: "0.7rem" }}>
          <strong>Livrables. </strong>
          {current.livrables}
        </p>
        <p style={{ marginTop: "1.1rem" }}>
          <Link className="vt-link" href={current.href}>
            Approfondir cette mission ›
          </Link>
        </p>
      </div>
    </div>
  );
}

const OFFERS = [
  {
    id: "etude",
    name: "Étude & estimation",
    audience: "Pour un particulier, un acquéreur ou un investisseur qui doit d’abord comprendre le bien et le budget.",
    situation: "Projet encore ouvert, achat à l’étude, ou besoin d’un chiffrage avant de consulter.",
    purpose: "Connaître la faisabilité, l’état apparent et le budget du projet.",
    items: [
      "Analyse du besoin",
      "Visite technique",
      "Relevés et métrés",
      "Étude de faisabilité selon mission",
      "Estimation par corps d’état",
      "Points de vigilance et préconisations",
    ],
    deliverables: "Rapport de visite, métrés, estimation et points à confirmer.",
    limits: "Cette mission ne comprend pas la consultation ni le suivi de chantier, sauf extension de contrat.",
    href: devisHref("estimation_travaux"),
    cta: "Demander une étude",
  },
  {
    id: "prep",
    name: "Préparation & consultation",
    audience: "Pour un maître d’ouvrage qui a un projet défini et doit choisir des entreprises sur une base comparable.",
    situation: "Descriptif à rédiger, devis à obtenir, planning et budget à actualiser.",
    purpose: "Préparer les travaux et consulter les entreprises.",
    items: [
      "Définition des prestations",
      "Descriptif des travaux",
      "Quantitatifs selon mission",
      "Consultation des entreprises",
      "Analyse comparative des devis",
      "Assistance au choix",
      "Planning prévisionnel",
      "Actualisation budgétaire",
    ],
    deliverables: "Descriptif, dossier de consultation, comparatif et planning prévisionnel.",
    limits: "Le client reste signataire des devis. Le suivi d’exécution n’est inclus que s’il est prévu au contrat.",
    href: devisHref("consultation_entreprises"),
    cta: "Préparer une consultation",
  },
  {
    id: "moe",
    name: "Maîtrise d’œuvre",
    audience: "Pour un projet qui nécessite un interlocuteur technique jusqu’à la réception.",
    situation: "Plusieurs lots, besoin de coordination, de comptes rendus et de suivi des réserves.",
    purpose: "Étudier, organiser et suivre le chantier selon le contrat.",
    items: [
      "Études et préparation selon contrat",
      "Consultation",
      "Organisation des interventions",
      "Coordination",
      "Réunions de chantier et comptes rendus",
      "Suivi technique et financier",
      "Assistance à la réception",
      "Suivi des réserves",
    ],
    deliverables: "Estimation actualisée, planning, comptes rendus, suivi et liste de réserves.",
    limits: "Le périmètre exact est défini au contrat. BeWork ne se substitue pas aux entreprises ni à l’architecte lorsque sa mission est requise.",
    href: devisHref("maitrise_oeuvre"),
    cta: "Demander une maîtrise d’œuvre",
  },
] as const;

const COMPARE_ROWS = [
  ["Visite et relevés", true, true, true],
  ["Estimation par corps d’état", true, true, true],
  ["Consultation des entreprises", false, true, true],
  ["Comparaison des devis", false, true, true],
  ["Réunions de chantier", false, false, true],
  ["Suivi technique et financier", false, false, true],
  ["Assistance à la réception", false, false, true],
] as const;

export function OfferCompare() {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <div className="vt-offers">
        {OFFERS.map((offer) => (
          <article key={offer.id} className="vt-offer">
            <p className="vt-kicker">{offer.name}</p>
            <h3 className="vt-h3">{offer.purpose}</h3>
            <p className="vt-copy" style={{ marginTop: "0.85rem" }}>
              <strong>À qui s’adresse cette mission. </strong>
              {offer.audience}
            </p>
            <p className="vt-copy" style={{ marginTop: "0.55rem" }}>
              <strong>Quand la choisir. </strong>
              {offer.situation}
            </p>
            <ul>
              {offer.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="vt-copy" style={{ marginTop: "0.9rem" }}>
              <strong>Documents remis. </strong>
              {offer.deliverables}
            </p>
            <p className="vt-note" style={{ marginTop: "0.7rem" }}>
              {offer.limits}
            </p>
            <p style={{ marginTop: "1.1rem" }}>
              <Link className="vt-btn" href={offer.href}>
                {offer.cta}
              </Link>
            </p>
          </article>
        ))}
      </div>
      <div className="vt-actions">
        <button type="button" className="vt-btn" onClick={() => setOpen((v) => !v)}>
          {open ? "Masquer la comparaison" : "Comparer les accompagnements"}
        </button>
        <Link className="vt-link" href={devisHref("conseil")}>
          Demander une proposition d’honoraires ›
        </Link>
      </div>
      {open ? (
        <div style={{ overflowX: "auto" }}>
          <table className="vt-compare">
            <caption className="vt-note">Comparaison des missions selon le périmètre habituel. Le contrat précise le contenu retenu.</caption>
            <thead>
              <tr>
                <th>Prestation</th>
                <th>Étude</th>
                <th>Préparation</th>
                <th>Maîtrise d’œuvre</th>
              </tr>
            </thead>
            <tbody>
              {COMPARE_ROWS.map((row) => (
                <tr key={row[0]}>
                  <th scope="row">{row[0]}</th>
                  <td>{row[1] ? "Inclus" : "—"}</td>
                  <td>{row[2] ? "Inclus" : "—"}</td>
                  <td>{row[3] ? "Inclus" : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}

function HouseDrawing({ projected }: { projected: boolean }) {
  return (
    <svg viewBox="0 0 800 500" role="img" aria-hidden="true">
      <rect width="800" height="500" fill={projected ? "#f5f5f7" : "#ececef"} />
      <rect x="0" y="390" width="800" height="110" fill={projected ? "#d2d2d7" : "#c7c7cc"} />
      <polygon points="150,250 340,140 530,250" fill={projected ? "#1d1d1f" : "#515154"} />
      <rect x="180" y="250" width="320" height="140" fill="#ffffff" stroke="#1d1d1f" strokeWidth="3" />
      <rect x="300" y="300" width="50" height="90" fill={projected ? "#0066cc" : "#d2d2d7"} />
      <rect x="210" y="280" width="55" height="45" fill="#f5f5f7" stroke="#1d1d1f" />
      <rect x="395" y="280" width="55" height="45" fill="#f5f5f7" stroke="#1d1d1f" />
      {projected ? (
        <>
          <rect x="500" y="230" width="150" height="160" fill="#ffffff" stroke="#1d1d1f" strokeWidth="3" />
          <polygon points="500,230 575,175 650,230" fill="#1d1d1f" />
          <rect x="545" y="270" width="60" height="50" fill="#f5f5f7" stroke="#1d1d1f" />
          <rect x="555" y="340" width="40" height="50" fill="#0066cc" />
        </>
      ) : (
        <rect x="500" y="300" width="90" height="90" fill="#d2d2d7" stroke="#515154" />
      )}
    </svg>
  );
}

export function BeforeAfterCompare() {
  const [pos, setPos] = useState(52);
  const track = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const updateFromClientX = useCallback((clientX: number) => {
    const el = track.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const next = ((clientX - rect.left) / rect.width) * 100;
    setPos(Math.min(96, Math.max(4, next)));
  }, []);

  useEffect(() => {
    const move = (event: PointerEvent) => {
      if (!dragging.current) return;
      updateFromClientX(event.clientX);
    };
    const up = () => {
      dragging.current = false;
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    const onResize = () => {
      setPos((value) => Math.min(96, Math.max(4, value)));
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("resize", onResize);
    };
  }, [updateFromClientX]);

  return (
    <div>
      <div
        ref={track}
        className="vt-ba"
        onPointerDown={(event) => {
          dragging.current = true;
          event.currentTarget.setPointerCapture(event.pointerId);
          updateFromClientX(event.clientX);
        }}
        onPointerMove={(event) => {
          if (!dragging.current) return;
          updateFromClientX(event.clientX);
        }}
        onPointerUp={(event) => {
          dragging.current = false;
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
          }
        }}
      >
        <div className="vt-ba-layer">
          <HouseDrawing projected />
        </div>
        <div className="vt-ba-layer" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
          <HouseDrawing projected={false} />
        </div>
        <span className="vt-ba-label" style={{ left: "1rem" }}>
          État existant
        </span>
        <span className="vt-ba-label" style={{ right: "1rem" }}>
          Projection après travaux
        </span>
        <button
          type="button"
          className="vt-ba-handle"
          style={{ left: `${pos}%` }}
          aria-label="Comparer l’état existant et la projection après travaux"
          aria-valuemin={4}
          aria-valuemax={96}
          aria-valuenow={Math.round(pos)}
          aria-valuetext={`${Math.round(pos)} % de l’état existant visible`}
          role="slider"
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
              event.preventDefault();
              setPos((v) => Math.max(4, v - 4));
            }
            if (event.key === "ArrowRight" || event.key === "ArrowUp") {
              event.preventDefault();
              setPos((v) => Math.min(96, v + 4));
            }
            if (event.key === "Home") {
              event.preventDefault();
              setPos(4);
            }
            if (event.key === "End") {
              event.preventDefault();
              setPos(96);
            }
          }}
        />
      </div>
      <p className="vt-note" style={{ marginTop: "0.75rem" }}>
        Projection illustrative, non contractuelle.
      </p>
    </div>
  );
}

const EURO = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

const EXAMPLE = {
  achat: "320000",
  travaux: "85000",
  frais: "18000",
  imprevus: "8000",
};

function parseAmount(raw: string): { value: number; error: string } {
  const trimmed = raw.trim().replace(/\s/g, "").replace(",", ".");
  if (!trimmed) return { value: 0, error: "" };
  const value = Number(trimmed);
  if (!Number.isFinite(value)) return { value: 0, error: "Saisissez un montant numérique." };
  if (value < 0) return { value: 0, error: "Les montants négatifs ne sont pas pris en compte." };
  if (value > 50_000_000) return { value: 50_000_000, error: "Montant plafonné à 50 000 000 € pour cette simulation." };
  return { value, error: "" };
}

export function BudgetCalculator() {
  const [achat, setAchat] = useState(EXAMPLE.achat);
  const [travaux, setTravaux] = useState(EXAMPLE.travaux);
  const [frais, setFrais] = useState(EXAMPLE.frais);
  const [imprevus, setImprevus] = useState(EXAMPLE.imprevus);

  const parsed = useMemo(
    () => ({
      achat: parseAmount(achat),
      travaux: parseAmount(travaux),
      frais: parseAmount(frais),
      imprevus: parseAmount(imprevus),
    }),
    [achat, travaux, frais, imprevus],
  );

  const total = parsed.achat.value + parsed.travaux.value + parsed.frais.value + parsed.imprevus.value;
  const parts = [
    ["Acquisition", parsed.achat.value, "#0066cc"],
    ["Travaux", parsed.travaux.value, "#1d1d1f"],
    ["Frais", parsed.frais.value, "#515154"],
    ["Imprévus", parsed.imprevus.value, "#8e8e93"],
  ] as const;
  const error = parsed.achat.error || parsed.travaux.error || parsed.frais.error || parsed.imprevus.error;

  return (
    <form className="vt-calc" onSubmit={(event) => event.preventDefault()}>
      <label>
        Prix d’acquisition
        <input
          inputMode="decimal"
          autoComplete="off"
          value={achat}
          onChange={(e) => setAchat(e.target.value)}
          aria-invalid={Boolean(parsed.achat.error)}
        />
      </label>
      <label>
        Budget travaux saisi par vous
        <input
          inputMode="decimal"
          autoComplete="off"
          value={travaux}
          onChange={(e) => setTravaux(e.target.value)}
          aria-invalid={Boolean(parsed.travaux.error)}
        />
      </label>
      <label>
        Frais complémentaires
        <input
          inputMode="decimal"
          autoComplete="off"
          value={frais}
          onChange={(e) => setFrais(e.target.value)}
          aria-invalid={Boolean(parsed.frais.error)}
        />
      </label>
      <label>
        Provision pour imprévus
        <input
          inputMode="decimal"
          autoComplete="off"
          value={imprevus}
          onChange={(e) => setImprevus(e.target.value)}
          aria-invalid={Boolean(parsed.imprevus.error)}
        />
      </label>
      <p className="vt-h3 vt-calc-total">
        Coût global indicatif : {EURO.format(total)}
      </p>
      <div className="vt-budget-bar" aria-hidden="true">
        {parts.map(([label, value, color]) => (
          <span
            key={label}
            style={{ width: total > 0 ? `${(value / total) * 100}%` : "0%", background: color }}
            title={`${label} ${EURO.format(value)}`}
          />
        ))}
      </div>
      <ul className="vt-budget-legend">
        {parts.map(([label, value, color]) => (
          <li key={label}>
            <span style={{ background: color }} />
            {label} · {EURO.format(value)}
          </li>
        ))}
      </ul>
      {error ? <p className="vt-error">{error}</p> : null}
      <p className="vt-note">Simulation indicative à partir des montants saisis.</p>
      <p>
        <button
          type="button"
          className="vt-link"
          onClick={() => {
            setAchat(EXAMPLE.achat);
            setTravaux(EXAMPLE.travaux);
            setFrais(EXAMPLE.frais);
            setImprevus(EXAMPLE.imprevus);
          }}
        >
          Réinitialiser l’exemple
        </button>
      </p>
    </form>
  );
}

const STEPS = [
  ["01", "Premier échange", "BeWork écoute le besoin. Le client précise l’objectif, le bien et le calendrier.", "Compte rendu d’échange", "Poursuivre ou non vers une visite"],
  ["02", "Visite technique", "BeWork relève l’état apparent. Le client organise l’accès.", "Rapport de visite", "Autoriser les relevés complémentaires"],
  ["03", "Étude et estimation", "BeWork décompose les postes. Le client valide les hypothèses.", "Estimation et métrés", "Retenir un budget d’orientation"],
  ["04", "Définition des prestations", "BeWork rédige le périmètre. Le client arbitre les priorités.", "Descriptif compris / non compris", "Valider le programme"],
  ["05", "Consultation des entreprises", "BeWork consulte et compare. Le client choisit et signe.", "Tableau comparatif", "Retenir les entreprises"],
  ["06", "Préparation du chantier", "BeWork prépare planning et interfaces. Le client confirme les accès.", "Planning prévisionnel", "Autoriser le démarrage"],
  ["07", "Pilotage des travaux", "BeWork suit et rend compte. Le client décide des adaptations.", "Comptes rendus et suivi financier", "Valider les décisions de chantier"],
  ["08", "Réception et réserves", "BeWork assiste la visite. Le client prononce la réception.", "Liste de réserves", "Réceptionner ou réserver"],
] as const;

export function MethodTimeline() {
  const [active, setActive] = useState(0);
  const step = STEPS[active];
  return (
    <div className="vt-split">
      <div className="vt-timeline">
        {STEPS.map((item, index) => (
          <button
            key={item[0]}
            type="button"
            className="vt-step"
            aria-current={index === active ? "step" : undefined}
            onClick={() => setActive(index)}
          >
            <strong>{item[0]}</strong>
            <span>{item[1]}</span>
          </button>
        ))}
      </div>
      <div className="vt-panel">
        <p className="vt-kicker">Étape {step[0]}</p>
        <h3 className="vt-h3">{step[1]}</h3>
        <p className="vt-copy" style={{ marginTop: "1rem" }}>{step[2]}</p>
        <p className="vt-copy" style={{ marginTop: "0.7rem" }}>
          <strong>Documents. </strong>
          {step[3]}
        </p>
        <p className="vt-copy" style={{ marginTop: "0.7rem" }}>
          <strong>Décision. </strong>
          {step[4]}
        </p>
      </div>
    </div>
  );
}

const LOTS = [
  ["Gros œuvre et reprises", 42800],
  ["Menuiseries", 18600],
  ["Isolation", 15200],
  ["Plomberie", 12400],
  ["Électricité", 14800],
  ["Plâtrerie", 9800],
  ["Revêtements", 16400],
  ["Peinture", 7200],
  ["Chauffage", 11200],
  ["Extérieurs", 18000],
] as const;

const DEPENSES = [
  ["Gros œuvre et reprises", 28000],
  ["Menuiseries", 12000],
  ["Isolation", 8000],
  ["Plomberie", 6200],
  ["Électricité", 7400],
  ["Plâtrerie", 8288],
] as const;

const TOTAL = LOTS.reduce((sum, lot) => sum + lot[1], 0);
const SPENT = DEPENSES.reduce((sum, lot) => sum + lot[1], 0);
const PROGRESS = Math.round((SPENT / TOTAL) * 100);

export function PlatformDemo() {
  const [view, setView] = useState("estimation");
  const views = [
    ["estimation", "Estimation"],
    ["planning", "Planning"],
    ["budget", "Budget"],
    ["depenses", "Dépenses"],
    ["avancement", "Avancement"],
    ["cr", "Compte rendu"],
    ["docs", "Documents"],
    ["reserves", "Réserves"],
  ] as const;

  return (
    <div className="vt-demo">
      <div>
        <p className="vt-note" style={{ color: "#d2d2d7" }}>
          Démonstration sur données fictives — Maison des Tilleuls, Guyancourt.
        </p>
        <div className="vt-demo-tabs" role="tablist" aria-label="Vues de la plateforme">
          {views.map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={view === id} onClick={() => setView(id)}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="vt-device">
        <div className="vt-device-bar" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <div className="vt-screen" role="tabpanel">
          {view === "estimation" ? (
            <table>
              <thead>
                <tr>
                  <th>Lot</th>
                  <th>Montant HT</th>
                </tr>
              </thead>
              <tbody>
                {LOTS.map(([name, amount]) => (
                  <tr key={name}>
                    <td>{name}</td>
                    <td>{EURO.format(amount)}</td>
                  </tr>
                ))}
                <tr>
                  <th>Total estimé</th>
                  <th>{EURO.format(TOTAL)}</th>
                </tr>
              </tbody>
            </table>
          ) : null}
          {view === "planning" ? (
            <div className="vt-gantt">
              {[
                ["Préparation", 18],
                ["Gros œuvre", 42],
                ["Second œuvre", 70],
                ["Finitions", 88],
                ["Réception", 100],
              ].map(([label, width]) => (
                <div key={String(label)} className="vt-gantt-row">
                  <span>{label}</span>
                  <div className="vt-gantt-bar">
                    <span style={{ width: `${width}%` }} />
                  </div>
                </div>
              ))}
            </div>
          ) : null}
          {view === "budget" ? (
            <table>
              <tbody>
                <tr>
                  <td>Estimation initiale</td>
                  <td>{EURO.format(TOTAL)}</td>
                </tr>
                <tr>
                  <td>Engagé à date</td>
                  <td>{EURO.format(SPENT)}</td>
                </tr>
                <tr>
                  <td>Reste à engager</td>
                  <td>{EURO.format(TOTAL - SPENT)}</td>
                </tr>
                <tr>
                  <td>Avancement financier</td>
                  <td>{PROGRESS} %</td>
                </tr>
              </tbody>
            </table>
          ) : null}
          {view === "depenses" ? (
            <table>
              <thead>
                <tr>
                  <th>Poste engagé</th>
                  <th>Montant HT</th>
                </tr>
              </thead>
              <tbody>
                {DEPENSES.map(([name, amount]) => (
                  <tr key={name}>
                    <td>{name}</td>
                    <td>{EURO.format(amount)}</td>
                  </tr>
                ))}
                <tr>
                  <th>Total engagé</th>
                  <th>{EURO.format(SPENT)}</th>
                </tr>
              </tbody>
            </table>
          ) : null}
          {view === "avancement" ? (
            <div>
              <p>Avancement physique constaté : {PROGRESS} %</p>
              <p>Lots en cours : isolation, électricité, plâtrerie.</p>
              <p>Point ouvert : choix définitif des revêtements, décision client attendue.</p>
            </div>
          ) : null}
          {view === "cr" ? (
            <div>
              <p>Compte rendu n° 06 — réunion du 12 mars (exemple fictif).</p>
              <p>Constaté : cloisons du rez-de-chaussée posées.</p>
              <p>Décidé : conserver le calepinage prévu au descriptif.</p>
              <p>Action : l’entreprise de peinture transmet ses dates sous 5 jours.</p>
            </div>
          ) : null}
          {view === "docs" ? (
            <ul>
              <li>Rapport de visite — reçu</li>
              <li>Estimation détaillée — validée</li>
              <li>Comparatif de devis — validé</li>
              <li>Planning — en cours</li>
              <li>Liste de réserves — non ouverte</li>
            </ul>
          ) : null}
          {view === "reserves" ? (
            <ul>
              <li>Réserve n° 01 — reprise peinture séjour — ouverte</li>
              <li>Réserve n° 02 — réglage porte-fenêtre — à recontrôler</li>
              <li>Les réserves s’ouvrent en fin de chantier, dans cet exemple.</li>
            </ul>
          ) : null}
        </div>
      </div>
    </div>
  );
}

const DOCS = [
  {
    title: "Rapport de visite",
    summary: "État apparent, accès, points à confirmer.",
    lines: [
      "Maison des Tilleuls, Guyancourt — exemple fictif",
      "Accès : portail et allée praticables.",
      "Constat : fissure de façade à surveiller, ventilation insuffisante en combles.",
      "À confirmer : état de la toiture après accès aux combles.",
    ],
  },
  {
    title: "Estimation détaillée",
    summary: "Lots, montants et hypothèses. Total 166 400 € HT dans l’exemple.",
    lines: [
      "Décomposition par corps d’état, montants HT.",
      "Gros œuvre 42 800 € · Menuiseries 18 600 € · Isolation 15 200 €",
      "Second œuvre et lots techniques selon le tableau d’estimation.",
      "Total d’exemple : 166 400 € HT, hors honoraires et hors imprévus.",
    ],
  },
  {
    title: "Métré quantitatif",
    summary: "Surfaces et quantités principales, à vérifier sur pièces.",
    lines: [
      "Séjour : 32,4 m² · Cuisine : 11,8 m² · Combles : 46 m²",
      "Façades à reprendre : 86 m², hors pignons mitoyens.",
      "Menuiseries : 9 unités, dimensions à confirmer après relevé.",
    ],
  },
  {
    title: "Comparatif de devis",
    summary: "Écarts de périmètre entre trois offres fictives.",
    lines: [
      "Offre A : 158 200 € HT — isolation des combles non comprise.",
      "Offre B : 166 900 € HT — périmètre conforme au descriptif.",
      "Offre C : 149 700 € HT — reprise des réseaux non détaillée.",
      "Lecture : le total le plus bas n’est pas le plus complet.",
    ],
  },
  {
    title: "Planning",
    summary: "Enchaînement préparation, gros œuvre, second œuvre, réception.",
    lines: [
      "Semaines 1-2 : préparation et installations.",
      "Semaines 3-6 : gros œuvre et reprises.",
      "Semaines 7-12 : second œuvre.",
      "Semaine 13 : réception et liste de réserves.",
    ],
  },
  {
    title: "Compte rendu",
    summary: "Constat, décision, responsable, échéance.",
    lines: [
      "CR n° 06 — 12 mars, exemple fictif.",
      "Constaté : cloisons RDC posées.",
      "Décidé : conserver le calepinage du descriptif.",
      "Action : entreprise peinture, dates sous 5 jours.",
    ],
  },
  {
    title: "Suivi financier",
    summary: "Estimé, engagé, reste à engager — chiffres cohérents avec la démo.",
    lines: [
      `Estimé : ${EURO.format(TOTAL)} HT`,
      `Engagé : ${EURO.format(SPENT)} HT`,
      `Reste à engager : ${EURO.format(TOTAL - SPENT)} HT`,
      `Avancement financier : ${PROGRESS} %`,
    ],
  },
  {
    title: "Rapport photographique",
    summary: "Repères datés d’un dossier fictif.",
    lines: [
      "Photo 01 — façade sud, 4 mars.",
      "Photo 02 — combles, isolation existante, 4 mars.",
      "Photo 03 — tableau électrique, 4 mars.",
      "Les clichés d’un dossier réel restent attachés à la mission.",
    ],
  },
  {
    title: "Liste de réserves",
    summary: "Réserve n° 01 à 04, statut ouvert ou levé.",
    lines: [
      "01 — Reprise peinture séjour — ouverte",
      "02 — Réglage porte-fenêtre — à recontrôler",
      "03 — Joints sanitaires — levée",
      "04 — Nettoyage fin de chantier — ouverte",
    ],
  },
] as const;

export function DocumentLibrary() {
  const [open, setOpen] = useState<(typeof DOCS)[number] | null>(null);
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div>
      <div className="vt-docs">
        {DOCS.map((doc) => (
          <button key={doc.title} type="button" className="vt-doc" onClick={() => setOpen(doc)}>
            <strong>{doc.title}</strong>
            <span>Consulter</span>
          </button>
        ))}
      </div>
      {open ? (
        <div
          className="vt-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          onClick={(event) => {
            if (event.target === event.currentTarget) setOpen(null);
          }}
        >
          <div className="vt-modal-card">
            <p className="vt-kicker">Exemple de dossier</p>
            <h3 id={titleId} className="vt-h3">
              {open.title}
            </h3>
            <div className="vt-sheet">
              <p>BeWork — exemple fictif</p>
              {open.lines.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
            <p className="vt-copy" style={{ marginTop: "1rem" }}>
              {open.summary}
            </p>
            <p className="vt-note">Document de démonstration, hors dossier client.</p>
            <button
              ref={closeRef}
              type="button"
              className="vt-btn"
              style={{ marginTop: "1rem" }}
              onClick={() => setOpen(null)}
            >
              Fermer
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
