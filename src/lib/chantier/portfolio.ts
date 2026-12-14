/**
 * CHANTIERS-V2B / V2B.1 — Projection portefeuille batch.
 * Pas de loadChantierCockpitOps × N. Réutilise attention / agenda / PO / tasks.
 */
import { TaskStatus, type ChantierStatus, type PurchaseOrderStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { loadAttentionForSheets } from "@/lib/follow-up/attention/batch";
import { loadPurchaseOrderAttention } from "@/lib/purchase-orders/attention/batch";
import { displayUserRoleLabel } from "@/lib/equipe-acces/display-role";
import { CHANTIER_STATUS_LABELS } from "@/lib/chantier-dossier/constants";
import { canDeleteChantierProject } from "@/lib/chantier-dossier/access";
import {
  activeProjectWhere,
  archivedProjectWhere,
} from "@/lib/chantier/project-archive";
import { withPerfLog } from "@/lib/perf/server-timing";
import {
  isSameDeliveryAsAgendaEvent,
  resolvePortfolioDelivery,
  type PortfolioDeliverySnapshot,
} from "@/lib/chantier/portfolio-delivery";
import { buildProjectPresentation } from "@/lib/chantier/party-labels";
import { buildPreparationSnapshot } from "@/lib/chantier/preparation-state";
import { resolveProjectVisit } from "@/lib/chantier/preparation-inputs";
import { resolvePrepStudyForWorkspace } from "@/lib/chantier/resolve-workspace-entities";
import {
  describeMeasurementNow,
  evaluateVisitTakeoffDrift,
  isVisitExplicitlyLinked,
  type VisitTakeoffDriftResult,
} from "@/lib/site-visits/visit-takeoff-drift";
import { loadPlanningSupplyDateGapsByProject } from "@/lib/supply/planning-date-drift-load";
import {
  resolveSignatureDomainsFromScopes,
  type CraftSignatureTone,
} from "@/lib/chantier/craft-signature";

const PO_WATCH: PurchaseOrderStatus[] = [
  "A_VALIDER",
  "A_CONFIRMER",
  "ENVOYEE_FOURNISSEUR",
  "CONFIRMEE",
  "LIVRAISON_PROGRAMMEE",
  "PARTIELLEMENT_RECUE",
  "REFUSEE",
];

const ACTIVE_STATUSES: ChantierStatus[] = ["ETUDE", "EN_COURS", "EN_ATTENTE", "RECEPTION"];

export type PortfolioAttentionLevel = "none" | "watch" | "urgent" | "critical";

export type PortfolioModuleState = "done" | "progress" | "todo" | "na";

export type PortfolioModuleSnapshot = {
  key: "visite" | "metre" | "devis" | "planning";
  label: string;
  state: PortfolioModuleState;
  stateLabel: string;
  applicable?: boolean;
};

export type PortfolioProjectRow = {
  id: string;
  title: string;
  chantierStatus: ChantierStatus;
  statusLabel: string;
  siteAddress: string | null;
  siteCity: string | null;
  /** Ville seule — identité Project Signature. */
  cityLabel: string | null;
  locationLabel: string | null;
  clientLabel: string | null;
  responsibleName: string | null;
  responsibleRoleLabel: string | null;
  /** Domaines métier (ProjectScope → craft-signature), batch serveur. */
  crafts: CraftSignatureTone[];
  /** Source: assignedTo | internalManager | null */
  responsibleSource: "assignedTo" | "internalManager" | null;
  attentionCount: number;
  criticalCount: number;
  urgentCount: number;
  attentionLevel: PortfolioAttentionLevel;
  /** Libellé court type « À traiter » — pas « 3 urgents » opaque */
  attentionLabel: string | null;
  /** Raison principale (FollowUp / PO attention) */
  primaryAttentionReason: string | null;
  /** Points restants après la raison principale */
  attentionOtherCount: number;
  nextEvent: {
    id: string;
    title: string;
    startAt: string;
    href: string;
  } | null;
  nextDelivery: PortfolioDeliverySnapshot | null;
  openTasks: number;
  overdueTasks: number;
  documentsCount: number;
  /** Modules métier (visite / métré / devis / planning) — lecture seule pour la carte. */
  modules: PortfolioModuleSnapshot[];
  /** Avancement synthétique 0–100 (préparation / suivi). */
  progressPercent: number;
  progressLabel: string;
  /** Prochaine action de préparation, quand aucune alerte métier n’est ouverte. */
  nextAction: string | null;
  /**
   * Dernière activité métier (max tâches / agenda / commandes).
   * Pas project.updatedAt seul (évite bruit sync technique).
   */
  lastActivityAt: string;
  updatedAt: string;
  /** Soft-archive (archivedAt). */
  isArchived: boolean;
  archivedAt: string | null;
  canDelete: boolean;
  /** Suppression définitive possible (archivé + pas de lock commercial). */
  canHardDelete: boolean;
  commercialLock: boolean;
  href: string;
  /** Score tri Attention */
  attentionScore: number;
};

export type PortfolioSummary = {
  total: number;
  enCours: number;
  etude: number;
  enAttente: number;
  reception: number;
  termine: number;
  withAttention: number;
  missingPieces: number;
};

export type ProjectsPortfolioResult = {
  rows: PortfolioProjectRow[];
  summary: PortfolioSummary;
};

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

function isInternalAssignee(u: {
  personType?: string | null;
  role?: string | null;
  accessStatus?: string | null;
}): boolean {
  if (u.accessStatus === "DISABLED" || u.accessStatus === "SUSPENDED") return false;
  if (u.personType === "CLIENT_EXT" || u.personType === "SUPPLIER") return false;
  if (u.personType === "SUBCONTRACTOR" || u.personType === "PARTNER") return false;
  if (u.personType === "INTERNAL") return true;
  if (u.role === "MANAGER" || u.role === "AGENCE" || u.role === "AGENT") return true;
  // CLIENT + profil interne (personas démo)
  return u.personType == null || u.personType === "INTERNAL";
}

function urgencyRank(u: string): number {
  if (u === "CRITIQUE") return 3;
  if (u === "URGENT") return 2;
  if (u === "IMPORTANT") return 1;
  return 0;
}

function locationLabel(address: string | null, city: string | null): string | null {
  const a = address?.trim() || "";
  const c = city?.trim() || "";
  if (a && c) {
    const full = `${a} · ${c}`;
    return full.length > 56 ? c : full;
  }
  return a || c || null;
}

function attentionLevel(crit: number, urg: number, n: number): PortfolioAttentionLevel {
  if (crit > 0) return "critical";
  if (urg > 0) return "urgent";
  if (n > 0) return "watch";
  return "none";
}

function attentionHeadline(level: PortfolioAttentionLevel, n: number): string | null {
  if (level === "none" || n <= 0) return null;
  if (level === "critical") return "Critique";
  if (level === "urgent") return "À traiter";
  return "À surveiller";
}

function buildProgress(input: {
  status: ChantierStatus;
  /** Progression unique (7 étapes) — même formule que la fiche. */
  preparationPercent: number;
}): { percent: number; label: string } {
  if (input.status === "TERMINE") {
    return { percent: 100, label: "Avancement global" };
  }
  if (input.status === "RECEPTION" || input.status === "EN_COURS") {
    return {
      percent: input.preparationPercent,
      label: "Avancement global",
    };
  }
  return {
    percent: input.preparationPercent,
    label: "Avancement préparation",
  };
}

export async function loadProjectsPortfolio(opts: {
  user: {
    id: string;
    role?: string | null;
    personType?: string | null;
    permissionProfile?: string | null;
  };
  whereProject: Record<string, unknown>;
  search?: string;
  statusFilter?: ChantierStatus;
  /** active (défaut) | archived | all */
  archiveFilter?: "active" | "archived" | "all";
  take?: number;
}): Promise<ProjectsPortfolioResult> {
  return withPerfLog("loadProjectsPortfolio", async () => {
    const take = Math.min(Math.max(opts.take ?? 80, 1), 120);
    const search = (opts.search ?? "").trim();
    const day0 = startOfDay(new Date());
    const soon = addDays(day0, 21);
    const archiveClause =
      opts.archiveFilter === "archived"
        ? archivedProjectWhere()
        : opts.archiveFilter === "all"
          ? {}
          : activeProjectWhere();

    const where = {
      ...opts.whereProject,
      ...archiveClause,
      ...(opts.statusFilter ? { chantierStatus: opts.statusFilter } : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: "insensitive" as const } },
              { description: { contains: search, mode: "insensitive" as const } },
              { siteCity: { contains: search, mode: "insensitive" as const } },
              { siteAddress: { contains: search, mode: "insensitive" as const } },
              { client: { name: { contains: search, mode: "insensitive" as const } } },
              { client: { company: { contains: search, mode: "insensitive" as const } } },
              { internalManager: { contains: search, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };

    const [projects, counts, missingPieces] = await Promise.all([
      prisma.project.findMany({
        where,
        take,
        orderBy: { updatedAt: "desc" },
        include: {
          client: {
            select: {
              id: true,
              name: true,
              company: true,
              personType: true,
              role: true,
              accessStatus: true,
            },
          },
          assignedTo: {
            select: {
              id: true,
              name: true,
              role: true,
              personType: true,
              permissionProfile: true,
              jobTitle: true,
              accessStatus: true,
            },
          },
          organization: { select: { id: true, name: true } },
          clientExternalOrg: {
            select: { id: true, name: true, tradeName: true, type: true },
          },
          _count: { select: { chantierFiles: true } },
        },
      }),
      prisma.project.groupBy({
        by: ["chantierStatus"],
        _count: true,
        where: { ...opts.whereProject, ...activeProjectWhere() },
      }),
      prisma.chantierFile.count({
        where: {
          status: { in: ["MANQUANT", "A_RELANCER"] },
          deletedAt: null,
          project: { ...opts.whereProject, ...activeProjectWhere() },
        },
      }),
    ]);

    const projectIds = projects.map((p) => p.id);
    const orgIds = [
      ...new Set(
        projects.map((p) => p.organizationId).filter((id): id is string => Boolean(id)),
      ),
    ];

    const [
      openTasksByProject,
      overdueByProject,
      nextEvents,
      nextDeliveries,
      clientAccess,
      sheets,
      taskActivity,
      agendaActivity,
      poActivity,
      visitRows,
      studyRows,
      scopeRows,
      quoteRows,
      planRows,
      siteDocRows,
      supplyDriftRows,
    ] = await Promise.all([
        projectIds.length
          ? prisma.task.groupBy({
              by: ["projectId"],
              where: {
                projectId: { in: projectIds },
                status: { not: TaskStatus.COMPLETE },
              },
              _count: { _all: true },
            })
          : Promise.resolve([]),
        projectIds.length
          ? prisma.task.groupBy({
              by: ["projectId"],
              where: {
                projectId: { in: projectIds },
                status: { not: TaskStatus.COMPLETE },
                desiredDate: { lt: day0 },
              },
              _count: { _all: true },
            })
          : Promise.resolve([]),
        projectIds.length
          ? prisma.agendaEvent.findMany({
              where: {
                projectId: { in: projectIds },
                status: { not: "ANNULE" },
                startAt: { gte: day0, lte: soon },
              },
              orderBy: { startAt: "asc" },
              select: {
                id: true,
                projectId: true,
                title: true,
                startAt: true,
                type: true,
                purchaseOrderId: true,
              },
            })
          : Promise.resolve([]),
        projectIds.length
          ? prisma.purchaseOrder.findMany({
              where: {
                projectId: { in: projectIds },
                status: { in: PO_WATCH },
                OR: [
                  { confirmedDeliveryAt: { gte: day0, lte: soon } },
                  { requestedDeliveryAt: { gte: day0, lte: soon } },
                  { proposedDeliveryAt: { gte: day0, lte: soon } },
                ],
              },
              orderBy: [{ confirmedDeliveryAt: "asc" }, { requestedDeliveryAt: "asc" }],
              take: 80,
              select: {
                id: true,
                projectId: true,
                status: true,
                confirmedDeliveryAt: true,
                requestedDeliveryAt: true,
                proposedDeliveryAt: true,
                proposedDeliveryStatus: true,
                externalOrganization: { select: { name: true, tradeName: true } },
              },
            })
          : Promise.resolve([]),
        projectIds.length
          ? prisma.projectAccess.findMany({
              where: {
                projectId: { in: projectIds },
                user: { personType: "CLIENT_EXT", accessStatus: "ACTIVE" },
              },
              select: {
                projectId: true,
                user: { select: { name: true, company: true } },
              },
            })
          : Promise.resolve([]),
        projectIds.length
          ? prisma.followUpSheet.findMany({
              where: { projectId: { in: projectIds } },
              select: {
                id: true,
                projectId: true,
                organizationId: true,
                status: true,
                title: true,
                clientName: true,
                nextActionAt: true,
                nextActionDone: true,
                urgencyOverride: true,
              },
              take: 200,
            })
          : Promise.resolve([]),
        projectIds.length
          ? prisma.task.groupBy({
              by: ["projectId"],
              where: { projectId: { in: projectIds } },
              _max: { updatedAt: true },
            })
          : Promise.resolve([]),
        projectIds.length
          ? prisma.agendaEvent.groupBy({
              by: ["projectId"],
              where: { projectId: { in: projectIds }, status: { not: "ANNULE" } },
              _max: { updatedAt: true },
            })
          : Promise.resolve([]),
        projectIds.length
          ? prisma.purchaseOrder.groupBy({
              by: ["projectId"],
              where: { projectId: { in: projectIds } },
              _max: { updatedAt: true },
            })
          : Promise.resolve([]),
        projectIds.length
          ? prisma.siteVisit.findMany({
              where: { projectId: { in: projectIds } },
              select: {
                id: true,
                projectId: true,
                status: true,
                commercialQuoteId: true,
                siteAddress: true,
                subject: true,
                clientNeed: true,
              },
              take: 300,
            })
          : Promise.resolve([]),
        projectIds.length
          ? prisma.prepStudy.findMany({
              where: { projectId: { in: projectIds }, archivedAt: null },
              select: {
                id: true,
                projectId: true,
                scopeId: true,
                dossierStatus: true,
                sourcesJson: true,
                version: true,
                createdAt: true,
                _count: { select: { lines: true } },
              },
              orderBy: { updatedAt: "desc" },
              take: 300,
            })
          : Promise.resolve([]),
        projectIds.length
          ? prisma.projectScope.findMany({
              where: { projectId: { in: projectIds }, status: "ACTIVE" },
              select: {
                id: true,
                projectId: true,
                code: true,
                name: true,
                status: true,
                displayOrder: true,
                referenceStudyId: true,
                referenceQuoteId: true,
                referenceSchedulePlanId: true,
              },
              orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
              take: 400,
            })
          : Promise.resolve([]),
        projectIds.length
          ? prisma.commercialQuote.findMany({
              where: { projectId: { in: projectIds } },
              select: {
                id: true,
                projectId: true,
                status: true,
                isDemonstration: true,
                sourcePrepStudyId: true,
                subject: true,
                updatedAt: true,
                currentVersion: { select: { versionNumber: true, updatedAt: true } },
              },
              orderBy: { updatedAt: "desc" },
              take: 300,
            })
          : Promise.resolve([]),
        projectIds.length
          ? prisma.prepSchedulePlan.findMany({
              where: { projectId: { in: projectIds } },
              select: {
                id: true,
                projectId: true,
                studyId: true,
                scopeId: true,
                status: true,
                revisionKind: true,
                studyVersionAtGeneration: true,
                startDate: true,
                quoteId: true,
                createdAt: true,
              },
              take: 300,
            })
          : Promise.resolve([]),
        projectIds.length
          ? prisma.siteDocument.findMany({
              where: {
                projectId: { in: projectIds },
                kind: { in: ["COMPTE_RENDU", "NOTICE"] },
              },
              select: {
                id: true,
                projectId: true,
                kind: true,
                status: true,
                number: true,
                title: true,
                updatedAt: true,
              },
              orderBy: { updatedAt: "desc" },
              take: 400,
            })
          : Promise.resolve([]),
        projectIds.length
          ? prisma.materialRequirement.groupBy({
              by: ["projectId"],
              where: {
                projectId: { in: projectIds },
                status: { not: "CANCELLED" },
                sourceDrift: { not: "NONE" },
              },
              _count: { _all: true },
            })
          : Promise.resolve([]),
      ]);

    const unlinkedVisits =
      orgIds.length > 0
        ? await prisma.siteVisit.findMany({
            where: {
              organizationId: { in: orgIds },
              projectId: null,
              status: { not: "CANCELLED" },
            },
            select: {
              id: true,
              projectId: true,
              status: true,
              commercialQuoteId: true,
              siteAddress: true,
              subject: true,
              clientNeed: true,
            },
            orderBy: { updatedAt: "desc" },
            take: 200,
          })
        : [];
    const visits = [...visitRows, ...unlinkedVisits];

    // Batch CTX-03 — transfers devis (1 requête, pas N×getProjectWorkspace).
    const quoteIds = quoteRows.map((q) => q.id);
    const transfers =
      quoteIds.length > 0
        ? await prisma.prepQuoteTransfer.findMany({
            where: { quoteId: { in: quoteIds } },
            select: {
              quoteId: true,
              studyId: true,
              studyVersion: true,
              createdAt: true,
            },
            orderBy: { createdAt: "desc" },
            take: 400,
          })
        : [];
    const latestTransferByQuote = new Map<
      string,
      { studyId: string | null; studyVersion: number | null }
    >();
    for (const t of transfers) {
      if (latestTransferByQuote.has(t.quoteId)) continue;
      latestTransferByQuote.set(t.quoteId, {
        studyId: t.studyId,
        studyVersion: t.studyVersion,
      });
    }
    const studyVersionById: Record<string, number | null> = {};
    for (const s of studyRows) {
      studyVersionById[s.id] = s.version;
    }

    const driftVisitIds = [
      ...new Set(
        visits
          .filter((v) => v.projectId || v.commercialQuoteId)
          .map((v) => v.id),
      ),
    ];
    const driftStudyIds = studyRows.map((s) => s.id);
    const [driftMeasurements, driftValidations] = await Promise.all([
      driftVisitIds.length
        ? prisma.siteVisitMeasurement.findMany({
            where: { visitId: { in: driftVisitIds } },
            select: {
              id: true,
              visitId: true,
              label: true,
              zone: true,
              unit: true,
              lengthM: true,
              widthM: true,
              heightM: true,
              quantityValue: true,
              computedQuantity: true,
              updatedAt: true,
            },
            take: 2500,
          })
        : Promise.resolve([]),
      driftStudyIds.length
        ? prisma.prepStudyEvent.groupBy({
            by: ["studyId"],
            where: {
              studyId: { in: driftStudyIds },
              kind: "VALIDATE_STUDY",
            },
            _max: { createdAt: true },
          })
        : Promise.resolve([]),
    ]);
    const validatedAtByStudy = new Map(
      driftValidations.map((row) => [row.studyId, row._max.createdAt]),
    );

    // Attention FollowUp : batch unique — loadAttentionForSheets résout l’org par fiche
    // (portfolio multi-tenant). Ne pas forcer un seul organizationId.
    const [sheetAttention, ...poAttBatches] = await Promise.all([
      sheets.length
        ? loadAttentionForSheets({
            sheets: sheets.map((s) => ({
              id: s.id,
              status: s.status,
              title: s.title,
              nextActionAt: s.nextActionAt?.toISOString() ?? null,
              nextActionDone: s.nextActionDone,
              urgencyOverride: s.urgencyOverride,
            })),
          })
        : Promise.resolve({ byId: new Map() }),
      ...orgIds.map((organizationId) =>
        loadPurchaseOrderAttention({
          organizationId,
          actorUserId: opts.user.role === "AGENT" ? opts.user.id : null,
          take: 80,
          light: true,
        }).catch(() => []),
      ),
    ]);

    const openMap = new Map(
      openTasksByProject.filter((r) => r.projectId).map((r) => [r.projectId!, r._count._all]),
    );
    const overdueMap = new Map(
      overdueByProject.filter((r) => r.projectId).map((r) => [r.projectId!, r._count._all]),
    );

    type AttAgg = {
      n: number;
      crit: number;
      urg: number;
      primaryReason: string | null;
      primaryRank: number;
    };
    const attentionByProject = new Map<string, AttAgg>();
    function bumpAttention(
      pid: string | null | undefined,
      urgency: string,
      reason?: string | null,
    ) {
      if (!pid || urgency === "NORMAL") return;
      const cur = attentionByProject.get(pid) ?? {
        n: 0,
        crit: 0,
        urg: 0,
        primaryReason: null,
        primaryRank: 0,
      };
      cur.n += 1;
      if (urgency === "CRITIQUE") cur.crit += 1;
      else if (urgency === "URGENT") cur.urg += 1;
      const rank = urgencyRank(urgency);
      const r = reason?.trim();
      if (r && (rank > cur.primaryRank || !cur.primaryReason)) {
        cur.primaryReason = r;
        cur.primaryRank = rank;
      }
      attentionByProject.set(pid, cur);
    }

    for (const s of sheets) {
      if (!s.projectId) continue;
      const att = sheetAttention.byId.get(s.id);
      if (!att) continue;
      bumpAttention(s.projectId, att.effectiveUrgency, att.primaryReason);
    }

    for (const batch of poAttBatches) {
      for (const row of batch) {
        if (!row.projectId || !projectIds.includes(row.projectId)) continue;
        bumpAttention(
          row.projectId,
          row.attention.effectiveUrgency,
          row.attention.primaryReason,
        );
      }
    }

    const nextByProject = new Map<
      string,
      {
        id: string;
        title: string;
        startAt: Date;
        type: string | null;
        purchaseOrderId: string | null;
      }
    >();
    for (const ev of nextEvents) {
      if (!ev.projectId || nextByProject.has(ev.projectId)) continue;
      nextByProject.set(ev.projectId, {
        id: ev.id,
        title: ev.title,
        startAt: ev.startAt,
        type: ev.type,
        purchaseOrderId: ev.purchaseOrderId,
      });
    }

    const nextDeliveryByProject = new Map<string, PortfolioDeliverySnapshot>();
    for (const o of nextDeliveries) {
      if (!o.projectId || nextDeliveryByProject.has(o.projectId)) continue;
      const supplier =
        o.externalOrganization.tradeName?.trim() ||
        o.externalOrganization.name?.trim() ||
        "Fournisseur";
      const snap = resolvePortfolioDelivery({
        id: o.id,
        status: o.status,
        confirmedDeliveryAt: o.confirmedDeliveryAt,
        requestedDeliveryAt: o.requestedDeliveryAt,
        proposedDeliveryAt: o.proposedDeliveryAt,
        proposedDeliveryStatus: o.proposedDeliveryStatus,
        supplierName: supplier,
      });
      if (snap) nextDeliveryByProject.set(o.projectId, snap);
    }

    const lastActivityByProject = new Map<string, Date>();
    function bumpActivity(pid: string | null | undefined, d: Date | null | undefined) {
      if (!pid || !d) return;
      const cur = lastActivityByProject.get(pid);
      if (!cur || d > cur) lastActivityByProject.set(pid, d);
    }
    for (const r of taskActivity) bumpActivity(r.projectId, r._max.updatedAt);
    for (const r of agendaActivity) bumpActivity(r.projectId, r._max.updatedAt);
    for (const r of poActivity) bumpActivity(r.projectId, r._max.updatedAt);

    const clientExtByProject = new Map<string, string>();
    for (const a of clientAccess) {
      if (clientExtByProject.has(a.projectId)) continue;
      const label = a.user.company?.trim() || a.user.name?.trim();
      if (label) clientExtByProject.set(a.projectId, label);
    }
    const sheetClientByProject = new Map<string, string>();
    for (const s of sheets) {
      if (!s.projectId || sheetClientByProject.has(s.projectId)) continue;
      const cn = s.clientName?.trim();
      if (cn) sheetClientByProject.set(s.projectId, cn);
    }

    const byStatus = Object.fromEntries(counts.map((c) => [c.chantierStatus, c._count])) as Record<
      string,
      number
    >;
    const total = counts.reduce((acc, c) => acc + c._count, 0);
    const planningDateGapsByProject = await loadPlanningSupplyDateGapsByProject({
      projectIds,
      organizationIds: orgIds,
    });

    const rows: PortfolioProjectRow[] = projects.map((p) => {
      const att = attentionByProject.get(p.id) ?? {
        n: 0,
        crit: 0,
        urg: 0,
        primaryReason: null,
        primaryRank: 0,
      };
      const level = attentionLevel(att.crit, att.urg, att.n);
      const openTasks = openMap.get(p.id) ?? 0;
      const overdueTasks = overdueMap.get(p.id) ?? 0;
      const nextRaw = nextByProject.get(p.id);
      const del = nextDeliveryByProject.get(p.id) ?? null;

      // Dédup : si l’agenda « prochaine activité » EST la livraison PO → un seul bloc
      const sameDelivery = isSameDeliveryAsAgendaEvent(del, nextRaw ?? null);
      const next = nextRaw && !sameDelivery ? nextRaw : null;

      const presented = buildProjectPresentation({
        title: p.title,
        client: {
          name: p.client.name,
          company: p.client.company,
          personType: p.client.personType,
          role: p.client.role,
          accessStatus: p.client.accessStatus,
        },
        assignedTo: p.assignedTo,
        internalManager: p.internalManager,
        hostOrganizationName: p.organization?.name ?? null,
        clientExternalOrg: p.clientExternalOrg,
        // Phase 7 : ne plus dériver le client commercial depuis fiches / accès.
        clientExtLabels: [],
        followUpClientName: null,
      });

      let responsibleName = presented.responsibleLabel;
      let responsibleRoleLabel: string | null = null;
      let responsibleSource: PortfolioProjectRow["responsibleSource"] = null;

      if (p.assignedTo && presented.responsibleIsInternal && responsibleName === p.assignedTo.name) {
        responsibleRoleLabel = displayUserRoleLabel({
          role: p.assignedTo.role,
          personType: p.assignedTo.personType,
          permissionProfile: p.assignedTo.permissionProfile,
          jobTitle: p.assignedTo.jobTitle,
        });
        responsibleSource = "assignedTo";
      } else if (responsibleName && p.internalManager?.trim() === responsibleName) {
        responsibleRoleLabel = "Conducteur de travaux";
        responsibleSource = "internalManager";
      }

      const clientLabel = presented.clientLabel;

      const attentionScore =
        att.crit * 10 +
        att.urg * 6 +
        att.n * 3 +
        overdueTasks * 4 +
        (del ? 2 : 0) +
        (next ? 1 : 0) +
        (ACTIVE_STATUSES.includes(p.chantierStatus) ? 0.5 : 0);

      const lastAct = lastActivityByProject.get(p.id) ?? p.updatedAt;
      const primaryReason = att.primaryReason;
      const otherCount = primaryReason ? Math.max(0, att.n - 1) : 0;

      const projectScopes = scopeRows.filter((s) => s.projectId === p.id);
      const crafts = resolveSignatureDomainsFromScopes(
        projectScopes.map((s) => ({
          code: s.code,
          name: s.name,
          status: s.status,
          referenceQuoteId: s.referenceQuoteId,
        })),
      ).display;

      const projectStudies = studyRows.filter((s) => s.projectId === p.id);
      const projectQuotes = quoteRows.filter((q) => q.projectId === p.id);
      const anchorStudy = resolvePrepStudyForWorkspace({
        studies: projectStudies,
        scopes: projectScopes.map((s) => ({
          id: s.id,
          referenceStudyId: s.referenceStudyId,
          referenceQuoteId: s.referenceQuoteId,
          referenceSchedulePlanId: s.referenceSchedulePlanId,
        })),
      });
      const anchorRow = anchorStudy
        ? projectStudies.find((s) => s.id === anchorStudy.id) ?? null
        : null;
      const resolvedVisit = resolveProjectVisit({
        projectId: p.id,
        siteAddress: p.siteAddress,
        siteCity: p.siteCity,
        title: p.title,
        quotes: projectQuotes.map((q) => ({
          id: q.id,
          status: q.status,
          isDemonstration: q.isDemonstration,
          projectId: q.projectId,
          sourcePrepStudyId: q.sourcePrepStudyId,
          subject: q.subject,
        })),
        visits,
      });
      const visitLinked = isVisitExplicitlyLinked({
        projectId: p.id,
        visit: resolvedVisit,
        quoteIds: projectQuotes.map((q) => q.id),
      });
      const visitTakeoffDrift: VisitTakeoffDriftResult = evaluateVisitTakeoffDrift({
        hasStudy: Boolean(anchorRow),
        visitLinked,
        studyCreatedAt: anchorRow?.createdAt ?? null,
        studyValidatedAt: anchorRow
          ? validatedAtByStudy.get(anchorRow.id) ?? null
          : null,
        measurementTouches:
          visitLinked && resolvedVisit
            ? driftMeasurements
                .filter((m) => m.visitId === resolvedVisit.id)
                .map((m) => {
                  const now = describeMeasurementNow(m);
                  return {
                    id: m.id,
                    label: m.zone ? `${m.label} — ${m.zone}` : m.label,
                    detail: now
                      ? `Modifié après le métré · ${now}`
                      : "Modifié après le métré",
                    updatedAt: m.updatedAt,
                  };
                })
            : [],
      });

      const preparation = buildPreparationSnapshot({
        projectId: p.id,
        title: p.title,
        siteAddress: p.siteAddress,
        siteCity: p.siteCity,
        chantierStatus: p.chantierStatus,
        hasResponsible: Boolean(responsibleName),
        visitTakeoffDrift,
        visits,
        studies: studyRows
          .filter((s) => s.projectId === p.id)
          .map((s) => ({
            id: s.id,
            scopeId: s.scopeId,
            sourcesJson: s.sourcesJson,
            dossierStatus: s.dossierStatus,
            lineCount: s._count.lines,
            version: s.version,
          })),
        scopes: projectScopes.map((s) => ({
            id: s.id,
            referenceStudyId: s.referenceStudyId,
            referenceQuoteId: s.referenceQuoteId,
            referenceSchedulePlanId: s.referenceSchedulePlanId,
          })),
        quotes: quoteRows
          .filter((q) => q.projectId === p.id)
          .map((q) => ({
            id: q.id,
            status: q.status,
            isDemonstration: q.isDemonstration,
            projectId: q.projectId,
            sourcePrepStudyId: q.sourcePrepStudyId,
            subject: q.subject,
            updatedAt: q.currentVersion?.updatedAt ?? q.updatedAt,
            versionNumber: q.currentVersion?.versionNumber ?? null,
          })),
        plans: planRows
          .filter((plan) => plan.projectId === p.id)
          .map((plan) => ({
            id: plan.id,
            studyId: plan.studyId,
            scopeId: plan.scopeId,
            status: plan.status,
            revisionKind: plan.revisionKind,
            studyVersionAtGeneration: plan.studyVersionAtGeneration,
            quoteId: plan.quoteId,
            createdAt: plan.createdAt,
            startDateLabel: plan.startDate
              ? plan.startDate.toLocaleDateString("fr-FR", {
                  day: "numeric",
                  month: "short",
                })
              : null,
          })),
        followUps: sheets
          .filter((s) => s.projectId === p.id)
          .map((s) => ({
            id: s.id,
            status: s.status,
            title: s.title,
          })),
        reports: siteDocRows
          .filter((d) => d.projectId === p.id && d.kind === "COMPTE_RENDU")
          .map((d) => ({
            id: d.id,
            kind: d.kind,
            status: d.status,
            number: d.number,
            title: d.title,
          })),
        notices: siteDocRows
          .filter((d) => d.projectId === p.id && d.kind === "NOTICE")
          .map((d) => ({
            id: d.id,
            kind: d.kind,
            status: d.status,
            number: d.number,
            title: d.title,
          })),
        driftedSupplyNeedCount:
          supplyDriftRows.find((row) => row.projectId === p.id)?._count._all ?? 0,
        planningSupplyDateDrift: {
          gaps: (planningDateGapsByProject.get(p.id) ?? []).map((gap) => ({
            id: gap.id,
            label: gap.label,
            detail: gap.detail,
          })),
        },
        studyVersionById,
        quoteSyncByQuoteId: Object.fromEntries(
          quoteRows
            .filter((q) => q.projectId === p.id)
            .map((q) => {
              const t = latestTransferByQuote.get(q.id);
              const linkedStudyVersion =
                t?.studyId != null
                  ? studyVersionById[t.studyId] ?? null
                  : null;
              return [
                q.id,
                {
                  quoteId: q.id,
                  hasMetreProvenance: Boolean(t),
                  currentStudyVersion: linkedStudyVersion,
                  transferStudyVersion: t?.studyVersion ?? null,
                },
              ];
            }),
        ),
      });
      const modules = preparation.modules;
      const progress = buildProgress({
        status: p.chantierStatus,
        preparationPercent: preparation.progressPercent,
      });

      return {
        id: p.id,
        title: presented.displayTitle,
        chantierStatus: p.chantierStatus,
        statusLabel: CHANTIER_STATUS_LABELS[p.chantierStatus],
        siteAddress: p.siteAddress,
        siteCity: p.siteCity,
        cityLabel: p.siteCity?.trim() || null,
        locationLabel: locationLabel(p.siteAddress, p.siteCity),
        clientLabel,
        responsibleName,
        responsibleRoleLabel,
        crafts,
        responsibleSource,
        attentionCount: att.n,
        criticalCount: att.crit,
        urgentCount: att.urg,
        attentionLevel: level,
        attentionLabel: attentionHeadline(level, att.n),
        primaryAttentionReason: primaryReason,
        attentionOtherCount: otherCount,
        nextEvent: next
          ? {
              id: next.id,
              title: next.title,
              startAt: next.startAt.toISOString(),
              href: `/dashboard/agenda?event=${next.id}`,
            }
          : null,
        nextDelivery: del,
        openTasks,
        overdueTasks,
        documentsCount: p._count.chantierFiles,
        modules,
        progressPercent: progress.percent,
        progressLabel: progress.label,
        nextAction: preparation.nextAction,
        lastActivityAt: lastAct.toISOString(),
        updatedAt: p.updatedAt.toISOString(),
        isArchived: Boolean(p.archivedAt),
        archivedAt: p.archivedAt ? p.archivedAt.toISOString() : null,
        canDelete: canDeleteChantierProject(opts.user, p),
        /** Bouton visible si archivé ; le lock commercial est vérifié à l’API. */
        canHardDelete: Boolean(p.archivedAt) && canDeleteChantierProject(opts.user, p),
        commercialLock: false,
        href: `/dashboard/projets/${p.id}`,
        attentionScore,
      };
    });

    // Tri défaut : attention → actif → activité récente
    rows.sort((a, b) => {
      if (b.attentionScore !== a.attentionScore) return b.attentionScore - a.attentionScore;
      const aActive = ACTIVE_STATUSES.includes(a.chantierStatus) ? 1 : 0;
      const bActive = ACTIVE_STATUSES.includes(b.chantierStatus) ? 1 : 0;
      if (bActive !== aActive) return bActive - aActive;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });

    const withAttention = rows.filter((r) => r.attentionCount > 0).length;

    return {
      rows,
      summary: {
        total,
        enCours: byStatus.EN_COURS ?? 0,
        etude: byStatus.ETUDE ?? 0,
        enAttente: byStatus.EN_ATTENTE ?? 0,
        reception: byStatus.RECEPTION ?? 0,
        termine: byStatus.TERMINE ?? 0,
        withAttention,
        missingPieces,
      },
    };
  });
}
