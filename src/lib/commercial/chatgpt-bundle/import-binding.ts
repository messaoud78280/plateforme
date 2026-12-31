/**
 * Phase 9.2 — résolution de chantier pour import ChatGPT.
 * Aucune réutilisation silencieuse par titre, ville, nom ou adresse.
 */
import { prisma } from "@/lib/prisma";
import { mapChantierToProjectStatus } from "@/lib/chantier-lifecycle";
import { ensureChantierFolders } from "@/lib/chantier-dossier/folders";
import {
  canConfirmImportAttach,
  evaluateImportAttachIntegrity,
  type ImportAttachDecision,
  type IntegrityReport,
} from "@/lib/chantier/business-integrity";
import { clientDisplayName } from "@/lib/commercial/chatgpt-bundle/notes";
import type { BeworkQuoteBundleV1 } from "@/lib/commercial/chatgpt-bundle/types";

export type QuoteImportIntent =
  | "CREATE_NEW_PROJECT"
  | "MODIFY_EXISTING_PROJECT"
  | "ADD_LOT"
  | "MODIFY_DOCUMENT";

export type QuoteImportBindingSelection = {
  importSite: boolean;
  projectId: string | null;
  importIntent?: QuoteImportIntent | null;
  confirmIncompatibleAttach?: boolean;
  incompatibleAttachJustification?: string | null;
};

export class QuoteImportBindingError extends Error {
  readonly code: string;
  readonly status: number;
  readonly decision: ImportAttachDecision | null;
  readonly preview: {
    differences: IntegrityReport["findings"];
    recommendedActions: ImportAttachDecision["recommendedActions"];
  } | null;

  constructor(input: {
    message: string;
    code: string;
    status?: number;
    decision?: ImportAttachDecision | null;
  }) {
    super(input.message);
    this.name = "QuoteImportBindingError";
    this.code = input.code;
    this.status = input.status ?? 409;
    this.decision = input.decision ?? null;
    this.preview = input.decision
      ? {
          differences: input.decision.report.findings,
          recommendedActions: input.decision.recommendedActions,
        }
      : null;
  }
}

export function resolveQuoteImportIntent(
  selection: QuoteImportBindingSelection,
): QuoteImportIntent {
  if (selection.importIntent) return selection.importIntent;
  if (selection.projectId?.trim()) return "MODIFY_EXISTING_PROJECT";
  return "CREATE_NEW_PROJECT";
}

export function assertImportIntentBinding(
  selection: QuoteImportBindingSelection,
): void {
  const intent = resolveQuoteImportIntent(selection);
  const explicitId = selection.projectId?.trim() || null;
  if (
    (intent === "MODIFY_EXISTING_PROJECT" ||
      intent === "ADD_LOT" ||
      intent === "MODIFY_DOCUMENT") &&
    !explicitId
  ) {
    throw new QuoteImportBindingError({
      message:
        "Une modification ou un ajout de lot nécessite un identifiant de chantier explicite. Une création doit être demandée comme telle.",
      code: "PROJECT_ID_REQUIRED",
      status: 422,
    });
  }
}

function siteAddressLabel(bundle: BeworkQuoteBundleV1): string | null {
  const addr = bundle.site.sameAsClientAddress
    ? bundle.client.address
    : bundle.site.address ?? bundle.client.address;
  return (
    [addr.line1, [addr.postalCode, addr.city].filter(Boolean).join(" ")]
      .filter(Boolean)
      .join(", ") || null
  );
}

function incomingTitle(bundle: BeworkQuoteBundleV1): string | null {
  return (
    bundle.site.name?.trim() ||
    bundle.site.projectType?.trim() ||
    bundle.quote.title?.trim() ||
    null
  );
}

