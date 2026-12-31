/**
 * Phase 9.1 / 9.7 — réparation MOREL / MARTIN.
 * DRY-RUN par défaut. APPLY / UNDO uniquement sur base isolée.
 *
 *   npx tsx scripts/repair-morel-martin-dry-run.ts
 *   BEWORK_REPAIR_ISOLATED=1 DATABASE_URL=postgresql://…@127.0.0.1:55432/bework_restore \
 *     npx tsx scripts/repair-morel-martin-dry-run.ts --apply
 *   … --apply --simulate-error
 *   … --undo
 *
 * Ne jamais pointer vers la production.
 */
import { prisma } from "../src/lib/prisma";
import { mapChantierToProjectStatus } from "../src/lib/chantier-lifecycle";
import { ensureChantierFolders } from "../src/lib/chantier-dossier/folders";

const SOURCE_PROJECT_ID = "cmu9n5t3h000913zs15n2qzjc";
const MARTIN_QUOTE_NUMBER = "DEV-2026-0153";
const MOREL_QUOTE_NUMBER = "DEV-2026-0151";
const MARTIN_CLIENT_ID = "cmuflc1mi0009ndtwxgu1ncry";
const MOREL_CLIENT_ID = "cmu9n5ste000713zsv0cv69fv";
const MARTIN_VISIT_ID = "cmufksfbp0005ndtwzwl2ezb0";
const MOREL_VISIT_ID = "cmu9m3x390001ctxgnu83m88h";
const REPAIR_MARKER = "REPAIR_PHASE91_MOREL_MARTIN";

const APPLY = process.argv.includes("--apply");
const UNDO = process.argv.includes("--undo");
const SIMULATE_ERROR = process.argv.includes("--simulate-error");
const ISOLATED = process.env.BEWORK_REPAIR_ISOLATED === "1";

function looksLikeProduction(url: string | undefined): boolean {
  const u = (url ?? "").toLowerCase();
  if (!u) return true;
  if (u.includes("localhost") || u.includes("127.0.0.1")) return false;
  return true;
}

function assertIsolatedWrite(): void {
  const dbUrl = process.env.DATABASE_URL;
  if (!ISOLATED || looksLikeProduction(dbUrl)) {
    console.error(
      "REFUS : écriture autorisée uniquement sur base isolée (BEWORK_REPAIR_ISOLATED=1, DATABASE_URL locale).",
    );
    process.exit(2);
  }
}

async function inventory(projectId: string) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: {
      id: true,
      title: true,
      organizationId: true,
      clientExternalOrgId: true,
      siteAddress: true,
      siteCity: true,
      clientId: true,
      description: true,
    },
  });
  if (!project) return null;

  const orgId = project.organizationId ?? undefined;
  const [
    visits,
    quotes,
    studies,
    plans,
    followUps,
    supplies,
    documents,
    invoices,
  ] = await Promise.all([
    prisma.siteVisit.findMany({
      where: {
        organizationId: orgId,
        OR: [{ projectId: project.id }, { id: MARTIN_VISIT_ID }, { id: MOREL_VISIT_ID }],
      },
      select: {
        id: true,
        projectId: true,
        clientName: true,
        siteAddress: true,
        subject: true,
        commercialQuoteId: true,
        clientExternalOrgId: true,
      },
    }),
    prisma.commercialQuote.findMany({
      where: {
        organizationId: orgId,
        OR: [
          { projectId: project.id },
          { number: { in: [MARTIN_QUOTE_NUMBER, MOREL_QUOTE_NUMBER] } },
        ],
      },
      select: {
        id: true,
        number: true,
        status: true,
        projectId: true,
        clientExternalOrgId: true,
        siteAddressSnapshot: true,
        currentVersionId: true,
      },
    }),
    prisma.prepStudy.findMany({
      where: { projectId: project.id },
      select: { id: true, title: true, version: true },
    }),
    prisma.prepSchedulePlan.findMany({
      where: { projectId: project.id },
      select: { id: true, status: true, revisionNumber: true, title: true, quoteId: true },
    }),
    prisma.followUpSheet.findMany({
      where: { projectId: project.id },
      select: {
        id: true,
        title: true,
        clientName: true,
        prepSchedulePlanId: true,
      },
    }),
    prisma.materialRequirement.findMany({
      where: { projectId: project.id },
      select: { id: true, label: true },
    }),
    prisma.siteDocument.findMany({
      where: { projectId: project.id },
      select: { id: true, title: true },
    }),
    prisma.commercialInvoice.findMany({
      where: {
        OR: [
          { projectId: project.id },
          {
            quote: {
              number: { in: [MARTIN_QUOTE_NUMBER, MOREL_QUOTE_NUMBER] },
            },
          },
        ],
      },
      select: { id: true, number: true, quoteId: true, projectId: true },
    }),
  ]);

  const quoteIds = quotes.map((q) => q.id);
  const visitIds = visits.map((v) => v.id);
  const [snapshots, media, orgProjectCount, orgQuoteCount] = await Promise.all([
    prisma.commercialQuoteSnapshot.findMany({
      where: { quoteId: { in: quoteIds } },
      select: { id: true, quoteId: true, sha256: true },
    }),
    prisma.siteVisitMedia.findMany({
      where: { visitId: { in: visitIds } },
      select: { id: true, visitId: true },
    }),
    prisma.project.count({ where: { organizationId: orgId } }),
    prisma.commercialQuote.count({ where: { organizationId: orgId } }),
  ]);

  return {
    project,
    visits,
    quotes,
    studies,
    plans,
    followUps,
    supplyCount: supplies.length,
    documents,
    invoices,
    snapshots,
    media,
    orgProjectCount,
    orgQuoteCount,
  };
}

