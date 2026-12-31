/**
 * Phase 9.6 — audit lecture seule des chantiers d’une organisation.
 * Aucune écriture. Ne renseigne pas les clients commerciaux manquants.
 *
 *   ORG_ID=... npx tsx scripts/audit-org-integrity-readonly.ts
 */
import { prisma } from "../src/lib/prisma";
import { evaluateProjectBusinessIntegrity } from "../src/lib/chantier/business-integrity";

async function main() {
  const orgId = process.env.ORG_ID?.trim();
  if (!orgId) {
    console.error("ORG_ID requis");
    process.exit(2);
  }

  const projects = await prisma.project.findMany({
    where: { organizationId: orgId },
    select: {
      id: true,
      title: true,
      organizationId: true,
      clientExternalOrgId: true,
      siteAddress: true,
      siteCity: true,
      clientExternalOrg: { select: { name: true, tradeName: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  const rows = [];
  for (const p of projects) {
    const [visit, quote, followUp, currentPlan] = await Promise.all([
      prisma.siteVisit.findFirst({
        where: { projectId: p.id },
        orderBy: { updatedAt: "desc" },
        select: {
          id: true,
          projectId: true,
          clientName: true,
          siteAddress: true,
          subject: true,
        },
      }),
      prisma.commercialQuote.findFirst({
        where: { projectId: p.id, status: { not: "CANCELLED" } },
        orderBy: { updatedAt: "desc" },
        select: {
          id: true,
          projectId: true,
          status: true,
          clientExternalOrgId: true,
          siteAddressSnapshot: true,
          clientSnapshotJson: true,
        },
      }),
      prisma.followUpSheet.findFirst({
        where: { projectId: p.id },
        orderBy: { updatedAt: "desc" },
        select: { id: true, title: true, prepSchedulePlanId: true },
      }),
      prisma.prepSchedulePlan.findFirst({
        where: { projectId: p.id, status: { not: "ARCHIVED" }, scopeId: null },
        orderBy: { updatedAt: "desc" },
        select: { id: true },
      }),
    ]);

    const snap =
      quote?.clientSnapshotJson && typeof quote.clientSnapshotJson === "object"
        ? (quote.clientSnapshotJson as { name?: string; company?: string })
        : null;

    const report = evaluateProjectBusinessIntegrity({
      organizationId: p.organizationId,
      projectId: p.id,
      clientExternalOrgId: p.clientExternalOrgId,
      commercialClientName:
        p.clientExternalOrg?.tradeName || p.clientExternalOrg?.name || null,
      siteAddress: p.siteAddress,
      siteCity: p.siteCity,
      projectTitle: p.title,
      visit,
      quote: quote
        ? {
            id: quote.id,
            projectId: quote.projectId,
            status: quote.status,
            clientExternalOrgId: quote.clientExternalOrgId,
            clientNameSnapshot: snap?.name || snap?.company || null,
            siteAddressSnapshot: quote.siteAddressSnapshot,
          }
        : null,
      followUp: followUp
        ? {
            id: followUp.id,
            title: followUp.title,
            prepSchedulePlanId: followUp.prepSchedulePlanId,
            planIsCurrent:
              followUp.prepSchedulePlanId && currentPlan
                ? followUp.prepSchedulePlanId === currentPlan.id
                : followUp.prepSchedulePlanId
                  ? false
                  : null,
          }
        : null,
    });

    rows.push({
      projectId: p.id,
      title: p.title,
      clientExternalOrgId: p.clientExternalOrgId,
      overall: report.overall,
      findings: report.findings.map((f) => f.code),
    });
  }

  console.log(
    JSON.stringify(
      {
        organizationId: orgId,
        projectCount: rows.length,
        missingCommercialClient: rows.filter((r) => !r.clientExternalOrgId).length,
        rows,
      },
      null,
      2,
    ),
  );
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
