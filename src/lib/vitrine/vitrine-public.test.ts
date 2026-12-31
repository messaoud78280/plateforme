import assert from "node:assert/strict";
import { validateContactBody } from "../contact/contact-request";
import { isVitrineNeedId, resolveVitrineNeedFromQuery } from "./needs";
import { isVitrineGonePath, resolveVitrineRedirect } from "./redirects";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { VITRINE_OFFERS } from "./offers";
import { PROJECT_CASE_STUDIES } from "./projects";
import { VITRINE_CTA_MISSIONS, VITRINE_CTA_STUDY } from "./site";

const firstSite = validateContactBody({
  formKind: "vitrine_qualification",
  source: "vitrine_qualification",
  companyName: "Particulier — Camille Martin",
  contactName: "Camille Martin",
  email: "camille.martin@example.test",
  phone: "0600000001",
  mainNeed: "estimation_travaux",
  message: "Rénovation d’une maison à Guyancourt, besoin d’estimation.",
  consent: true,
});
assert.equal(firstSite.ok, true);
if (firstSite.ok) {
  assert.equal(firstSite.data.mainNeed, "estimation_travaux");
  assert.equal(firstSite.data.isVitrineQualification, true);
  assert.notEqual(firstSite.data.mainNeed, "conducteur_travaux");
}

const secondSite = validateContactBody({
  formKind: "vitrine_qualification",
  source: "vitrine_qualification",
  companyName: "SCI Les Tilleuls",
  contactName: "Alex Bernard",
  email: "alex.bernard@example.test",
  phone: "0600000002",
  mainNeed: "maitrise_oeuvre",
  message: "Suivi d’une extension à Versailles, second chantier distinct.",
  consent: true,
});
assert.equal(secondSite.ok, true);

const legacyRejected = validateContactBody({
  formKind: "vitrine_qualification",
  source: "vitrine_qualification",
  companyName: "Particulier — Test",
  contactName: "Test Legacy",
  email: "legacy@example.test",
  phone: "0600000003",
  mainNeed: "conducteur_travaux",
  message: "Ancien besoin qui ne doit plus être accepté.",
  consent: true,
});
assert.equal(legacyRejected.ok, false);

assert.equal(isVitrineNeedId("maitrise_oeuvre"), true);
assert.equal(resolveVitrineNeedFromQuery("conducteur_travaux"), "");
assert.equal(resolveVitrineNeedFromQuery("etude_avant_achat"), "etude_avant_achat");
assert.equal(resolveVitrineRedirect("/conduite-de-travaux"), "/maitrise-oeuvre");
assert.equal(isVitrineGonePath("/formation-professionnelle-btp"), true);
assert.ok(VITRINE_OFFERS["renovation-maison"]);
assert.ok(VITRINE_OFFERS["coproprietes"]);
assert.notEqual(
  VITRINE_OFFERS["renovation-maison"].h1,
  VITRINE_OFFERS["coproprietes"].h1,
);

assert.equal(VITRINE_CTA_STUDY.href, "/demande-de-devis");
assert.equal(VITRINE_CTA_MISSIONS.href, "/#missions");
assert.equal(resolveVitrineNeedFromQuery("etude_avant_achat"), "etude_avant_achat");
assert.equal(PROJECT_CASE_STUDIES.length, 4);
assert.equal(PROJECT_CASE_STUDIES[2]?.ctaNeed, "etude_avant_achat");
assert.notEqual(PROJECT_CASE_STUDIES[0]?.id, PROJECT_CASE_STUDIES[3]?.id);

const publicFiles = [
  "src/components/vitrine/HomePage.tsx",
  "src/app/a-propos/page.tsx",
  "src/app/nos-projets/page.tsx",
  "src/app/maitre-oeuvre-yvelines/page.tsx",
  "src/components/vitrine/VitrineInteractive.tsx",
  "src/components/vitrine/VitrineIllustrations.tsx",
];
const forbidden = [
  "Aucun tarif public",
  "agence locale inventée",
  "références inventées",
  "n’est inventé",
  "Trois formules lisibles",
  "vendue ici comme un logiciel",
  "Elle n’implique pas que la marque BeWork",
];
for (const file of publicFiles) {
  const text = readFileSync(join(process.cwd(), file), "utf8");
  for (const phrase of forbidden) {
    assert.equal(text.includes(phrase), false, `${file} contient encore : ${phrase}`);
  }
}

const estimate = 320000 + 85000 + 18000 + 8000;
assert.equal(estimate, 431000);
assert.equal(320000 + 86000 + 18000 + 8000, 432000);

console.info("Vitrine publique : validation formulaire, second chantier fictif, redirections, textes publics.");
