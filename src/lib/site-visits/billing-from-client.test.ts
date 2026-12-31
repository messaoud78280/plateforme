/**
 * Phase 9.1 — adresse de facturation distincte sur visite.
 * Deux chantiers fictifs. Aucune écriture.
 *
 * node --import tsx src/lib/site-visits/billing-from-client.test.ts
 */
import assert from "node:assert/strict";
import {
  applyCommercialBillingToVisitPrep,
  commercialBillingDiffersFromSite,
} from "./billing-from-client";

const chantierA = {
  siteAddress: "5 rue du Chantier, Guyancourt",
  commercial: {
    address: "10 rue de facturation",
    zipCode: null,
    city: "Guyancourt",
  },
};
const chantierB = {
  siteAddress: "88 avenue Distincte, Massy",
  commercial: {
    address: "88 avenue Distincte",
    zipCode: null,
    city: "Massy",
  },
};

assert.equal(
  commercialBillingDiffersFromSite({
    siteAddress: chantierA.siteAddress,
    commercial: chantierA.commercial,
  }),
  true,
);
assert.equal(
  commercialBillingDiffersFromSite({
    siteAddress: chantierB.siteAddress,
    commercial: chantierB.commercial,
  }),
  false,
);

{
  const prep = applyCommercialBillingToVisitPrep({
    siteAddress: chantierA.siteAddress,
    prep: { city: "Guyancourt", billingSameAsSite: true },
    commercial: chantierA.commercial,
  });
  assert.equal(prep?.billingSameAsSite, false);
  assert.equal(prep?.clientAddress, "10 rue de facturation");
  assert.equal(prep?.clientCity, "Guyancourt");
}

{
  const prep = applyCommercialBillingToVisitPrep({
    siteAddress: chantierB.siteAddress,
    prep: { city: "Massy" },
    commercial: chantierB.commercial,
  });
  assert.equal(prep?.billingSameAsSite, undefined);
  assert.equal(prep?.clientAddress, undefined);
}

{
  const kept = applyCommercialBillingToVisitPrep({
    siteAddress: chantierA.siteAddress,
    prep: {
      clientAddress: "12 rue saisie par le conducteur",
      billingSameAsSite: false,
    },
    commercial: chantierA.commercial,
  });
  assert.equal(kept?.clientAddress, "12 rue saisie par le conducteur");
}

console.log("ok — facturation visite chantier A distincte / chantier B alignée");