async function findRepairProject(orgId: string) {
  return prisma.project.findFirst({
    where: {
      organizationId: orgId,
      description: { contains: REPAIR_MARKER },
    },
    select: { id: true, title: true, clientExternalOrgId: true },
  });
}

async function main() {
  const dbUrl = process.env.DATABASE_URL;
  console.log("=== Réparation MOREL / MARTIN — inventaire ===");
  console.log(`mode: ${UNDO ? "UNDO" : APPLY ? "APPLY" : "DRY-RUN"}`);

  if ((APPLY || UNDO) && (!ISOLATED || looksLikeProduction(dbUrl))) {
    assertIsolatedWrite();
  }

  const before = await inventory(SOURCE_PROJECT_ID);
  if (!before) {
    console.log(
      "Dossier source absent de cette base — normal hors copie isolée de production.",
    );
    return;
  }

  const martinQuotes = before.quotes.filter((q) => q.number === MARTIN_QUOTE_NUMBER);
  const morelQuotes = before.quotes.filter((q) => q.number === MOREL_QUOTE_NUMBER);
  const orphanMartin = before.visits.filter(
    (v) =>
      v.id === MARTIN_VISIT_ID ||
      (!v.projectId && (v.clientName ?? "").toUpperCase().includes("MARTIN")),
  );

  const report = {
    decision: {
      keepProjectIdForMorel: before.project.id,
      morel: "Maison R+1, 3 rue de la Liberté, DEV-2026-0151",
      martin: "T3 65 m², 4 rue de la Poissonerie, DEV-2026-0153",
    },
    before,
    morelQuotes,
    martinQuotes,
    orphanMartinVisits: orphanMartin,
    ambiguousNotMoved: [
      "Métré V5 aux sources mixtes — conserver la version historique, ne pas déplacer automatiquement.",
      "Planning R8 et approvisionnements — rester sur le dossier d’origine jusqu’à confirmation humaine.",
      "Fiche de suivi historique — conservée, non réécrite.",
    ],
  };
  console.log(JSON.stringify(report, null, 2));

  if (!APPLY && !UNDO) {
    console.log("DRY-RUN terminé — aucune donnée modifiée.");
    return;
  }

  const orgId = before.project.organizationId;
  if (!orgId) {
    throw new Error("Organisation source absente.");
  }

  if (UNDO) {
    assertIsolatedWrite();
    const repair = await findRepairProject(orgId);
    if (!repair) {
      console.log("Aucun dossier de réparation à annuler.");
      return;
    }
    await prisma.$transaction(async (tx) => {
      const martinQuote = await tx.commercialQuote.findFirst({
        where: { organizationId: orgId, number: MARTIN_QUOTE_NUMBER },
        select: { id: true },
      });
      if (martinQuote) {
        await tx.commercialQuote.update({
          where: { id: martinQuote.id },
          data: { projectId: SOURCE_PROJECT_ID },
        });
        await tx.commercialInvoice.updateMany({
          where: { quoteId: martinQuote.id },
          data: { projectId: SOURCE_PROJECT_ID },
        });
      }
      await tx.siteVisit.updateMany({
        where: { id: MARTIN_VISIT_ID, projectId: repair.id },
        data: { projectId: null, commercialQuoteId: null },
      });
      if (martinQuote) {
        await tx.siteVisit.updateMany({
          where: { id: MOREL_VISIT_ID },
          data: { commercialQuoteId: martinQuote.id },
        });
      }
      await tx.project.delete({ where: { id: repair.id } });
    });
    const afterUndo = await inventory(SOURCE_PROJECT_ID);
    console.log(JSON.stringify({ undo: true, afterUndo }, null, 2));
    return;
  }

  assertIsolatedWrite();
  const existingRepair = await findRepairProject(orgId);
  const martinQuote = martinQuotes[0];
  if (!martinQuote) {
    throw new Error("Devis MARTIN DEV-2026-0153 introuvable.");
  }

  if (
    existingRepair &&
    martinQuote.projectId === existingRepair.id &&
    before.visits.some((v) => v.id === MARTIN_VISIT_ID && v.projectId === existingRepair.id)
  ) {
    console.log("APPLY idempotent — séparation déjà en place.");
    console.log(JSON.stringify({ martinProjectId: existingRepair.id }, null, 2));
    return;
  }

  const martinProjectId = await prisma.$transaction(async (tx) => {
    let targetId = existingRepair?.id ?? null;
    if (!targetId) {
      const created = await tx.project.create({
        data: {
          title:
            "Rénovation électrique complète d'un appartement T3 de 65 m² — MARTIN",
          description: `${REPAIR_MARKER} — dossier indépendant créé depuis ${SOURCE_PROJECT_ID}. Snapshots devis conservés.`,
          clientId: before.project.clientId,
          organizationId: orgId,
          clientExternalOrgId: MARTIN_CLIENT_ID,
          siteAddress: "4 rue de la Poissonerie, 78280 Guyancourt",
          siteCity: "Guyancourt",
          chantierStatus: "ETUDE",
          status: mapChantierToProjectStatus("ETUDE"),
        },
        select: { id: true },
      });
      targetId = created.id;
    }

    await tx.commercialQuote.update({
      where: { id: martinQuote.id },
      data: { projectId: targetId },
    });
    await tx.commercialInvoice.updateMany({
      where: { quoteId: martinQuote.id },
      data: { projectId: targetId },
    });
    const morelVisit = await tx.siteVisit.findUnique({
      where: { id: MOREL_VISIT_ID },
      select: { commercialQuoteId: true },
    });
    const morelQuote = morelQuotes[0];
    if (morelVisit?.commercialQuoteId === martinQuote.id && morelQuote) {
      await tx.siteVisit.update({
        where: { id: MOREL_VISIT_ID },
        data: { commercialQuoteId: morelQuote.id },
      });
    }
    await tx.siteVisit.update({
      where: { id: MARTIN_VISIT_ID },
      data: {
        projectId: targetId,
        commercialQuoteId: martinQuote.id,
        clientExternalOrgId: MARTIN_CLIENT_ID,
      },
    });

    if (SIMULATE_ERROR) {
      throw new Error("SIMULATED_REPAIR_FAILURE");
    }
    return targetId;
  });

  await ensureChantierFolders(martinProjectId).catch(() => null);

  const afterSource = await inventory(SOURCE_PROJECT_ID);
  const afterMartin = await inventory(martinProjectId);
  const martinQuoteAfter = await prisma.commercialQuote.findFirst({
    where: { organizationId: orgId, number: MARTIN_QUOTE_NUMBER },
    select: {
      id: true,
      projectId: true,
      clientExternalOrgId: true,
      siteAddressSnapshot: true,
      currentVersionId: true,
    },
  });
  const quoteDup = await prisma.commercialQuote.count({
    where: { organizationId: orgId, number: MARTIN_QUOTE_NUMBER },
  });

  const verification = {
    martinProjectId,
    sourceProjectKept: afterSource?.project.id === SOURCE_PROJECT_ID,
    sourceStillHasMorelQuote: afterSource?.quotes.some(
      (q) => q.number === MOREL_QUOTE_NUMBER && q.projectId === SOURCE_PROJECT_ID,
    ),
    martinQuoteMoved: martinQuoteAfter?.projectId === martinProjectId,
    martinQuoteClientPreserved:
      martinQuoteAfter?.clientExternalOrgId === MARTIN_CLIENT_ID,
    martinSnapshotAddressPreserved:
      martinQuoteAfter?.siteAddressSnapshot === martinQuote.siteAddressSnapshot,
    martinVersionPreserved:
      martinQuoteAfter?.currentVersionId === martinQuote.currentVersionId,
    noQuoteDuplicate: quoteDup === 1,
    sourceStudyPreserved: (afterSource?.studies.length ?? 0) === before.studies.length,
    sourcePlansPreserved: (afterSource?.plans.length ?? 0) === before.plans.length,
    sourceFollowUpPreserved:
      (afterSource?.followUps.length ?? 0) === before.followUps.length,
    sourceSupplyPreserved: afterSource?.supplyCount === before.supplyCount,
    martinVisitAttached: afterMartin?.visits.some(
      (v) => v.id === MARTIN_VISIT_ID && v.projectId === martinProjectId,
    ),
    photosStillOnVisits:
      (afterSource?.media.length ?? 0) + (afterMartin?.media.length ?? 0) >=
      before.media.length,
    orgQuoteCountUnchanged: afterSource?.orgQuoteCount === before.orgQuoteCount,
    morelCommercialProposalStillNullOnSource:
      afterSource?.project.clientExternalOrgId == null,
    proposedMorelClientNotWritten: MOREL_CLIENT_ID,
  };

  console.log(JSON.stringify({ afterSource, afterMartin, verification }, null, 2));
  const failed = Object.entries(verification).filter(
    ([key, value]) => key !== "proposedMorelClientNotWritten" && value === false,
  );
  if (failed.length) {
    console.error("Vérification APPLY incomplète", failed);
    process.exit(4);
  }
  console.log("APPLY isolé terminé — production non touchée.");
}

main()
  .catch((e) => {
    const msg = e instanceof Error ? e.message : String(e);
    if (msg === "SIMULATED_REPAIR_FAILURE") {
      console.log("Erreur simulée — transaction annulée.");
      process.exit(0);
    }
    console.error(msg);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
