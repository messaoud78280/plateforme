/**
 * Charge la carte d’identité chantier — lecture seule, org + projectId vérifiés.
 */
import { prisma } from "@/lib/prisma";
import { resolveCommercialClient } from "@/lib/chantier/commercial-client";
import { buildProjectPresentation } from "@/lib/chantier/party-labels";
import { projectSignatureRef } from "@/lib/chantier/craft-signature";
import {
  resolveProjectVisit,
  resolveProjectQuote,
  suggestOrphanVisitsForProject,
  type PreparationQuote,
} from "@/lib/chantier/preparation-inputs";
import {
  buildProjectIdentityCard,
  type OrphanVisitSuggestionDto,
  type ProjectIdentityCard,
} from "@/lib/chantier/project-identity";
import { diagnoseProjectIdentityCoherence } from "@/lib/chantier/project-identity-coherence";
import { chantierStatusDisplayLabel } from "@/lib/chantier/cockpit-ops";

export type { OrphanVisitSuggestionDto };

function clientNameFromSnapshot(json: unknown): string | null {
  if (!json || typeof json !== "object") return null;
  const o = json as Record<string, unknown>;
  const name =
    (typeof o.name === "string" && o.name.trim()) ||
    (typeof o.company === "string" && o.company.trim()) ||
    (typeof o.displayName === "string" && o.displayName.trim()) ||
    null;
  return name || null;
}

