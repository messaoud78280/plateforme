import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ChatgptHubWorkspace } from "@/components/chatgpt-hub/ChatgptHubWorkspace";
import { FIXTURE_PROJECT_A } from "@/lib/bework-context/autonomy/fixtures-phase81";
import { buildFixtureVrdHubSnapshot } from "@/lib/chatgpt-hub/build-fixture-snapshot";

export const dynamic = "force-dynamic";

/**
 * Recette visuelle Phase 8.3 — développement local uniquement.
 * Réutilise le composant réel ChatgptHubWorkspace + fixtures VRD Phase 8.1.
 * Aucune écriture DB / production.
 */
export default async function RecettePhase83Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const sp = await searchParams;
  const pick = (key: string): string | null => {
    const v = sp[key];
    if (typeof v === "string" && v.trim()) return v.trim();
    if (Array.isArray(v) && typeof v[0] === "string" && v[0].trim()) {
      return v[0].trim();
    }
    return null;
  };

  const snapshot = buildFixtureVrdHubSnapshot();

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white px-3 py-5 sm:px-6">
      <div className="mx-auto mb-4 max-w-5xl rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13.5px] text-amber-950">
        <p className="font-semibold">Recette visuelle Phase 8.3</p>
        <p className="mt-1">
          Composant réel « Travailler avec ChatGPT » · chantier fictif{" "}
          <span className="font-medium">{FIXTURE_PROJECT_A.title}</span> ·
          analyse via routeur 8.2 · écriture désactivée.
        </p>
        <p className="mt-1 text-amber-900/80">
          Pour tester les erreurs : collez le contenu de{" "}
          <code className="text-[12px]">
            docs/phase-8-2-exemple-json-errone-quote.json
          </code>
          . Pour un devis valide :{" "}
          <code className="text-[12px]">
            docs/phase-8-1-reponse-chatgpt-vrd-quote.json
          </code>
          .
        </p>
      </div>
      <Suspense
        fallback={
          <div className="mx-auto max-w-5xl rounded-2xl border border-slate-200 bg-white p-8 text-slate-600">
            Chargement du hub…
          </div>
        }
      >
        <ChatgptHubWorkspace
          projectId={FIXTURE_PROJECT_A.id}
          recetteMode
          hubPath="/recette/phase-8-3"
          initialSnapshot={snapshot}
          initialMission={pick("mission")}
          initialVisitId={pick("visitId") ?? snapshot.ids.latestVisitId}
          initialStudyId={pick("studyId") ?? snapshot.ids.latestStudyId}
          initialEntityId={pick("entityId")}
          initialSection={pick("section")}
          initialStep={pick("step")}
        />
      </Suspense>
    </div>
  );
}