export async function loadProjectAttachTarget(opts: {
  orgId: string;
  projectId: string;
}): Promise<{
  id: string;
  organizationId: string | null;
  title: string;
  siteAddress: string | null;
  siteCity: string | null;
  clientExternalOrgId: string | null;
  commercialClientName: string | null;
  clientId: string;
} | null> {
  const project = await prisma.project.findFirst({
    where: { id: opts.projectId, organizationId: opts.orgId },
    select: {
      id: true,
      organizationId: true,
      title: true,
      siteAddress: true,
      siteCity: true,
      clientExternalOrgId: true,
      clientId: true,
      clientExternalOrg: { select: { name: true, tradeName: true } },
    },
  });
  if (!project) return null;
  return {
    id: project.id,
    organizationId: project.organizationId,
    title: project.title,
    siteAddress: project.siteAddress,
    siteCity: project.siteCity,
    clientExternalOrgId: project.clientExternalOrgId,
    commercialClientName:
      project.clientExternalOrg?.tradeName?.trim() ||
      project.clientExternalOrg?.name?.trim() ||
      null,
    clientId: project.clientId,
  };
}

export async function evaluateQuoteBundleAttach(opts: {
  orgId: string;
  projectId: string;
  bundle: BeworkQuoteBundleV1;
  incomingClientExternalOrgId?: string | null;
}): Promise<ImportAttachDecision> {
  const target = await loadProjectAttachTarget({
    orgId: opts.orgId,
    projectId: opts.projectId,
  });
  if (!target) {
    throw new QuoteImportBindingError({
      message: "Chantier introuvable dans votre organisation.",
      code: "PROJECT_NOT_FOUND",
      status: 404,
    });
  }
  return evaluateImportAttachIntegrity({
    sessionOrganizationId: opts.orgId,
    target: {
      organizationId: target.organizationId,
      sessionOrganizationId: opts.orgId,
      projectId: target.id,
      clientExternalOrgId: target.clientExternalOrgId,
      commercialClientName: target.commercialClientName,
      siteAddress: target.siteAddress,
      siteCity: target.siteCity,
      projectTitle: target.title,
    },
    incoming: {
      clientExternalOrgId: opts.incomingClientExternalOrgId ?? null,
      clientName: clientDisplayName(opts.bundle),
      siteAddress: siteAddressLabel(opts.bundle),
      title: incomingTitle(opts.bundle),
    },
  });
}

async function logImportBinding(opts: {
  actorUserId: string;
  projectId: string | null;
  clientUserId: string;
  intent: QuoteImportIntent;
  created: boolean;
  confirmedIncompatible: boolean;
  justification: string | null;
  beforeProjectId: string | null;
}): Promise<void> {
  try {
    await prisma.activity.create({
      data: {
        type: "CHATGPT_QUOTE_IMPORT_BINDING",
        title: opts.created
          ? "Import ChatGPT — nouveau chantier"
          : "Import ChatGPT — rattachement chantier",
        detail: opts.confirmedIncompatible
          ? `Incompatibilité confirmée : ${opts.justification}`
          : `Intention ${opts.intent}`,
        clientId: opts.clientUserId,
        projectId: opts.projectId,
        metadata: {
          actorUserId: opts.actorUserId,
          intent: opts.intent,
          created: opts.created,
          confirmedIncompatible: opts.confirmedIncompatible,
          justification: opts.justification,
          beforeProjectId: opts.beforeProjectId,
          afterProjectId: opts.projectId,
          origin: "bework_quote_bundle_v1",
        },
      },
    });
  } catch {
    // Journalisation additive : l’échec du journal ne doit pas masquer le contrôle métier.
  }
}

