import assert from "node:assert/strict";
import sitemap from "../src/app/sitemap";
import robots from "../src/app/robots";
import { VITRINE_OFFERS } from "../src/lib/vitrine/offers";
import { VITRINE_PUBLIC_PATHS } from "../src/lib/vitrine/site";
import {
  isBeworkFormationBtpAllowlisted,
  isBeworkFormationCommercialPath,
  isBeworkV3ConfidentialPath,
  resolveLegacyMarketingRedirect,
} from "../src/lib/bework-v3-public-gate";
import { isVitrineGonePath, resolveVitrineRedirect } from "../src/lib/vitrine/redirects";
import { getIndexNowPriorityUrls } from "../src/lib/seo-ai-discovery";
import { SITE_URL } from "../src/lib/site";

const sitemapEntries = sitemap();
const sitemapUrls = sitemapEntries.map((entry) => entry.url);
assert.equal(new Set(sitemapUrls).size, sitemapUrls.length, "Le sitemap contient des doublons.");
assert.ok(
  sitemapUrls.every((url) => url.startsWith(`${SITE_URL}/`) || url === SITE_URL),
  "Toutes les URLs du sitemap doivent utiliser le domaine canonique.",
);
assert.ok(
  sitemapUrls.every((url) => {
    const pathname = new URL(url).pathname;
    return !["/dashboard", "/admin", "/connexion", "/api/"].some(
      (prefix) =>
        pathname === prefix.replace(/\/$/, "") || pathname.startsWith(prefix),
    );
  }),
  "Le sitemap ne doit contenir aucune route privée.",
);

for (const required of [
  "/",
  "/maitrise-oeuvre",
  "/estimation-travaux",
  "/estimation-travaux-avant-achat",
  "/maitre-oeuvre-yvelines",
  "/demande-de-devis",
]) {
  assert.ok(
    sitemapUrls.includes(`${SITE_URL}${required === "/" ? "" : required}`) ||
      sitemapUrls.includes(`${SITE_URL}${required}`),
    `Sitemap doit inclure ${required}`,
  );
}

assert.equal(
  sitemapUrls.some((url) => url.includes("conduite-de-travaux") || url.includes("formation") || url.includes("equipes-tp-vrd")),
  false,
  "Le sitemap ne doit plus indexer les anciennes offres.",
);

const robotsConfig = robots();
const robotsRules = Array.isArray(robotsConfig.rules)
  ? robotsConfig.rules
  : [robotsConfig.rules];
assert.ok(robotsRules.length > 1, "robots.txt doit exposer plusieurs user-agents.");

const disallow = robotsRules.flatMap((rule) => {
  if (!rule?.disallow) return [];
  return Array.isArray(rule.disallow) ? rule.disallow : [rule.disallow];
});

for (const privatePath of ["/admin", "/dashboard", "/api/"]) {
  assert.ok(disallow.includes(privatePath), `${privatePath} doit être bloqué dans robots.txt.`);
}

const pageDescriptions = Object.values(VITRINE_OFFERS).map((page) => page.description);
assert.equal(new Set(pageDescriptions).size, pageDescriptions.length, "Descriptions uniques.");
for (const description of pageDescriptions) {
  assert.ok(
    description.length >= 80 && description.length <= 170,
    `Meta description hors plage utile : ${description.length} caractères — ${description.slice(0, 40)}…`,
  );
}

assert.equal(isBeworkFormationCommercialPath("/formation"), true);
assert.equal(isBeworkFormationBtpAllowlisted("/formation-conducteur-de-travaux"), false);
assert.equal(isVitrineGonePath("/formation-professionnelle-btp"), true);
assert.equal(isVitrineGonePath("/organisme-formation"), true);
assert.equal(resolveVitrineRedirect("/conduite-de-travaux"), "/maitrise-oeuvre");
assert.equal(resolveVitrineRedirect("/equipes-tp-vrd"), "/terrassement-vrd");
assert.equal(resolveLegacyMarketingRedirect("/tarifs"), "/demande-de-devis");
assert.equal(resolveLegacyMarketingRedirect("/faq"), "/contact");
assert.equal(isBeworkV3ConfidentialPath("/programmes/programme-bework-7h.pdf"), true);

const indexNow = getIndexNowPriorityUrls();
assert.ok(indexNow.some((u) => u.endsWith("/maitrise-oeuvre")));
assert.ok(indexNow.some((u) => u.endsWith("/maitre-oeuvre-yvelines")));
assert.equal(indexNow.some((u) => u.endsWith("/conduite-de-travaux")), false);

assert.ok(VITRINE_PUBLIC_PATHS.includes("/dashboard") === false);

console.info(
  `SEO public vitrine : ${sitemapEntries.length} URLs, ${Object.keys(VITRINE_OFFERS).length} pages offre, IndexNow ${indexNow.length} URLs.`,
);