export async function loadProjectIdentityCard(input: {
  organizationId: string;
  projectId: string;
}): Promise<ProjectIdentityCard | null> {
  const project = await prisma.project.findFirst({
    where: {
      id: input.projectId,
      organizationId: input.organizationId,
    },
    select: {
      id: true,
      title: true,
      description: true,
      status: true,
      chantierStatus: true,
      siteAddress: true,
      siteCity: true,
      internalManager: true,
      signedQuoteAmount: true,
      organizationId: true,
      clientId: true,
      clientExternalOrgId: true,
      client: {
        select: {
          id: true,
          name: true,
          company: true,
          email: true,
          phone: true,
          personType: true,
          role: true,
          accessStatus: true,
        },
      },
      clientExternalOrg: {
        select: { id: true, name: true, tradeName: true, type: true },
      },
      assignedTo: { select: { id: true, name: true } },
      organization: { select: { name: true } },
    },
  });
  if (!project) return null;

  const [scopes, visitsRaw, quotesRaw, studies, plans, followUp] =
    await Promise.all([
    prisma.projectScope.findMany({
      where: { projectId: project.id },
      select: {
        id: true,
        code: true,
        name: true,
        referenceStudyId: true,
        referenceQuoteId: true,
        referenceSchedulePlanId: true,
      },
      take: 40,
    }),
    prisma.siteVisit.findMany({
      where: {
        organizationId: input.organizationId,
        OR: [
          { projectId: project.id },
          { projectId: null },
        ],
      },
      select: {
        id: true,
        status: true,
        projectId: true,
        commercialQuoteId: true,
        siteAddress: true,
        subject: true,
        clientNeed: true,
        clientName: true,
        clientExternalOrgId: true,
        organizationId: true,
        contactName: true,
        contactPhone: true,
        scheduledAt: true,
        updatedAt: true,
      },
      orderBy: { updatedAt: "desc" },
      take: 80,
    }),
    prisma.commercialQuote.findMany({
      where: {
        organizationId: input.organizationId,
        projectId: project.id,
      },
      select: {
        id: true,
        status: true,
        isDemonstration: true,
        projectId: true,
        sourcePrepStudyId: true,
        subject: true,
        clientExternalOrgId: true,
        clientSnapshotJson: true,
        siteAddressSnapshot: true,
        validityDate: true,
        acceptedAt: true,
        paymentTerms: true,
        totalSellHt: true,
        totalTtc: true,
      },
      take: 40,
    }),
    prisma.prepStudy.findMany({
      where: {
        organizationId: input.organizationId,
        projectId: project.id,
      },
      select: {
        id: true,
        scopeId: true,
        title: true,
        version: true,
        dossierStatus: true,
        sourcesJson: true,
      },
      take: 20,
    }),
    prisma.prepSchedulePlan.findMany({
      where: {
        organizationId: input.organizationId,
        projectId: project.id,
      },
      select: {
        id: true,
        studyId: true,
        scopeId: true,
        status: true,
        revisionKind: true,
        revisionNumber: true,
        studyVersionAtGeneration: true,
      },
      take: 20,
    }),
    prisma.followUpSheet.findFirst({
      where: { projectId: project.id, NOT: { status: "AVENANT" } },
      select: {
        id: true,
        title: true,
        clientName: true,
        prepSchedulePlanId: true,
      },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  const visits = visitsRaw.map((v) => ({
    id: v.id,
    status: v.status,
    projectId: v.projectId,
    commercialQuoteId: v.commercialQuoteId,
    siteAddress: v.siteAddress,
    subject: v.subject,
    clientNeed: v.clientNeed,
    organizationId: v.organizationId,
    clientName: v.clientName,
  }));

  const quotes: PreparationQuote[] = quotesRaw.map((q) => ({
    id: q.id,
    status: q.status,
    isDemonstration: q.isDemonstration,
    projectId: q.projectId,
    sourcePrepStudyId: q.sourcePrepStudyId,
    subject: q.subject,
  }));

  const scopeLikes = scopes.map((s) => ({
    id: s.id,
    referenceStudyId: s.referenceStudyId,
    referenceQuoteId: s.referenceQuoteId,
    referenceSchedulePlanId: s.referenceSchedulePlanId,
    code: s.code,
    name: s.name,
  }));

  const visitResolved = resolveProjectVisit({
    projectId: project.id,
    siteAddress: project.siteAddress,
    siteCity: project.siteCity,
    title: project.title,
    quotes,
    visits,
  });
  const quoteResolved = resolveProjectQuote({ quotes, scopes: scopeLikes });
  const ambiguousQuotes =
    !quoteResolved &&
    quotes.filter((q) => q.status !== "CANCELLED").length > 1;

  // Option B : seule la FK Project.clientExternalOrgId fait foi.
  // ProjectChannel / User.company INTERNAL ne deviennent jamais le client commercial.
  const commercialOrg = project.clientExternalOrg ?? null;

  const presentation = buildProjectPresentation({
    title: project.title,
    chantierStatusLabel: chantierStatusDisplayLabel(project.chantierStatus),
    client: project.client,
    assignedTo: project.assignedTo,
    internalManager: project.internalManager,
    hostOrganizationName: project.organization?.name ?? null,
    clientExternalOrg: commercialOrg,
    clientOrganizationName: null,
  });

  const linkedVisitCount = visits.filter((v) => v.projectId === project.id).length;
  const visitFull = visitResolved
    ? visitsRaw.find((v) => v.id === visitResolved.id) ?? null
    : null;

  const quoteFull = quoteResolved
    ? quotesRaw.find((q) => q.id === quoteResolved.id) ?? null
    : null;

  const commercialResolved = resolveCommercialClient({
    clientExternalOrg: commercialOrg,
    portalUser: project.client,
    hostOrganizationName: project.organization?.name ?? null,
    quoteSuggestions: quotesRaw.map((q) => ({
      id: q.id,
      clientExternalOrgId: q.clientExternalOrgId,
      clientNameSnapshot: clientNameFromSnapshot(q.clientSnapshotJson),
      status: q.status,
    })),
    visitSuggestions: visitsRaw
      .filter((v) => v.projectId === project.id || v.projectId == null)
      .map((v) => ({
        id: v.id,
        clientName: v.clientName,
      })),
  });

  const suggestions = suggestOrphanVisitsForProject({
    projectId: project.id,
    organizationId: project.organizationId,
    siteAddress: project.siteAddress,
    siteCity: project.siteCity,
    title: project.title,
    projectClientLabel: presentation.clientLabel,
    quotes,
    visits,
  });

  const study =
    studies.find((s) =>
      scopes.some((sc) => sc.referenceStudyId === s.id),
    ) ??
    studies[0] ??
    null;

  const plan =
    plans.find((p) =>
      scopes.some((sc) => sc.referenceSchedulePlanId === p.id),
    ) ??
    plans.find((p) => p.revisionKind === "CURRENT" || p.status === "CURRENT") ??
    plans[0] ??
    null;

  const followUpPlanIsCurrent =
    followUp?.prepSchedulePlanId && plan
      ? followUp.prepSchedulePlanId === plan.id
      : followUp?.prepSchedulePlanId
        ? false
        : null;

  const issues = diagnoseProjectIdentityCoherence({
    projectId: project.id,
    clientLabel: presentation.clientLabel,
    responsibleLabel: presentation.responsibleLabel,
    siteAddress: project.siteAddress,
    siteCity: project.siteCity,
    projectTitle: project.title,
    visit: visitFull
      ? {
          id: visitFull.id,
          clientName: visitFull.clientName,
          siteAddress: visitFull.siteAddress,
          projectId: visitFull.projectId,
        }
      : null,
    linkedVisitCount,
    orphanSuggestionsCount: suggestions.length,
    quote: quoteFull
      ? {
          id: quoteFull.id,
          status: quoteFull.status,
          clientNameSnapshot: clientNameFromSnapshot(quoteFull.clientSnapshotJson),
          siteAddressSnapshot: quoteFull.siteAddressSnapshot,
          validUntil: quoteFull.validityDate?.toISOString() ?? null,
          projectId: quoteFull.projectId,
        }
      : null,
    ambiguousQuotes,
    followUp: followUp
      ? {
          id: followUp.id,
          title: followUp.title,
          prepSchedulePlanId: followUp.prepSchedulePlanId,
          clientName: followUp.clientName,
        }
      : null,
    followUpPlanIsCurrent,
    studyVersion: study?.version ?? null,
    planStudyVersionAtGeneration: plan?.studyVersionAtGeneration ?? null,
  });

  return buildProjectIdentityCard({
    project: {
      id: project.id,
      title: project.title,
      description: project.description,
      status: project.status,
      chantierStatus: project.chantierStatus,
      siteAddress: project.siteAddress,
      siteCity: project.siteCity,
      internalManager: project.internalManager,
      signedQuoteAmount:
        project.signedQuoteAmount != null
          ? Number(project.signedQuoteAmount)
          : null,
      organizationId: project.organizationId,
      clientId: project.clientId,
    },
    displayTitle: presentation.displayTitle,
    readableRef: projectSignatureRef(project.id),
    clientUser: project.client,
    clientExternalOrg: commercialOrg
      ? {
          id: commercialOrg.id,
          name: commercialOrg.name,
          tradeName: commercialOrg.tradeName,
        }
      : null,
    assignedTo: project.assignedTo,
    scopes: scopes.map((s) => ({
      id: s.id,
      code: s.code,
      name: s.name,
    })),
    crafts: scopes
      .map((s) => s.name || s.code)
      .filter((x): x is string => Boolean(x)),
    visit: visitFull
      ? {
          id: visitFull.id,
          subject: visitFull.subject,
          clientName: visitFull.clientName,
          siteAddress: visitFull.siteAddress,
          contactName: visitFull.contactName,
          contactPhone: visitFull.contactPhone,
          status: visitFull.status,
        }
      : null,
    orphanVisitCount: suggestions.length,
    linkedVisitCount,
    study: study
      ? { id: study.id, version: study.version, title: study.title }
      : null,
    quote: quoteFull
      ? {
          id: quoteFull.id,
          status: quoteFull.status,
          subject: quoteFull.subject,
          totalHt:
            quoteFull.totalSellHt != null ? Number(quoteFull.totalSellHt) : null,
          totalTtc:
            quoteFull.totalTtc != null ? Number(quoteFull.totalTtc) : null,
          validUntil: quoteFull.validityDate?.toISOString() ?? null,
          acceptedAt: quoteFull.acceptedAt?.toISOString() ?? null,
          clientNameSnapshot: clientNameFromSnapshot(quoteFull.clientSnapshotJson),
          siteAddressSnapshot: quoteFull.siteAddressSnapshot,
          paymentTerms: quoteFull.paymentTerms,
          clientExternalOrgId: quoteFull.clientExternalOrgId,
        }
      : null,
    ambiguousQuotes,
    plan: plan
      ? {
          id: plan.id,
          revision: plan.revisionNumber,
          status: plan.status,
        }
      : null,
    followUp: followUp
      ? {
          id: followUp.id,
          title: followUp.title,
          clientName: followUp.clientName,
          prepSchedulePlanId: followUp.prepSchedulePlanId,
        }
      : null,
    followUpPlanIsCurrent,
    issues,
    commercialClientSuggestions: commercialResolved.suggestions,
  });
}

export async function listOrphanVisitSuggestions(input: {
  organizationId: string;
  projectId: string;
}): Promise<OrphanVisitSuggestionDto[]> {
  const project = await prisma.project.findFirst({
    where: { id: input.projectId, organizationId: input.organizationId },
    select: {
      id: true,
      title: true,
      siteAddress: true,
      siteCity: true,
      organizationId: true,
      clientExternalOrg: { select: { name: true, tradeName: true } },
    },
  });
  if (!project) return [];

  const [visitsRaw, quotesRaw] = await Promise.all([
    prisma.siteVisit.findMany({
      where: { organizationId: input.organizationId, projectId: null },
      select: {
        id: true,
        status: true,
        projectId: true,
        commercialQuoteId: true,
        siteAddress: true,
        subject: true,
        clientNeed: true,
        clientName: true,
        organizationId: true,
        scheduledAt: true,
      },
      take: 80,
      orderBy: { updatedAt: "desc" },
    }),
    prisma.commercialQuote.findMany({
      where: { organizationId: input.organizationId, projectId: project.id },
      select: {
        id: true,
        status: true,
        isDemonstration: true,
        projectId: true,
        sourcePrepStudyId: true,
        subject: true,
      },
      take: 40,
    }),
  ]);

  const visits = visitsRaw.map((v) => ({
    id: v.id,
    status: v.status,
    projectId: v.projectId,
    commercialQuoteId: v.commercialQuoteId,
    siteAddress: v.siteAddress,
    subject: v.subject,
    clientNeed: v.clientNeed,
    organizationId: v.organizationId,
    clientName: v.clientName,
  }));
  const quotes: PreparationQuote[] = quotesRaw.map((q) => ({
    id: q.id,
    status: q.status,
    isDemonstration: q.isDemonstration,
    projectId: q.projectId,
    sourcePrepStudyId: q.sourcePrepStudyId,
    subject: q.subject,
  }));

  const suggested = suggestOrphanVisitsForProject({
    projectId: project.id,
    organizationId: project.organizationId,
    siteAddress: project.siteAddress,
    siteCity: project.siteCity,
    title: project.title,
    projectClientLabel:
      project.clientExternalOrg?.tradeName ||
      project.clientExternalOrg?.name ||
      null,
    quotes,
    visits,
  });

  return suggested.map((s) => {
    const full = visitsRaw.find((v) => v.id === s.id)!;
    return {
      id: full.id,
      subject: full.subject,
      clientName: full.clientName,
      siteAddress: full.siteAddress,
      status: full.status,
      scheduledAt: full.scheduledAt?.toISOString() ?? null,
      clientNeed: full.clientNeed,
      commercialQuoteId: full.commercialQuoteId,
      attachmentState: "ORPHELINE" as const,
      matchScore: s.matchScore,
      matchConfidence: s.matchConfidence,
      matchReasons: s.matchReasons,
      matchContradictions: s.matchContradictions,
    };
  });
}

/**
 * Rattachement explicite visite → chantier (écriture contrôlée).
 */
export async function linkVisitToProjectExplicit(input: {
  organizationId: string;
  projectId: string;
  visitId: string;
  actorUserId: string;
}): Promise<
  | { ok: true; visitId: string; projectId: string }
  | { ok: false; error: string; code: string }
> {
  const project = await prisma.project.findFirst({
    where: { id: input.projectId, organizationId: input.organizationId },
    select: { id: true },
  });
  if (!project) {
    return { ok: false, error: "Chantier introuvable.", code: "PROJECT_NOT_FOUND" };
  }

  const visit = await prisma.siteVisit.findFirst({
    where: { id: input.visitId, organizationId: input.organizationId },
    select: {
      id: true,
      projectId: true,
      commercialQuoteId: true,
    },
  });
  if (!visit) {
    return { ok: false, error: "Visite introuvable.", code: "VISIT_NOT_FOUND" };
  }

  if (visit.projectId && visit.projectId !== input.projectId) {
    return {
      ok: false,
      error:
        "Cette visite est déjà rattachée à un autre chantier. Déliez-la d’abord si le changement est volontaire.",
      code: "PROJECT_MISMATCH",
    };
  }

  if (visit.projectId === input.projectId) {
    return { ok: true, visitId: visit.id, projectId: input.projectId };
  }

  if (visit.commercialQuoteId) {
    const quote = await prisma.commercialQuote.findFirst({
      where: {
        id: visit.commercialQuoteId,
        organizationId: input.organizationId,
      },
      select: { id: true, projectId: true },
    });
    if (!quote) {
      return {
        ok: false,
        error: "Le devis lié à la visite est introuvable dans votre organisation.",
        code: "AMBIGUOUS_BINDING",
      };
    }
    if (quote.projectId && quote.projectId !== input.projectId) {
      return {
        ok: false,
        error:
          "Le devis lié à la visite appartient à un autre chantier. Vérifiez avant de rattacher.",
        code: "AMBIGUOUS_BINDING",
      };
    }
  }

  await prisma.siteVisit.update({
    where: { id: visit.id },
    data: { projectId: input.projectId },
  });

  return { ok: true, visitId: visit.id, projectId: input.projectId };
}
