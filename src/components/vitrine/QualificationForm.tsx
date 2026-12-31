"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { VITRINE_NEED_OPTIONS, resolveVitrineNeedFromQuery } from "@/lib/vitrine/needs";

const STORAGE_KEY = "bework-vitrine-qualification";

type Draft = {
  profil: string;
  projet: string;
  besoin: string;
  typeBien: string;
  commune: string;
  codePostal: string;
  surface: string;
  description: string;
  avancement: string;
  budget: string;
  demarrage: string;
  urgence: string;
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  contactPref: string;
  consent: boolean;
};

const EMPTY: Draft = {
  profil: "",
  projet: "",
  besoin: "",
  typeBien: "",
  commune: "",
  codePostal: "",
  surface: "",
  description: "",
  avancement: "",
  budget: "",
  demarrage: "",
  urgence: "",
  nom: "",
  prenom: "",
  email: "",
  telephone: "",
  contactPref: "email",
  consent: false,
};

const PROFILS = ["Particulier", "Futur acquéreur", "Investisseur", "Syndic", "Professionnel", "Autre"];
const PROJETS = [
  "Rénovation",
  "Extension",
  "Surélévation",
  "Aménagement intérieur",
  "Aménagement extérieur",
  "Rénovation énergétique",
  "Achat immobilier",
  "Copropriété",
  "Autre",
];

