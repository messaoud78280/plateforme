"use client";

import { useCallback, useEffect, useState } from "react";
import { Drawer } from "@/components/ui/Drawer";
import { ProjectCommercialClientField } from "@/components/chantier/ProjectCommercialClientField";
import type {
  OrphanVisitSuggestionDto,
  ProjectIdentityCard,
} from "@/lib/chantier/project-identity";
import { cn } from "@/lib/cn";

type Props = {
  projectId: string;
  /** Bouton déclencheur rendu par le parent (signature). */
  triggerClassName?: string;
};

function severityClass(severity: string): string {
  switch (severity) {
    case "BLOQUANT":
      return "border-red-200 bg-red-50 text-red-900";
    case "A_VERIFIER":
      return "border-amber-200 bg-amber-50 text-amber-950";
    case "A_COMPLETER":
      return "border-sky-200 bg-sky-50 text-sky-950";
    default:
      return "border-slate-200 bg-slate-50 text-slate-800";
  }
}

function severityLabel(severity: string): string {
  switch (severity) {
    case "BLOQUANT":
      return "Bloquant";
    case "A_VERIFIER":
      return "À vérifier";
    case "A_COMPLETER":
      return "À compléter";
    default:
      return "Information";
  }
}

function FieldRow({
  label,
  value,
  status,
}: {
  label: string;
  value: string | null | undefined;
  status?: string;
}) {
  const empty = !value?.trim();
  return (
    <div className="flex flex-col gap-0.5 border-b border-[color:var(--cc-border)] py-2 last:border-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
      <span className="text-xs font-medium uppercase tracking-wide text-bework-muted">
        {label}
      </span>
      <span
        className={cn(
          "text-sm text-right text-bework-ink",
          empty && "italic text-bework-muted",
          status === "CONFLICT" && "text-amber-800",
        )}
      >
        {empty ? "Non renseigné" : value}
      </span>
    </div>
  );
}

function Section({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="rounded-xl border border-[color:var(--cc-border)] bg-white">
      <button
        type="button"
        className="flex w-full items-center justify-between px-4 py-3 text-left"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span className="text-sm font-semibold text-bework-ink">{title}</span>
        <span className="text-xs text-bework-muted">{open ? "Masquer" : "Afficher"}</span>
      </button>
      {open ? <div className="border-t border-[color:var(--cc-border)] px-4 py-2">{children}</div> : null}
    </section>
  );
}

