"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { cn } from "@/lib/cn";
import {
  isBeworkMissionId,
  type BeworkMissionId,
} from "@/lib/bework-context/autonomy/missions";
import type { BeworkDetailLevel } from "@/lib/bework-context/autonomy/detail-levels";
import { missionExpectedModule } from "@/lib/chatgpt-hub/mission-ui";
import type { ChatgptHubSnapshot } from "@/lib/chatgpt-hub/load-hub-snapshot";
import type { ChatgptHubHistoryItem } from "@/lib/chatgpt-hub/load-hub-history";
import type { ContextSummaryBullet } from "@/lib/chatgpt-hub/context-summary";
import type { RouteImportResult } from "@/lib/bework-import/types";
import {
  buildHubModuleRequestBody,
  extractHubPreviewMeta,
  hubCommitMissingMetaReason,
  type HubPreviewMeta,
} from "@/lib/chatgpt-hub/module-commit-body";

type HubStep = "prepare" | "import" | "verify" | "history";

type Props = {
  projectId: string;
  initialMission?: string | null;
  initialVisitId?: string | null;
  initialStudyId?: string | null;
  initialEntityId?: string | null;
  initialSection?: string | null;
  initialStep?: string | null;
  /**
   * Recette locale Phase 8.3 — APIs fixtures VRD, sans écriture DB.
   * Utilise les mêmes composants UI que le parcours chantier réel.
   */
  recetteMode?: boolean;
  /** Chemin de base pour sync URL (défaut : page chantier chatgpt). */
  hubPath?: string;
  /** Snapshot serveur (évite le fetch bootstrap — utile en recette). */
  initialSnapshot?: ChatgptHubSnapshot | null;
};

const DETAIL_OPTIONS: Array<{
  id: BeworkDetailLevel;
  label: string;
  hint: string;
}> = [
  { id: "essential", label: "Essentiel", hint: "Minimum utile" },
  { id: "standard", label: "Standard", hint: "Recommandé" },
  { id: "detailed", label: "Détaillé", hint: "Plus complet" },
];

function stepIndex(step: HubStep): number {
  if (step === "prepare") return 0;
  if (step === "import") return 1;
  if (step === "verify") return 2;
  return -1;
}