export function QualificationForm() {
  const params = useSearchParams();
  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [website, setWebsite] = useState("");

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) setDraft({ ...EMPTY, ...JSON.parse(raw) });
    } catch {
      /* brouillon illisible : on repart d’un formulaire vide */
    }
    const preselected = resolveVitrineNeedFromQuery(params.get("besoin"));
    if (preselected) {
      setDraft((current) => ({ ...current, besoin: preselected }));
    }
  }, [params]);

  useEffect(() => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
  }, [draft]);

  const progress = useMemo(() => `${Math.round((step / 6) * 100)}%`, [step]);

  function update<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
    setError("");
  }

  function validateStep(): boolean {
    if (step === 1 && !draft.profil) return fail("Indiquez qui vous êtes.");
    if (step === 2 && !draft.projet) return fail("Indiquez votre projet.");
    if (step === 3 && !draft.besoin) return fail("Indiquez l’accompagnement recherché.");
    if (step === 4 && (!draft.commune || !draft.description.trim())) {
      return fail("La commune et la description du projet sont requises.");
    }
    if (step === 5 && !draft.budget) return fail("Indiquez une tranche de budget ou « à déterminer ».");
    if (step === 6) {
      if (!draft.nom.trim() || !draft.prenom.trim() || !draft.email.trim() || !draft.telephone.trim()) {
        return fail("Nom, prénom, e-mail et téléphone sont requis.");
      }
      if (!draft.consent) return fail("Le consentement est obligatoire.");
    }
    return true;
  }

  function fail(message: string) {
    setError(message);
    return false;
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!validateStep()) return;
    if (step < 6) {
      setStep((value) => value + 1);
      return;
    }
    if (sending) return;
    setSending(true);
    setError("");
    const contactName = `${draft.prenom.trim()} ${draft.nom.trim()}`.trim();
    const message = [
      `Profil : ${draft.profil}`,
      `Projet : ${draft.projet}`,
      `Bien : ${draft.typeBien || "non précisé"}`,
      `Commune : ${draft.commune} ${draft.codePostal}`.trim(),
      `Surface : ${draft.surface || "non précisée"}`,
      `Avancement : ${draft.avancement || "non précisé"}`,
      `Budget : ${draft.budget}`,
      `Démarrage : ${draft.demarrage || "non précisé"}`,
      `Urgence : ${draft.urgence || "non précisée"}`,
      `Contact préféré : ${draft.contactPref}`,
      "",
      draft.description.trim(),
    ].join("\n");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          formKind: "vitrine_qualification",
          source: "vitrine_qualification",
          companyName: draft.profil === "Particulier" || draft.profil === "Futur acquéreur" ? `Particulier — ${contactName}` : contactName,
          contactName,
          email: draft.email.trim(),
          phone: draft.telephone.trim(),
          marketType: "autre",
          tradeActivity: `${draft.projet} — ${draft.commune}`,
          mainNeed: draft.besoin,
          projectStage: draft.avancement,
          message,
          consent: draft.consent,
          website,
        }),
      });
      const payload = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !payload.ok) {
        setError(payload.error || "L’envoi n’a pas abouti. Aucune confirmation n’est enregistrée.");
        return;
      }
      sessionStorage.removeItem(STORAGE_KEY);
      setDone(true);
    } catch {
      setError("L’envoi n’a pas abouti. Réessayez ou écrivez à contact@bework.fr.");
    } finally {
      setSending(false);
    }
  }

  if (done) {
    return (
      <div className="vt-panel">
        <h2 className="vt-h3">Demande enregistrée.</h2>
        <p className="vt-copy" style={{ marginTop: "0.8rem" }}>
          Votre projet a bien été transmis. Nous revenons vers vous après lecture du dossier.
        </p>
      </div>
    );
  }

  return (
    <form className="vt-form" onSubmit={onSubmit} noValidate>
      <div className="vt-progress" aria-hidden="true">
        <span style={{ width: progress }} />
      </div>
      <p className="vt-note">Étape {step} sur 6</p>

      {step === 1 ? (
        <fieldset>
          <legend className="vt-h3">Qui êtes-vous&nbsp;?</legend>
          <div className="vt-choice-grid" style={{ marginTop: "1rem" }}>
            {PROFILS.map((item) => (
              <button key={item} type="button" className="vt-choice" aria-pressed={draft.profil === item} onClick={() => update("profil", item)}>
                {item}
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}

      {step === 2 ? (
        <fieldset>
          <legend className="vt-h3">Quel est votre projet&nbsp;?</legend>
          <div className="vt-choice-grid" style={{ marginTop: "1rem" }}>
            {PROJETS.map((item) => (
              <button key={item} type="button" className="vt-choice" aria-pressed={draft.projet === item} onClick={() => update("projet", item)}>
                {item}
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}

      {step === 3 ? (
        <fieldset>
          <legend className="vt-h3">Quel accompagnement recherchez-vous&nbsp;?</legend>
          <div className="vt-choice-grid" style={{ marginTop: "1rem" }}>
            {VITRINE_NEED_OPTIONS.map((item) => (
              <button
                key={item.value}
                type="button"
                className="vt-choice"
                aria-pressed={draft.besoin === item.value}
                onClick={() => update("besoin", item.value)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}

      {step === 4 ? (
        <div className="vt-form">
          <h2 className="vt-h3">Présentez votre projet</h2>
          <label className="vt-field">
            Type de bien
            <input value={draft.typeBien} onChange={(e) => update("typeBien", e.target.value)} />
          </label>
          <label className="vt-field">
            Commune
            <input required value={draft.commune} onChange={(e) => update("commune", e.target.value)} />
          </label>
          <label className="vt-field">
            Code postal
            <input value={draft.codePostal} onChange={(e) => update("codePostal", e.target.value)} />
          </label>
          <label className="vt-field">
            Surface approximative
            <input value={draft.surface} onChange={(e) => update("surface", e.target.value)} />
          </label>
          <label className="vt-field">
            Description
            <textarea rows={5} required value={draft.description} onChange={(e) => update("description", e.target.value)} />
          </label>
          <label className="vt-field">
            État d’avancement
            <input value={draft.avancement} onChange={(e) => update("avancement", e.target.value)} />
          </label>
        </div>
      ) : null}

      {step === 5 ? (
        <div className="vt-form">
          <h2 className="vt-h3">Budget et calendrier</h2>
          <div className="vt-choice-grid">
            {["Moins de 30 000 €", "30 000 à 80 000 €", "80 000 à 150 000 €", "Plus de 150 000 €", "À déterminer"].map((item) => (
              <button key={item} type="button" className="vt-choice" aria-pressed={draft.budget === item} onClick={() => update("budget", item)}>
                {item}
              </button>
            ))}
          </div>
          <label className="vt-field">
            Date de démarrage envisagée
            <input value={draft.demarrage} onChange={(e) => update("demarrage", e.target.value)} />
          </label>
          <label className="vt-field">
            Degré d’urgence
            <input value={draft.urgence} onChange={(e) => update("urgence", e.target.value)} />
          </label>
        </div>
      ) : null}

      {step === 6 ? (
        <div className="vt-form">
          <h2 className="vt-h3">Coordonnées</h2>
          <label className="vt-field">
            Nom
            <input value={draft.nom} onChange={(e) => update("nom", e.target.value)} />
          </label>
          <label className="vt-field">
            Prénom
            <input value={draft.prenom} onChange={(e) => update("prenom", e.target.value)} />
          </label>
          <label className="vt-field">
            E-mail
            <input type="email" value={draft.email} onChange={(e) => update("email", e.target.value)} />
          </label>
          <label className="vt-field">
            Téléphone
            <input value={draft.telephone} onChange={(e) => update("telephone", e.target.value)} />
          </label>
          <label className="vt-field">
            Mode de contact préféré
            <select value={draft.contactPref} onChange={(e) => update("contactPref", e.target.value)}>
              <option value="email">E-mail</option>
              <option value="telephone">Téléphone</option>
            </select>
          </label>
          <label className="vt-note">
            <input type="checkbox" checked={draft.consent} onChange={(e) => update("consent", e.target.checked)} /> Je
            consens au traitement de ces données pour être recontacté au sujet de mon projet.
          </label>
          <p className="vt-note">
            Vous pourrez transmettre plans, photos ou devis lors de l’échange qui suit cette demande.
          </p>
        </div>
      ) : null}

      <label className="vt-hp" aria-hidden="true">
        Site web
        <input
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </label>
      <p className="vt-note" aria-live="polite">
        {draft.besoin
          ? `Accompagnement préparé : ${VITRINE_NEED_OPTIONS.find((item) => item.value === draft.besoin)?.label ?? ""}`
          : null}
      </p>

      {error ? <p className="vt-error">{error}</p> : null}

      <div className="vt-actions">
        {step > 1 ? (
          <button type="button" className="vt-link" onClick={() => setStep((value) => value - 1)}>
            Retour
          </button>
        ) : null}
        <button type="submit" className="vt-btn" disabled={sending}>
          {step < 6 ? "Continuer" : sending ? "Envoi en cours…" : "Envoyer ma demande"}
        </button>
      </div>
    </form>
  );
}