async function createProjectFromBundle(opts: {
  orgId: string;
  actorUserId: string;
  bundle: BeworkQuoteBundleV1;
  clientExternalOrgId?: string | null;
}): Promise<string | null> {
  const title = incomingTitle(opts.bundle);
  const addr = bundleSiteParts(opts.bundle);
  if (!title && !addr.city && !addr.label) return null;

  const org = await prisma.organization.findFirst({
    where: { id: opts.orgId },
    select: { ownerUserId: true },
  });
  const clientUserId = org?.ownerUserId ?? opts.actorUserId;
  const projectTitle = title || `Chantier ${addr.city || "import ChatGPT"}`;

  const project = await prisma.project.create({
    data: {
      title: projectTitle,
      clientId: clientUserId,
      organizationId: opts.orgId,
      clientExternalOrgId: opts.clientExternalOrgId ?? null,
      siteAddress: addr.label,
      siteCity: addr.city,
      chantierStatus: "ETUDE",
      status: mapChantierToProjectStatus("ETUDE"),
      description: "Créé depuis import ChatGPT (bework_quote_bundle_v1).",
    },
    select: { id: true, clientId: true },
  });
  await ensureChantierFolders(project.id).catch(() => null);
  await logImportBinding({
    actorUserId: opts.actorUserId,
    projectId: project.id,
    clientUserId: project.clientId,
    intent: "CREATE_NEW_PROJECT",
    created: true,
    confirmedIncompatible: false,
    justification: null,
    beforeProjectId: null,
  });
  return project.id;
}

function bundleSiteParts(bundle: BeworkQuoteBundleV1): {
  city: string | null;
  label: string | null;
} {
  const addr = bundle.site.sameAsClientAddress
    ? bundle.client.address
    : bundle.site.address ?? bundle.client.address;
  const label =
    [addr.line1, [addr.postalCode, addr.city].filter(Boolean).join(" ")]
      .filter(Boolean)
      .join(", ") || null;
  return { city: addr.city, label };
}

/**
 * Création = nouveau projectId.
 * Modification / ajout de lot = projectId explicite + organisation + cohérence.
 */
export async function resolveQuoteImportProjectId(opts: {
  orgId: string;
  actorUserId: string;
  bundle: BeworkQuoteBundleV1;
  selection: QuoteImportBindingSelection;
  incomingClientExternalOrgId?: string | null;
}): Promise<string | null> {
  if (!opts.selection.importSite) return null;

  assertImportIntentBinding(opts.selection);
  const intent = resolveQuoteImportIntent(opts.selection);
  const explicitId = opts.selection.projectId?.trim() || null;

  if (intent === "CREATE_NEW_PROJECT") {
    return createProjectFromBundle({
      orgId: opts.orgId,
      actorUserId: opts.actorUserId,
      bundle: opts.bundle,
      clientExternalOrgId: opts.incomingClientExternalOrgId ?? null,
    });
  }

  if (!explicitId) {
    throw new QuoteImportBindingError({
      message:
        "Une modification de chantier nécessite un identifiant de chantier explicite.",
      code: "PROJECT_ID_REQUIRED",
      status: 422,
    });
  }

  const target = await loadProjectAttachTarget({
    orgId: opts.orgId,
    projectId: explicitId,
  });
  if (!target) {
    throw new QuoteImportBindingError({
      message: "Chantier introuvable dans votre organisation.",
      code: "PROJECT_NOT_FOUND",
      status: 404,
    });
  }

  const decision = await evaluateQuoteBundleAttach({
    orgId: opts.orgId,
    projectId: explicitId,
    bundle: opts.bundle,
    incomingClientExternalOrgId: opts.incomingClientExternalOrgId,
  });
  const allowed = canConfirmImportAttach({
    decision,
    confirmIncompatibleAttach: opts.selection.confirmIncompatibleAttach,
    justification: opts.selection.incompatibleAttachJustification,
  });
  if (!allowed.ok) {
    throw new QuoteImportBindingError({
      message: allowed.message,
      code: allowed.code,
      status: allowed.code === "ORGANIZATION_MISMATCH" ? 403 : 409,
      decision,
    });
  }

  await logImportBinding({
    actorUserId: opts.actorUserId,
    projectId: explicitId,
    clientUserId: target.clientId,
    intent,
    created: false,
    confirmedIncompatible: Boolean(opts.selection.confirmIncompatibleAttach),
    justification: opts.selection.incompatibleAttachJustification?.trim() || null,
    beforeProjectId: explicitId,
  });
  return explicitId;
}