export function ChatgptHubWorkspace({
  projectId,
  initialMission,
  initialVisitId,
  initialStudyId,
  initialEntityId,
  initialSection,
  initialStep,
  recetteMode = false,
  hubPath,
  initialSnapshot = null,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pagePath =
    hubPath ??
    (recetteMode
      ? "/recette/phase-8-3"
      : `/dashboard/projets/${projectId}/chatgpt`);
  const hubApi = recetteMode
    ? "/api/recette/phase83"
    : `/api/projets/${projectId}/chatgpt-hub`;
  const analyzeApi = recetteMode
    ? "/api/recette/phase83/analyze"
    : "/api/bework-import/analyze";

  const [snapshot, setSnapshot] = useState<ChatgptHubSnapshot | null>(
    initialSnapshot,
  );
  const [bootError, setBootError] = useState<string | null>(null);
  const [booting, setBooting] = useState(!initialSnapshot);

  const [missionId, setMissionId] = useState<BeworkMissionId | null>(() =>
    initialMission && isBeworkMissionId(initialMission) ? initialMission : null,
  );
  const [step, setStep] = useState<HubStep>(() => {
    if (initialStep === "import" || initialStep === "verify" || initialStep === "history") {
      return initialStep;
    }
    return "prepare";
  });

  const [detailLevel, setDetailLevel] = useState<BeworkDetailLevel>("standard");
  const [userDemand, setUserDemand] = useState("");
  const [visitId, setVisitId] = useState(initialVisitId ?? "");
  const [studyId, setStudyId] = useState(initialStudyId ?? "");
  const [entityId, setEntityId] = useState(initialEntityId ?? "");
  const [section, setSection] = useState(initialSection ?? "");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [technicalError, setTechnicalError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [clipboardText, setClipboardText] = useState<string | null>(null);
  const [summary, setSummary] = useState<ContextSummaryBullet[]>([]);
  const [missing, setMissing] = useState<string[]>([]);
  const [autonomyMeta, setAutonomyMeta] = useState<{
    mission_title?: string;
    generated_at?: string;
    size_label?: string;
  } | null>(null);
  const [manualCopyOpen, setManualCopyOpen] = useState(false);

  const [pasteRaw, setPasteRaw] = useState("");
  const [analyzeResult, setAnalyzeResult] =
    useState<RouteImportResult | null>(null);
  const [correctionText, setCorrectionText] = useState<string | null>(null);
  const [showTechDetails, setShowTechDetails] = useState(false);

  const [history, setHistory] = useState<ChatgptHubHistoryItem[] | null>(null);
  const [historyNote, setHistoryNote] = useState<string | null>(null);
  const [commitBusy, setCommitBusy] = useState(false);
  const [modulePreview, setModulePreview] = useState<unknown>(null);
  const [modulePreviewMeta, setModulePreviewMeta] = useState<HubPreviewMeta>({
    sourcesFingerprint: null,
    draftHash: null,
  });
  const commitLockRef = useRef(false);

  const syncUrl = useCallback(
    (next: {
      mission?: BeworkMissionId | null;
      step?: HubStep;
    }) => {
      const q = new URLSearchParams(searchParams.toString());
      const m = next.mission === undefined ? missionId : next.mission;
      const s = next.step ?? step;
      if (m) q.set("mission", m);
      else q.delete("mission");
      q.set("step", s);
      if (visitId) q.set("visitId", visitId);
      if (studyId) q.set("studyId", studyId);
      if (entityId) q.set("entityId", entityId);
      if (section) q.set("section", section);
      router.replace(`${pagePath}?${q.toString()}`, {
        scroll: false,
      });
    },
    [
      entityId,
      missionId,
      pagePath,
      router,
      searchParams,
      section,
      step,
      studyId,
      visitId,
    ],
  );

  useEffect(() => {
    if (initialSnapshot) {
      setSnapshot(initialSnapshot);
      setBooting(false);
      if (!visitId && initialSnapshot.ids.latestVisitId) {
        setVisitId(initialSnapshot.ids.latestVisitId);
      }
      if (!studyId && initialSnapshot.ids.latestStudyId) {
        setStudyId(initialSnapshot.ids.latestStudyId);
      }
      return;
    }
    let cancelled = false;
    setBooting(true);
    void fetch(`${hubApi}/bootstrap`)
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!res.ok) throw new Error(data?.error ?? "Chargement impossible");
        if (!cancelled) {
          setSnapshot(data.snapshot as ChatgptHubSnapshot);
          const snap = data.snapshot as ChatgptHubSnapshot;
          if (!visitId && snap.ids.latestVisitId) {
            setVisitId(snap.ids.latestVisitId);
          }
          if (!studyId && snap.ids.latestStudyId) {
            setStudyId(snap.ids.latestStudyId);
          }
          if (
            !entityId &&
            missionId === "planning_only" &&
            snap.ids.latestPlanId
          ) {
            setEntityId(snap.ids.latestPlanId);
          }
          if (
            !entityId &&
            missionId === "supply_research" &&
            snap.ids.supplyWorkspaceEntityId
          ) {
            setEntityId(snap.ids.supplyWorkspaceEntityId);
          }
        }
      })
      .catch((e) => {
        if (!cancelled) {
          setBootError(e instanceof Error ? e.message : "Erreur");
        }
      })
      .finally(() => {
        if (!cancelled) setBooting(false);
      });
    return () => {
      cancelled = true;
    };
    // bootstrap once per project / mode
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, hubApi, initialSnapshot]);

  const selectedMission = useMemo(() => {
    if (!snapshot || !missionId) return null;
    return snapshot.missions.find((m) => m.missionId === missionId) ?? null;
  }, [missionId, snapshot]);

  function showToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 5000);
  }

  async function buildAndCopyContext() {
    if (!missionId) {
      setError("Choisissez d’abord une mission.");
      return;
    }
    setBusy(true);
    setError(null);
    setTechnicalError(null);
    setManualCopyOpen(false);
    try {
      const res = await fetch(`${hubApi}/context`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          missionId,
          detailLevel,
          userDemand,
          studyId: studyId || null,
          visitId: visitId || null,
          entityId: entityId || null,
          section: section || null,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error ?? "Contexte indisponible");
      }
      const text = data.text as string;
      setClipboardText(text);
      setSummary((data.summary as ContextSummaryBullet[]) ?? []);
      setMissing((data.missing as string[]) ?? []);
      setAutonomyMeta(data.autonomy ?? null);
      try {
        await navigator.clipboard.writeText(text);
        showToast("Contexte copié — collez-le dans ChatGPT");
        setStep("import");
        syncUrl({ step: "import" });
      } catch {
        setManualCopyOpen(true);
        setError(
          "La copie automatique a échoué. Utilisez la zone de copie manuelle ci-dessous.",
        );
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setBusy(false);
    }
  }

  async function pasteFromClipboard() {
    try {
      const text = await navigator.clipboard.readText();
      if (text?.trim()) {
        setPasteRaw(text);
        showToast("Presse-papiers collé");
      } else {
        setError("Le presse-papiers est vide.");
      }
    } catch {
      setError(
        "Impossible de lire le presse-papiers. Collez manuellement la réponse.",
      );
    }
  }

  async function importFromFile(file: File) {
    const text = await file.text();
    setPasteRaw(text);
    showToast(`Fichier « ${file.name} » chargé`);
  }

  async function analyzePaste() {
    if (!pasteRaw.trim()) {
      setError("Collez d’abord la réponse de ChatGPT.");
      return;
    }
    if (!snapshot) return;
    setBusy(true);
    setError(null);
    setTechnicalError(null);
    setAnalyzeResult(null);
    setCorrectionText(null);
    setModulePreview(null);
    setModulePreviewMeta({ sourcesFingerprint: null, draftHash: null });
    try {
      const hints = {
        expectedModule: missionId ? missionExpectedModule(missionId) : "ANY",
        openProjectId: snapshot.project.id,
        openOrganizationId: snapshot.project.organizationId,
        missionId,
        missionTitleFr: selectedMission?.card.title_fr ?? null,
        originProjectId: snapshot.project.id,
        originOrganizationId: snapshot.project.organizationId,
      };
      const res = await fetch(analyzeApi, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ raw: pasteRaw, hints }),
      });
      const data = await res.json().catch(() => null);
      if (res.status >= 500 || data?.errorClass === "TECHNICAL") {
        setTechnicalError(
          data?.message_fr ??
            "Erreur technique serveur. Ce n’est pas une erreur de la réponse ChatGPT.",
        );
        return;
      }
      if (!data?.result) {
        throw new Error(data?.error ?? "Analyse impossible");
      }
      const result = data.result as RouteImportResult;
      setAnalyzeResult(result);
      if (!result.ok && result.correction?.text) {
        setCorrectionText(result.correction.text);
      }
      if (result.ok && result.status === "READY_FOR_PREVIEW") {
        setStep("verify");
        syncUrl({ step: "verify" });
      } else if (result.ok && result.status === "CROSS_MODULE_REDIRECT") {
        setStep("verify");
        syncUrl({ step: "verify" });
      } else if (result.ok && result.status === "DUPLICATE") {
        setStep("verify");
        syncUrl({ step: "verify" });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setBusy(false);
    }
  }

  async function copyCorrection() {
    if (!correctionText) return;
    try {
      await navigator.clipboard.writeText(correctionText);
      showToast("Instructions de correction copiées");
    } catch {
      setManualCopyOpen(true);
      setClipboardText(correctionText);
      setError("Copie automatique impossible — utilisez la zone manuelle.");
    }
  }

  async function loadHistory() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`${hubApi}/history`);
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error ?? "Historique indisponible");
      setHistory((data.items as ChatgptHubHistoryItem[]) ?? []);
      setHistoryNote(typeof data.note_fr === "string" ? data.note_fr : null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setBusy(false);
    }
  }

  async function runModulePreviewAndMaybeCommit(mode: "preview" | "commit") {
    if (!analyzeResult?.ok || !missionId) return;
    if (commitLockRef.current) return;
    if (recetteMode) {
      if (mode === "commit") {
        showToast(
          "Démonstration locale — écriture désactivée. La prévisualisation d’analyse reste active.",
        );
        return;
      }
      setModulePreview({
        recette: true,
        status: analyzeResult.status,
        format: analyzeResult.format,
        summary: analyzeResult.summary,
        note_fr:
          "Prévisualisation d’analyse Phase 8.2 (fixtures). Les commits module sont réservés au chantier réel authentifié.",
      });
      showToast("Prévisualisation d’analyse prête (mode recette)");
      return;
    }
    const format = analyzeResult.format;
    commitLockRef.current = true;
    setCommitBusy(true);
    setError(null);
    try {
      await runModulePreviewAndMaybeCommitUnlocked(mode, format, modulePreviewMeta);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      commitLockRef.current = false;
      setCommitBusy(false);
    }
  }

  async function runModulePreviewAndMaybeCommitUnlocked(
    mode: "preview" | "commit",
    format: string,
    incomingMeta: HubPreviewMeta,
  ) {
    let meta = incomingMeta;
    const postJson = async (endpoint: string, body: Record<string, unknown>) => {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => null);
      return { res, data };
    };

    const previewThenStore = async (endpoint: string, body: Record<string, unknown>) => {
      const { res, data } = await postJson(endpoint, body);
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error ?? "Action impossible");
      }
      const nextMeta = extractHubPreviewMeta(data);
      setModulePreview(data.preview ?? data);
      setModulePreviewMeta(nextMeta);
      return { data, meta: nextMeta };
    };

    if (format === "bework_quote_bundle_v1") {
      const previewEndpoint = `/api/projets/${projectId}/quote-create/preview`;
      if (mode === "preview" || !meta.sourcesFingerprint) {
        const previewed = await previewThenStore(
          previewEndpoint,
          buildHubModuleRequestBody({
            format,
            mode: "preview",
            raw: pasteRaw,
            projectId,
            studyId: studyId || snapshot?.ids.latestStudyId || null,
            meta,
          }),
        );
        meta = previewed.meta;
        if (mode === "preview") {
          showToast("Prévisualisation devis prête");
          return;
        }
      }
      const missing = hubCommitMissingMetaReason(format, meta);
      if (missing) throw new Error(missing);
      const { res, data } = await postJson(
        `/api/projets/${projectId}/quote-create/commit`,
        buildHubModuleRequestBody({
          format,
          mode: "commit",
          raw: pasteRaw,
          projectId,
          studyId: studyId || snapshot?.ids.latestStudyId || null,
          meta,
        }),
      );
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error ?? "Action impossible");
      }
      showToast("Brouillon de devis créé");
      if (data.href) router.push(data.href);
      else if (data.quoteId) {
        router.push(`/dashboard/devis-facturation/devis/${data.quoteId}`);
      }
      return;
    }

    if (
      format === "bework_prep_bundle_v1" ||
      format === "bework_takeoff_bundle_v1"
    ) {
      if (mode === "preview" || !meta.sourcesFingerprint) {
        const previewed = await previewThenStore(
          `/api/projets/${projectId}/takeoff-create/preview`,
          buildHubModuleRequestBody({
            format,
            mode: "preview",
            raw: pasteRaw,
            projectId,
            visitId: visitId || null,
            meta,
          }),
        );
        meta = previewed.meta;
        if (mode === "preview") {
          showToast("Prévisualisation métré prête");
          return;
        }
      }
      const missing = hubCommitMissingMetaReason(format, meta);
      if (missing) throw new Error(missing);
      const { res, data } = await postJson(
        `/api/projets/${projectId}/takeoff-create/commit`,
        buildHubModuleRequestBody({
          format,
          mode: "commit",
          raw: pasteRaw,
          projectId,
          visitId: visitId || null,
          meta,
        }),
      );
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error ?? "Action impossible");
      }
      showToast("Métré enregistré");
      if (data.href) router.push(data.href);
      router.refresh();
      return;
    }

    if (
      format === "bework_schedule_ai_v2" ||
      format === "bework_schedule_ai_v1"
    ) {
      if (mode === "preview" || !meta.sourcesFingerprint || !meta.draftHash) {
        const previewed = await previewThenStore(
          `/api/projets/${projectId}/planning-v2/preview`,
          buildHubModuleRequestBody({
            format,
            mode: "preview",
            raw: pasteRaw,
            projectId,
            studyId: studyId || snapshot?.ids.latestStudyId || null,
            meta,
          }),
        );
        meta = previewed.meta;
        if (mode === "preview") {
          showToast("Prévisualisation planning prête");
          return;
        }
      }
      const missing = hubCommitMissingMetaReason(format, meta);
      if (missing) throw new Error(missing);
      const { res, data } = await postJson(
        `/api/projets/${projectId}/planning-v2/commit`,
        buildHubModuleRequestBody({
          format,
          mode: "commit",
          raw: pasteRaw,
          projectId,
          studyId: studyId || snapshot?.ids.latestStudyId || null,
          meta,
        }),
      );
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error ?? "Action impossible");
      }
      showToast("Planning prévisionnel créé");
      if (data.href) router.push(data.href);
      router.refresh();
      return;
    }

    if (format === "bework_site_survey_v1") {
      const vId = visitId || snapshot?.ids.latestVisitId;
      if (!vId) throw new Error("Visite technique manquante");
      const endpoint =
        mode === "preview"
          ? `/api/site-visits/${vId}/chatgpt-fill/preview`
          : `/api/site-visits/${vId}/chatgpt-fill/commit`;
      const { res, data } = await postJson(endpoint, { raw: pasteRaw });
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error ?? "Action impossible");
      }
      if (mode === "preview") {
        setModulePreview(data.preview ?? data);
        showToast("Prévisualisation visite prête");
      } else {
        showToast("Visite mise à jour");
        router.refresh();
      }
      return;
    }

    if (format === "bework_patch_v1") {
      const endpoint =
        mode === "preview"
          ? "/api/bework-patch/analyze"
          : "/api/bework-patch/commit";
      const { res, data } = await postJson(
        endpoint,
        buildHubModuleRequestBody({
          format,
          mode,
          raw: pasteRaw,
          projectId,
          section: section || undefined,
          entityId: entityId || undefined,
        }),
      );
      if (!res.ok || data?.ok === false) {
        throw new Error(data?.error ?? "Action impossible");
      }
      if (mode === "preview") {
        setModulePreview(data.preview ?? data);
        showToast("Comparatif des modifications prêt");
      } else {
        showToast("Modifications appliquées");
        router.refresh();
      }
      return;
    }

    throw new Error(
      "Ce type de document nécessite encore la prévisualisation dédiée du module. Les contrôles d’analyse sont déjà valides.",
    );
  }

  function selectMission(id: BeworkMissionId) {
    setMissionId(id);
    setStep("prepare");
    setAnalyzeResult(null);
    setCorrectionText(null);
    setModulePreview(null);
    setModulePreviewMeta({ sourcesFingerprint: null, draftHash: null });
    syncUrl({ mission: id, step: "prepare" });
  }

  if (booting) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-[15px] text-slate-600">
        Chargement de l’espace ChatGPT…
      </div>
    );
  }

  if (bootError || !snapshot) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-[15px] text-red-800">
        {bootError ?? "Chantier indisponible"}
      </div>
    );
  }

  const p = snapshot.project;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 pb-16">
      {/* Identité chantier */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">
              Travailler avec ChatGPT
            </p>
            <h1 className="mt-1 text-[1.45rem] font-semibold leading-tight text-[#1e3a5f]">
              {p.name}
            </h1>
            <p className="mt-1 text-[13px] text-slate-500">Réf. {p.reference}</p>
          </div>
          {recetteMode ? (
            <span className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-[12px] font-semibold text-amber-900">
              Recette locale · fixtures VRD
            </span>
          ) : (
            <Link
              href={`/dashboard/projets/${projectId}`}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-[13px] font-medium text-slate-600 hover:bg-slate-50"
            >
              Retour au dossier
            </Link>
          )}
        </div>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Client
            </dt>
            <dd className="mt-0.5 text-[14px] font-medium text-slate-800">
              {p.clientLabel ?? "À renseigner"}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Adresse
            </dt>
            <dd className="mt-0.5 text-[14px] font-medium text-slate-800">
              {p.addressLabel ?? "À définir"}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Statut
            </dt>
            <dd className="mt-0.5 text-[14px] font-medium text-slate-800">
              {p.statusLabel}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Dernière actualisation
            </dt>
            <dd className="mt-0.5 text-[14px] font-medium text-slate-800">
              {autonomyMeta?.generated_at
                ? new Date(autonomyMeta.generated_at).toLocaleString("fr-FR")
                : new Date(p.updatedAt).toLocaleString("fr-FR")}
            </dd>
          </div>
        </dl>
      </section>

      {/* Progression */}
      <nav
        className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3"
        aria-label="Progression"
      >
        {(
          [
            ["prepare", "1. Préparer"],
            ["import", "2. Importer"],
            ["verify", "3. Vérifier"],
            ["history", "Historique"],
          ] as const
        ).map(([id, label]) => {
          const active = step === id;
          const done =
            id !== "history" &&
            stepIndex(step) > stepIndex(id as HubStep) &&
            step !== "history";
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setStep(id);
                syncUrl({ step: id });
                if (id === "history" && history === null) void loadHistory();
              }}
              className={cn(
                "rounded-lg px-3 py-1.5 text-[13px] font-semibold transition",
                active
                  ? "bg-[#1e3a5f] text-white"
                  : done
                    ? "bg-slate-100 text-[#1e3a5f]"
                    : "text-slate-500 hover:bg-slate-50",
              )}
            >
              {label}
            </button>
          );
        })}
      </nav>

      {toast ? (
        <p
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[14px] text-emerald-900"
          role="status"
        >
          {toast}
        </p>
      ) : null}
      {error ? (
        <p
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[14px] text-amber-950"
          role="alert"
        >
          {error}
        </p>
      ) : null}
      {technicalError ? (
        <p
          className="rounded-xl border border-slate-300 bg-slate-100 px-4 py-3 text-[14px] text-slate-800"
          role="alert"
        >
          <span className="font-semibold">Erreur technique / connexion — </span>
          {technicalError}
        </p>
      ) : null}

      {/* Missions */}
      {(step === "prepare" || !missionId) && step !== "history" ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-[1.15rem] font-semibold text-[#1e3a5f]">
            Que souhaitez-vous réaliser ?
          </h2>
          <p className="mt-1 text-[14px] text-slate-600">
            Choisissez une mission. BeWork prépare le contexte ; ChatGPT propose ;
            vous validez.
          </p>
          <ul className="mt-4 grid gap-3">
            {snapshot.missions.map((m) => {
              const selected = missionId === m.missionId;
              return (
                <li key={m.missionId}>
                  <button
                    type="button"
                    onClick={() => selectMission(m.missionId)}
                    className={cn(
                      "w-full rounded-xl border px-4 py-3.5 text-left transition",
                      selected
                        ? "border-[#1e3a5f] bg-[#1e3a5f]/[0.04] ring-1 ring-[#1e3a5f]/30"
                        : "border-slate-200 hover:border-slate-300 hover:bg-slate-50",
                      !m.available && "opacity-80",
                    )}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p className="text-[15px] font-semibold text-[#1e3a5f]">
                        {m.card.title_fr}
                      </p>
                      {!m.available ? (
                        <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                          Informations manquantes
                        </span>
                      ) : (
                        <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                          Disponible
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[13.5px] text-slate-600">
                      {m.card.description_fr}
                    </p>
                    <p className="mt-2 text-[12.5px] text-slate-500">
                      <span className="font-semibold text-slate-600">
                        Résultat attendu :{" "}
                      </span>
                      {m.card.expected_result_fr}
                    </p>
                    {m.available_info.length > 0 ? (
                      <p className="mt-1.5 text-[12.5px] text-slate-500">
                        Disponible : {m.available_info.join(" · ")}
                      </p>
                    ) : null}
                    {m.missing_info.length > 0 ? (
                      <p className="mt-1 text-[12.5px] text-amber-800">
                        Manquant : {m.missing_info.join(" · ")}
                      </p>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {/* Étape préparer */}
      {step === "prepare" && missionId && selectedMission ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-[1.1rem] font-semibold text-[#1e3a5f]">
            Étape 1 — Copier le contexte
          </h2>
          <p className="mt-1 text-[14px] text-slate-600">
            Mission :{" "}
            <span className="font-semibold text-slate-800">
              {selectedMission.card.title_fr}
            </span>
          </p>

          <div className="mt-4">
            <p className="text-[13px] font-semibold text-slate-700">
              Niveau de détail
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {DETAIL_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDetailLevel(opt.id)}
                  className={cn(
                    "rounded-lg border px-3 py-2 text-[13px] font-semibold",
                    detailLevel === opt.id
                      ? "border-[#1e3a5f] bg-[#1e3a5f] text-white"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50",
                  )}
                >
                  {opt.label}
                  <span className="ml-1 font-normal opacity-80">· {opt.hint}</span>
                </button>
              ))}
            </div>
          </div>

          <label className="mt-4 block">
            <span className="text-[13px] font-semibold text-slate-700">
              Précisez votre demande à ChatGPT{" "}
              <span className="font-normal text-slate-400">(facultatif)</span>
            </span>
            <textarea
              value={userDemand}
              onChange={(e) => setUserDemand(e.target.value)}
              rows={3}
              placeholder="Ex. Prépare un devis détaillé et signale les informations manquantes."
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-[14px] text-slate-800 outline-none focus:border-[#1e3a5f]"
            />
          </label>

          {summary.length > 0 ? (
            <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
              <p className="text-[13px] font-semibold text-slate-700">
                Contenu qui sera transmis
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-[13.5px] text-slate-600">
                {summary.map((b, i) => (
                  <li key={`${b.label}-${i}`}>
                    {b.label}
                    {b.detail ? ` — ${b.detail}` : ""}
                  </li>
                ))}
              </ul>
              {missing.length > 0 ? (
                <p className="mt-2 text-[13px] text-amber-800">
                  Points à noter : {missing.join(" · ")}
                </p>
              ) : null}
              {autonomyMeta?.size_label ? (
                <p className="mt-2 text-[12px] text-slate-400">
                  Taille du contexte : {autonomyMeta.size_label}
                </p>
              ) : null}
            </div>
          ) : (
            <p className="mt-4 text-[13.5px] text-slate-500">
              Le récapitulatif s’affiche après la première préparation du contexte.
            </p>
          )}

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void buildAndCopyContext()}
              className="rounded-xl bg-[#1e3a5f] px-4 py-2.5 text-[14px] font-semibold text-white hover:bg-[#152a45] disabled:opacity-50"
            >
              {busy ? "Préparation…" : "Copier le contexte pour ChatGPT"}
            </button>
            <a
              href="https://chatgpt.com"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-[14px] font-semibold text-slate-700 hover:bg-slate-50"
            >
              Ouvrir ChatGPT
            </a>
            <button
              type="button"
              onClick={() => {
                setStep("import");
                syncUrl({ step: "import" });
              }}
              className="rounded-xl border border-transparent px-3 py-2.5 text-[14px] font-medium text-[#1e3a5f] hover:underline"
            >
              J’ai déjà une réponse →
            </button>
          </div>

          {manualCopyOpen && clipboardText ? (
            <div className="mt-4">
              <p className="text-[13px] font-semibold text-slate-700">
                Copie manuelle
              </p>
              <textarea
                readOnly
                value={clipboardText}
                rows={8}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-[11px] text-slate-700"
                onFocus={(e) => e.currentTarget.select()}
              />
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Étape importer */}
      {step === "import" ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-[1.1rem] font-semibold text-[#1e3a5f]">
            Étape 2 — Importer la réponse
          </h2>
          <p className="mt-1 text-[14px] text-slate-600">
            Collez ici la réponse de ChatGPT
          </p>
          {missionId && selectedMission ? (
            <p className="mt-1 text-[13px] text-slate-500">
              Mission en cours : {selectedMission.card.title_fr}
            </p>
          ) : null}

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void pasteFromClipboard()}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-[13px] font-semibold text-[#1e3a5f]"
            >
              Coller depuis le presse-papiers
            </button>
            <label className="cursor-pointer rounded-lg border border-slate-200 px-3 py-1.5 text-[13px] font-semibold text-slate-700 hover:bg-slate-50">
              Importer un fichier JSON
              <input
                type="file"
                accept=".json,application/json,text/plain"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void importFromFile(f);
                  e.target.value = "";
                }}
              />
            </label>
            <button
              type="button"
              onClick={() => {
                setPasteRaw("");
                setAnalyzeResult(null);
                setCorrectionText(null);
                setModulePreview(null);
                setModulePreviewMeta({ sourcesFingerprint: null, draftHash: null });
              }}
              className="rounded-lg border border-transparent px-3 py-1.5 text-[13px] font-medium text-slate-500 hover:underline"
            >
              Effacer
            </button>
          </div>

          <textarea
            value={pasteRaw}
            onChange={(e) => setPasteRaw(e.target.value)}
            rows={14}
            placeholder="Collez la réponse de ChatGPT ici…"
            className="mt-3 w-full rounded-xl border border-slate-200 px-3 py-3 font-mono text-[12.5px] text-slate-800 outline-none focus:border-[#1e3a5f]"
            aria-label="Collez ici la réponse de ChatGPT"
          />

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void analyzePaste()}
              className="rounded-xl bg-[#1e3a5f] px-4 py-2.5 text-[14px] font-semibold text-white hover:bg-[#152a45] disabled:opacity-50"
            >
              {busy ? "Analyse…" : "Analyser la réponse"}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep("prepare");
                syncUrl({ step: "prepare" });
              }}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-[14px] font-semibold text-slate-700"
            >
              Retour à la préparation
            </button>
          </div>

          {analyzeResult && !analyzeResult.ok ? (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-[15px] font-semibold text-amber-950">
                Certaines informations doivent être corrigées avant de pouvoir
                intégrer cette réponse.
              </p>
              {analyzeResult.wrong_context?.message_fr ? (
                <p className="mt-2 whitespace-pre-wrap text-[14px] text-amber-900">
                  {analyzeResult.wrong_context.message_fr}
                </p>
              ) : null}
              {analyzeResult.issues.length > 0 ? (
                <ul className="mt-3 list-disc space-y-1 pl-5 text-[13.5px] text-amber-950">
                  {analyzeResult.issues
                    .filter((i) => i.severity === "error")
                    .slice(0, 12)
                    .map((i, idx) => (
                      <li key={`${i.path}-${idx}`}>
                        {i.message}
                        {i.path ? (
                          <span className="text-amber-700/80"> ({i.path})</span>
                        ) : null}
                      </li>
                    ))}
                </ul>
              ) : null}
              {correctionText ? (
                <button
                  type="button"
                  onClick={() => void copyCorrection()}
                  className="mt-4 rounded-xl bg-[#1e3a5f] px-4 py-2.5 text-[14px] font-semibold text-white"
                >
                  Copier les corrections pour ChatGPT
                </button>
              ) : null}
              <p className="mt-3 text-[13px] text-amber-900">
                Après correction dans ChatGPT, recollez la réponse ici — le
                chantier et la mission sont conservés.
              </p>
              <details className="mt-3">
                <summary className="cursor-pointer text-[12.5px] font-semibold text-slate-600">
                  Détails techniques
                </summary>
                <pre className="mt-2 max-h-48 overflow-auto rounded-lg bg-white/70 p-2 text-[11px] text-slate-600">
                  {JSON.stringify(
                    {
                      status: analyzeResult.status,
                      format: analyzeResult.format,
                      issues: analyzeResult.issues,
                    },
                    null,
                    2,
                  )}
                </pre>
              </details>
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Étape vérifier */}
      {step === "verify" && analyzeResult?.ok ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-[1.1rem] font-semibold text-[#1e3a5f]">
            Étape 3 — Prévisualisation
          </h2>
          <p className="mt-1 text-[14px] text-slate-600">
            Aucune écriture tant que vous n’avez pas validé explicitement.
          </p>

          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5">
              <dt className="text-[11px] font-semibold uppercase text-slate-400">
                Document détecté
              </dt>
              <dd className="text-[14px] font-medium text-slate-800">
                {analyzeResult.summary.document_label_fr}
              </dd>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5">
              <dt className="text-[11px] font-semibold uppercase text-slate-400">
                Mode
              </dt>
              <dd className="text-[14px] font-medium text-slate-800">
                {analyzeResult.interaction_mode === "CREATE"
                  ? "Création (brouillon)"
                  : analyzeResult.interaction_mode === "MODIFY"
                    ? "Modification"
                    : "À confirmer"}
              </dd>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5">
              <dt className="text-[11px] font-semibold uppercase text-slate-400">
                Chantier
              </dt>
              <dd className="text-[14px] font-medium text-slate-800">
                {p.name}
              </dd>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5">
              <dt className="text-[11px] font-semibold uppercase text-slate-400">
                Client
              </dt>
              <dd className="text-[14px] font-medium text-slate-800">
                {analyzeResult.summary.client_label ?? p.clientLabel ?? "—"}
              </dd>
            </div>
            {analyzeResult.summary.line_count != null ? (
              <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5">
                <dt className="text-[11px] font-semibold uppercase text-slate-400">
                  Prestations
                </dt>
                <dd className="text-[14px] font-medium text-slate-800">
                  {analyzeResult.summary.line_count}
                </dd>
              </div>
            ) : null}
          </dl>

          {analyzeResult.status === "CROSS_MODULE_REDIRECT" &&
          analyzeResult.cross_module ? (
            <p className="mt-4 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-[14px] text-sky-950">
              {analyzeResult.cross_module.message_fr}
            </p>
          ) : null}

          {analyzeResult.status === "DUPLICATE" && analyzeResult.duplicate ? (
            <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[14px] text-amber-950">
              {analyzeResult.duplicate.message_fr}
              {!analyzeResult.duplicate.certain
                ? " (contrôle runtime — non garanti après redémarrage serveur.)"
                : null}
            </p>
          ) : null}

          {analyzeResult.summary.warnings.length > 0 ? (
            <div className="mt-4">
              <p className="text-[13px] font-semibold text-slate-700">
                Avertissements
              </p>
              <ul className="mt-1 list-disc pl-5 text-[13.5px] text-slate-600">
                {analyzeResult.summary.warnings.slice(0, 10).map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {analyzeResult.summary.missing_information.length > 0 ? (
            <div className="mt-3">
              <p className="text-[13px] font-semibold text-amber-900">
                Informations à confirmer
              </p>
              <ul className="mt-1 list-disc pl-5 text-[13.5px] text-amber-900">
                {analyzeResult.summary.missing_information.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {analyzeResult.summary.impacts.length > 0 ? (
            <div className="mt-3">
              <p className="text-[13px] font-semibold text-slate-700">
                Conséquences possibles
              </p>
              <ul className="mt-1 list-disc pl-5 text-[13.5px] text-slate-600">
                {analyzeResult.summary.impacts.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {analyzeResult.summary.added_count != null ||
          analyzeResult.summary.modified_count != null ||
          analyzeResult.summary.deleted_count != null ? (
            <div className="mt-4 flex flex-wrap gap-2 text-[13px]">
              {analyzeResult.summary.added_count != null ? (
                <span className="rounded-md bg-emerald-50 px-2 py-1 font-semibold text-emerald-800">
                  Créations : {analyzeResult.summary.added_count}
                </span>
              ) : null}
              {analyzeResult.summary.modified_count != null ? (
                <span className="rounded-md bg-sky-50 px-2 py-1 font-semibold text-sky-800">
                  Modifications : {analyzeResult.summary.modified_count}
                </span>
              ) : null}
              {analyzeResult.summary.deleted_count != null ? (
                <span className="rounded-md bg-red-50 px-2 py-1 font-semibold text-red-800">
                  Suppressions : {analyzeResult.summary.deleted_count}
                </span>
              ) : null}
            </div>
          ) : null}

          {modulePreview ? (
            <details className="mt-4" open>
              <summary className="cursor-pointer text-[13px] font-semibold text-slate-700">
                Détail de prévisualisation module
              </summary>
              <pre className="mt-2 max-h-64 overflow-auto rounded-lg border border-slate-100 bg-slate-50 p-3 text-[11px] text-slate-600">
                {JSON.stringify(modulePreview, null, 2)}
              </pre>
            </details>
          ) : null}

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={commitBusy}
              onClick={() => void runModulePreviewAndMaybeCommit("preview")}
              className="rounded-xl border border-[#1e3a5f] px-4 py-2.5 text-[14px] font-semibold text-[#1e3a5f] hover:bg-[#1e3a5f]/5 disabled:opacity-50"
            >
              {commitBusy ? "…" : "Prévisualisation détaillée"}
            </button>
            <button
              type="button"
              disabled={commitBusy || analyzeResult.status === "DUPLICATE"}
              onClick={() => void runModulePreviewAndMaybeCommit("commit")}
              className="rounded-xl bg-[#1e3a5f] px-4 py-2.5 text-[14px] font-semibold text-white hover:bg-[#152a45] disabled:opacity-50"
            >
              {analyzeResult.interaction_mode === "CREATE"
                ? "Créer le brouillon"
                : "Appliquer les modifications"}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep("import");
                syncUrl({ step: "import" });
              }}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-[14px] font-semibold text-slate-700"
            >
              Retour à la correction
            </button>
            <button
              type="button"
              onClick={() => {
                setAnalyzeResult(null);
                setModulePreview(null);
                setModulePreviewMeta({ sourcesFingerprint: null, draftHash: null });
                setPasteRaw("");
                setStep("prepare");
                syncUrl({ step: "prepare" });
              }}
              className="rounded-xl border border-transparent px-3 py-2.5 text-[14px] font-medium text-slate-500 hover:underline"
            >
              Annuler
            </button>
          </div>
          <p className="mt-3 text-[12.5px] text-slate-500">
            Créer un brouillon n’accepte pas le devis auprès du client. Les droits
            et versions sont recontrôlés côté serveur à la validation.
          </p>

          <details
            className="mt-4"
            open={showTechDetails}
            onToggle={(e) =>
              setShowTechDetails((e.target as HTMLDetailsElement).open)
            }
          >
            <summary className="cursor-pointer text-[12.5px] font-semibold text-slate-500">
              Détails techniques
            </summary>
            <pre className="mt-2 max-h-40 overflow-auto rounded-lg bg-slate-50 p-2 text-[11px] text-slate-500">
              {JSON.stringify(
                {
                  status: analyzeResult.status,
                  format: analyzeResult.format,
                  fingerprint: analyzeResult.content_fingerprint,
                  binding: analyzeResult.summary.binding_note,
                },
                null,
                2,
              )}
            </pre>
          </details>
        </section>
      ) : null}

      {/* Historique */}
      {step === "history" ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[1.1rem] font-semibold text-[#1e3a5f]">
              Historique
            </h2>
            <button
              type="button"
              disabled={busy}
              onClick={() => void loadHistory()}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-[13px] font-semibold text-slate-700"
            >
              Actualiser
            </button>
          </div>
          {historyNote ? (
            <p className="mt-2 text-[13px] text-slate-500">{historyNote}</p>
          ) : null}
          {history === null ? (
            <p className="mt-4 text-[14px] text-slate-500">Chargement…</p>
          ) : history.length === 0 ? (
            <p className="mt-4 text-[14px] text-slate-600">
              Aucun échange enregistré pour ce chantier pour le moment.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {history.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-start justify-between gap-3 py-3"
                >
                  <div>
                    <p className="text-[14px] font-semibold text-slate-800">
                      {item.missionLabel}
                    </p>
                    <p className="text-[13px] text-slate-500">
                      {new Date(item.date).toLocaleString("fr-FR")} ·{" "}
                      {item.documentLabel} · {item.result}
                    </p>
                    <p className="text-[13px] text-slate-600">
                      {item.appliedSummary}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {item.href ? (
                      <Link
                        href={item.href}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 text-[12.5px] font-semibold text-[#1e3a5f]"
                      >
                        Ouvrir le document
                      </Link>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => {
                        setStep("prepare");
                        syncUrl({ step: "prepare" });
                        showToast(
                          "Contexte à régénérer depuis les données actuelles du chantier",
                        );
                      }}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-[12.5px] font-semibold text-slate-700"
                    >
                      Reprendre cette étude
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </div>
  );
}
