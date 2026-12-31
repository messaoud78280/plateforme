/**
 * Phase 9.1 — visite isolée : facturation distincte recopiée à la création.
 * Base isolée uniquement. Deux chantiers fictifs de contrôle dans le test unitaire.
 */
import { prisma } from "../src/lib/prisma";
import { createSiteVisit } from "../src/lib/site-visits/service";

const url = process.env.DATABASE_URL ?? "";
if (!url.includes("127.0.0.1:55432") && !url.includes("localhost:55432")) {
  throw new Error("REFUS : ce test n’écrit que sur la base isolée 55432.");
}

async function main() {
  const visit = await createSiteVisit({
    organizationId: "cmt2nx23j00021k6btoov39gr",
    actorUserId: "phase91isolateduser0001",
    clientName: "Client Recette Phase 9.1",
    clientExternalOrgId: "cmya5fwxs00068357m4eoyj03",
    projectId: "cmya5h46c000a8357wpu2c9no",
    siteAddress: "5 rue du Chantier, Guyancourt",
    subject: "Visite facturation distincte Phase 9.1",
    prep: { city: "Guyancourt" },
  });
  if (visit.prep?.billingSameAsSite !== false) {
    throw new Error("billingSameAsSite devrait être false");
  }
  if (visit.prep?.clientAddress !== "10 rue de facturation") {
    throw new Error(`adresse facturation inattendue: ${visit.prep?.clientAddress}`);
  }
  if (visit.siteAddress !== "5 rue du Chantier, Guyancourt") {
    throw new Error("l’adresse chantier a été écrasée");
  }
  console.log("ok — visite isolée conserve le site et recopie la facturation", visit.id);
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
