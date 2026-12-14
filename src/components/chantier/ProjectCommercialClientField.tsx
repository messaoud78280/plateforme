"use client";

/**
 * Sélecteur client commercial (ExternalOrganization) — réutilise /api/commercial/clients.
 * Ne crée pas une deuxième bibliothèque. Compte portail ≠ client commercial.
 */
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

export type CommercialClientOption = {
  id: string;
  name: string;
  tradeName?: string | null;
  city?: string | null;
};

type Props = {
  value: string;
  onChange: (id: string) => void;
  /** Affiche le lien fiche client. */
  allowClear?: boolean;
  disabled?: boolean;
  label?: string;
  hint?: string;
};

export function ProjectCommercialClientField({
  value,
  onChange,
  allowClear = true,
  disabled = false,
  label = "Client commercial",
  hint = "Distinct du compte portail. Vous pouvez poursuivre sans client.",
}: Props) {
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [options, setOptions] = useState<CommercialClientOption[]>([]);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [selectedLabel, setSelectedLabel] = useState<string | null>(null);

  const load = useCallback(async (query: string) => {
    setLoading(true);
    setError(null);
    try {
      const url = query.trim()
        ? `/api/commercial/clients?q=${encodeURIComponent(query.trim())}`
        : "/api/commercial/clients";
      const res = await fetch(url);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(typeof data.error === "string" ? data.error : "Chargement clients impossible.");
        setOptions([]);
        return;
      }
      const list = Array.isArray(data.clients)
        ? data.clients
        : Array.isArray(data)
          ? data
          : [];
      setOptions(
        list.map((c: CommercialClientOption) => ({
          id: c.id,
          name: c.name,
          tradeName: c.tradeName ?? null,
          city: c.city ?? null,
        })),
      );
    } catch {
      setError("Erreur de connexion.");
      setOptions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load("");
  }, [load]);

  useEffect(() => {
    if (!value) {
      setSelectedLabel(null);
      return;
    }
    const hit = options.find((o) => o.id === value);
    if (hit) {
      setSelectedLabel(hit.tradeName || hit.name);
    }
  }, [value, options]);

  async function createClient() {
    const name = newName.trim();
    if (!name) {
      setError("Nom du client requis.");
      return;
    }
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/commercial/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(typeof data.error === "string" ? data.error : "Création impossible.");
        return;
      }
      const client = data.client as CommercialClientOption | undefined;
      if (!client?.id) {
        setError("Réponse client invalide.");
        return;
      }
      onChange(client.id);
      setSelectedLabel(client.tradeName || client.name);
      setNewName("");
      await load("");
    } catch {
      setError("Erreur de connexion.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="sm:col-span-2 space-y-2">
      <label className="block text-sm font-medium text-slate-700">{label}</label>
      <p className="text-xs text-slate-500">{hint}</p>

      {value ? (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
          <span className="font-medium text-slate-900">
            {selectedLabel || "Client sélectionné"}
          </span>
          <Link
            href={`/dashboard/devis-facturation/clients/${value}`}
            className="text-xs font-medium text-[#1e3a5f] underline"
            target="_blank"
            rel="noreferrer"
          >
            Voir la fiche
          </Link>
          {allowClear && !disabled ? (
            <button
              type="button"
              className="ml-auto text-xs text-slate-600 underline"
              onClick={() => onChange("")}
            >
              Retirer
            </button>
          ) : null}
        </div>
      ) : (
        <p className="rounded-lg border border-amber-100 bg-amber-50 px-3 py-2 text-xs text-amber-950">
          Client à renseigner — le chantier peut être créé sans lien commercial.
        </p>
      )}

      <div className="flex gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void load(q);
            }
          }}
          disabled={disabled}
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          placeholder="Rechercher un client existant…"
        />
        <button
          type="button"
          disabled={disabled || loading}
          onClick={() => void load(q)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 disabled:opacity-50"
        >
          {loading ? "…" : "Chercher"}
        </button>
      </div>

      {options.length > 0 ? (
        <ul className="max-h-40 overflow-y-auto rounded-lg border border-slate-200 bg-white">
          {options.map((o) => (
            <li key={o.id}>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onChange(o.id)}
                className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-slate-50 ${
                  value === o.id ? "bg-slate-100 font-medium" : ""
                }`}
              >
                <span>{o.tradeName || o.name}</span>
                {o.city ? (
                  <span className="text-xs text-slate-500">{o.city}</span>
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="rounded-lg border border-dashed border-slate-300 p-3">
        <p className="text-xs font-medium text-slate-700">Nouveau client commercial</p>
        <div className="mt-2 flex gap-2">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            disabled={disabled || creating}
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            placeholder="Raison sociale / nom"
          />
          <button
            type="button"
            disabled={disabled || creating}
            onClick={() => void createClient()}
            className="rounded-lg bg-[#1e3a5f] px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {creating ? "…" : "Créer"}
          </button>
        </div>
      </div>

      {error ? <p className="text-xs text-red-700">{error}</p> : null}
    </div>
  );
}
