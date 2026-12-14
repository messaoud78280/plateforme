import { Suspense } from "react";
import { getServerSession } from "next-auth";
import { redirect, notFound } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { canAccessChantierProject } from "@/lib/chantier-dossier/access";
import { ChatgptHubWorkspace } from "@/components/chatgpt-hub/ChatgptHubWorkspace";

export const dynamic = "force-dynamic";

export default async function ProjetChatgptHubPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getServerSession(authOptions);
  const { id } = await params;
  const sp = await searchParams;

  if (!session?.user?.id) {
    redirect(`/connexion?callbackUrl=/dashboard/projets/${id}/chatgpt`);
  }

  const access = await canAccessChantierProject(session.user, id);
  if (!access.ok) {
    notFound();
  }

  const pick = (key: string): string | null => {
    const v = sp[key];
    if (typeof v === "string" && v.trim()) return v.trim();
    if (Array.isArray(v) && typeof v[0] === "string" && v[0].trim()) {
      return v[0].trim();
    }
    return null;
  };

  return (
    <div className="min-h-[70vh] bg-gradient-to-b from-slate-50 to-white px-3 py-5 sm:px-6">
      <Suspense
        fallback={
          <div className="mx-auto max-w-5xl rounded-2xl border border-slate-200 bg-white p-8 text-slate-600">
            Chargement…
          </div>
        }
      >
        <ChatgptHubWorkspace
          projectId={id}
          initialMission={pick("mission")}
          initialVisitId={pick("visitId")}
          initialStudyId={pick("studyId")}
          initialEntityId={pick("entityId")}
          initialSection={pick("section")}
          initialStep={pick("step")}
        />
      </Suspense>
    </div>
  );
}