export function ProjectIdentityPanel({ projectId, triggerClassName }: Props) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [identity, setIdentity] = useState<ProjectIdentityCard | null>(null);
  const [orphans, setOrphans] = useState<OrphanVisitSuggestionDto[]>([]);
  const [linkingId, setLinkingId] = useState<string | null>(null);
  const [linkMsg, setLinkMsg] = useState<string | null>(null);
  const [commercialClientId, setCommercialClientId] = useState("");
  const [savingClient, setSavingClient] = useState(false);
  const [clientMsg, setClientMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [idRes, orRes] = await Promise.all([
        fetch(`/api/projets/${encodeURIComponent(projectId)}/identity`),
        fetch(`/api/projets/${encodeURIComponent(projectId)}/orphan-visits`),
      ]);
      if (!idRes.ok) {
        const j = (await idRes.json().catch(() => null)) as { error?: string } | null;
        throw new Error(j?.error || "Impossible de charger l’identité.");
      }
      const idJson = (await idRes.json()) as { identity: ProjectIdentityCard };
      setIdentity(idJson.identity);
      const linkedId =
        idJson.identity.parties.find((p) => p.role === "CLIENT_REF")?.sourceId ??
        "";
      setCommercialClientId(linkedId || "");
      if (orRes.ok) {
        const orJson = (await orRes.json()) as {
          suggestions: OrphanVisitSuggestionDto[];
        };
        setOrphans(orJson.suggestions ?? []);
      } else {
        setOrphans([]);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur de chargement");
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    if (!open) return;
    void load();
  }, [open, load]);

  async function saveCommercialClient(nextId: string, confirmed: boolean) {
    if (!confirmed) {
      const ok = window.confirm(
        nextId
          ? "Confirmer le rattachement de ce client commercial au chantier ? Les snapshots devis/factures existants ne sont pas modifiés."
          : "Retirer le client commercial de ce chantier ? Les snapshots devis/factures restent inchangés.",
      );
      if (!ok) return;
    }
    setSavingClient(true);
    setClientMsg(null);
    try {
      const res = await fetch(`/api/projets/${encodeURIComponent(projectId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientExternalOrgId: nextId || null,
        }),
      });
      const j = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!res.ok) {
        throw new Error(j?.error || "Mise à jour refusée.");
      }
      setCommercialClientId(nextId);
      setClientMsg(
        nextId
          ? "Client commercial rattaché."
          : "Client commercial retiré — affiché « Client à renseigner ».",
      );
      await load();
    } catch (e) {
      setClientMsg(e instanceof Error ? e.message : "Échec de la mise à jour");
    } finally {
      setSavingClient(false);
    }
  }

  async function linkVisit(visitId: string) {
    setLinkingId(visitId);
    setLinkMsg(null);
    try {
      const res = await fetch(
        `/api/projets/${encodeURIComponent(projectId)}/orphan-visits`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ visitId, confirm: true }),
        },
      );
      const j = (await res.json().catch(() => null)) as {
        error?: string;
        message?: string;
      } | null;
      if (!res.ok) {
        throw new Error(j?.error || "Rattachement refusé.");
      }
      setLinkMsg(j?.message || "Visite rattachée.");
      await load();
    } catch (e) {
      setLinkMsg(e instanceof Error ? e.message : "Échec du rattachement");
    } finally {
      setLinkingId(null);
    }
  }

  const client =
    identity?.parties.find((p) => p.role === "CLIENT_REF")?.displayName ?? null;
  const amount =
    identity?.commercial.signedAmount.value != null
      ? `${identity.commercial.signedAmount.value.toLocaleString("fr-FR", {
          style: "currency",
          currency: "EUR",
        })} HT (signé)`
      : identity?.commercial.quoteAmountHt.value != null
        ? `${identity.commercial.quoteAmountHt.value.toLocaleString("fr-FR", {
            style: "currency",
            currency: "EUR",
          })} HT`
        : null;

  return (
    <>
      <button
        type="button"
        className={cn("bw-psig__btn", triggerClassName)}
        onClick={() => setOpen(true)}
      >
        Identité du chantier
      </button>

      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title="Identité du chantier"
        description="Informations de référence, contrôles de cohérence et rattachements."
        widthClass="max-w-lg"
      >
        {loading && !identity ? (
          <p className="text-sm text-bework-muted">Chargement…</p>
        ) : null}
        {error ? (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900">
            {error}
          </p>
        ) : null}

        {identity ? (
          <div className="flex flex-col gap-3 pb-6">
            <div className="rounded-xl border border-[color:var(--cc-border)] bg-[color:var(--cc-chrome)]/40 px-4 py-3">
              <p className="text-base font-semibold text-bework-ink">
                {identity.identification.displayTitle.value}
              </p>
              <p className="mt-1 text-xs text-bework-muted">
                Réf. {identity.identification.readableRef.value}
              </p>
              <div className="mt-3 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
                <div>
                  <span className="text-xs text-bework-muted">Client</span>
                  <p className="font-medium">{client || "Client à renseigner"}</p>
                </div>
                <div>
                  <span className="text-xs text-bework-muted">Localisation</span>
                  <p className="font-medium">
                    {[
                      identity.localization.siteAddress.value,
                      identity.localization.siteCity.value,
                    ]
                      .filter(Boolean)
                      .join(", ") || "À définir"}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-bework-muted">Responsable</span>
                  <p className="font-medium">
                    {identity.responsibilities.principal.value || "À définir"}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-bework-muted">Montant de référence</span>
                  <p className="font-medium">{amount || "Non renseigné"}</p>
                </div>
              </div>
            </div>

            {identity.issues.length > 0 ? (
              <Section title={`Contrôles de cohérence (${identity.issues.length})`} defaultOpen>
                <ul className="flex flex-col gap-2 py-2">
                  {identity.issues.map((iss) => (
                    <li
                      key={iss.id}
                      className={cn(
                        "rounded-lg border px-3 py-2 text-sm",
                        severityClass(iss.severity),
                      )}
                    >
                      <p className="font-semibold">
                        {severityLabel(iss.severity)} — {iss.title}
                      </p>
                      <p className="mt-1 opacity-90">{iss.explanation}</p>
                      <p className="mt-1 text-xs opacity-80">
                        À faire : {iss.resolutionAction}
                      </p>
                    </li>
                  ))}
                </ul>
              </Section>
            ) : (
              <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
                Aucune incohérence bloquante détectée pour le moment.
              </p>
            )}

            <Section title="1. Informations générales" defaultOpen>
              <FieldRow label="Intitulé" value={identity.identification.title.value} />
              <FieldRow
                label="Statut chantier"
                value={identity.identification.chantierStatus.value}
              />
              <FieldRow
                label="Description"
                value={identity.identification.description.value}
              />
            </Section>

            <Section title="2. Client et intervenants" defaultOpen>
              <div className="py-2">
                <ProjectCommercialClientField
                  value={commercialClientId}
                  onChange={(id) => {
                    void saveCommercialClient(id, false);
                  }}
                  disabled={savingClient}
                />
                {clientMsg ? (
                  <p className="mt-2 text-xs text-bework-muted">{clientMsg}</p>
                ) : null}
              </div>
              {(identity.commercialClientSuggestions ?? []).length > 0 ? (
                <div className="mb-3 rounded-lg border border-sky-100 bg-sky-50 px-3 py-2">
                  <p className="text-xs font-semibold text-sky-950">
                    Identités potentielles (non rattachées)
                  </p>
                  <ul className="mt-1 space-y-1">
                    {identity.commercialClientSuggestions.map((s) => (
                      <li key={`${s.provenance}-${s.provenanceId}-${s.label}`} className="text-xs text-sky-900">
                        <span className="font-medium">{s.label}</span>
                        {" — "}
                        {s.detail}
                        {s.externalOrgId ? (
                          <button
                            type="button"
                            className="ml-2 underline"
                            disabled={savingClient}
                            onClick={() => void saveCommercialClient(s.externalOrgId!, false)}
                          >
                            Lier
                          </button>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {identity.parties.map((p) => (
                <FieldRow
                  key={`${p.role}-${p.sourceId ?? "x"}`}
                  label={
                    p.role === "CLIENT_REF"
                      ? "Client de référence"
                      : p.role === "PORTAL_USER"
                        ? "Accès portail (≠ client commercial)"
                        : p.role === "SITE_CONTACT"
                          ? "Contact sur place"
                          : p.role === "QUOTE_RECIPIENT"
                            ? "Destinataire devis"
                            : p.role
                  }
                  value={[p.displayName, p.company, p.phone, p.email]
                    .filter(Boolean)
                    .join(" · ")}
                />
              ))}
              {identity.parties.length === 0 ? (
                <p className="py-2 text-sm italic text-bework-muted">Aucun intervenant renseigné.</p>
              ) : null}
            </Section>

            <Section title="3. Adresses et accès">
              <FieldRow
                label="Intervention"
                value={[
                  identity.localization.siteAddress.value,
                  identity.localization.siteCity.value,
                ]
                  .filter(Boolean)
                  .join(", ")}
              />
              <FieldRow
                label="Facturation"
                value={identity.localization.billingAddress.value}
              />
            </Section>

            <Section title="4. Équipe et responsabilités">
              <FieldRow
                label="Responsable principal"
                value={identity.responsibilities.principal.value}
              />
              <FieldRow
                label="Conducteur"
                value={identity.responsibilities.conducteur.value}
              />
            </Section>

            <Section title="5. Travaux et périmètre">
              <FieldRow
                label="Lots"
                value={
                  identity.identification.lots.value.length
                    ? identity.identification.lots.value
                        .map((l) => l.name || l.code || l.id)
                        .join(", ")
                    : null
                }
              />
            </Section>

            <Section title="6. Documents de référence">
              <FieldRow label="Visite" value={identity.documents.visitLabel.value} />
              <FieldRow
                label="Métré"
                value={
                  identity.documents.studyId.value
                    ? `v${identity.documents.studyVersion.value ?? "?"} · ${identity.documents.studyId.value.slice(0, 8)}…`
                    : null
                }
              />
              <FieldRow
                label="Devis"
                value={
                  identity.documents.quoteId.value
                    ? `${identity.documents.quoteStatus.value ?? ""} · ${identity.documents.quoteId.value.slice(0, 8)}…`
                    : null
                }
              />
              <FieldRow
                label="Planning"
                value={
                  identity.documents.planId.value
                    ? `rév. ${identity.documents.planRevision.value ?? "?"} · ${identity.documents.planId.value.slice(0, 8)}…`
                    : null
                }
              />
            </Section>

            <Section title="7. Visites orphelines proposées" defaultOpen={orphans.length > 0}>
              <p className="mb-2 text-xs text-bework-muted">
                Suggestions filtrées (adresse, client, typologie). Une similitude métier seule
                ne suffit pas. Le rattachement est toujours confirmé manuellement.
              </p>
              {linkMsg ? (
                <p className="mb-2 rounded-md border border-[color:var(--cc-border)] px-2 py-1 text-xs">
                  {linkMsg}
                </p>
              ) : null}
              {orphans.length === 0 ? (
                <p className="py-2 text-sm italic text-bework-muted">
                  Aucune suggestion pour ce chantier.
                </p>
              ) : (
                <ul className="flex flex-col gap-2 py-1">
                  {orphans.map((o) => (
                    <li
                      key={o.id}
                      className="rounded-lg border border-[color:var(--cc-border)] px-3 py-2"
                    >
                      <p className="text-sm font-medium text-bework-ink">
                        {o.subject || "Visite sans sujet"}
                      </p>
                      <p className="mt-0.5 text-xs text-bework-muted">
                        {[o.clientName, o.siteAddress, o.status]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      {o.matchConfidence ? (
                        <p className="mt-1 text-xs font-medium text-bework-ink">
                          Confiance : {o.matchConfidence}
                          {typeof o.matchScore === "number"
                            ? ` (score ${o.matchScore})`
                            : ""}
                        </p>
                      ) : null}
                      {(o.matchReasons?.length ?? 0) > 0 ? (
                        <p className="mt-0.5 text-xs text-emerald-800">
                          Raisons : {o.matchReasons!.join(" · ")}
                        </p>
                      ) : null}
                      {(o.matchContradictions?.length ?? 0) > 0 ? (
                        <p className="mt-0.5 text-xs text-amber-800">
                          Contradictions : {o.matchContradictions!.join(" · ")}
                        </p>
                      ) : null}
                      {o.clientNeed ? (
                        <p className="mt-1 line-clamp-2 text-xs text-bework-muted">
                          {o.clientNeed}
                        </p>
                      ) : null}
                      <button
                        type="button"
                        className="mt-2 rounded-md bg-[#1e3a5f] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
                        disabled={linkingId === o.id}
                        onClick={() => {
                          if (
                            !window.confirm(
                              "Confirmer le rattachement de cette visite à ce chantier ?",
                            )
                          ) {
                            return;
                          }
                          void linkVisit(o.id);
                        }}
                      >
                        {linkingId === o.id
                          ? "Rattachement…"
                          : "Rattacher à ce chantier"}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          </div>
        ) : null}
      </Drawer>
    </>
  );
}
