/**
 * Phase 4 — P0.1 / P0.4 — scénarios d’intégrité (données fictives isolées).
 * Exécution : node --import tsx src/lib/chantier/phase4-integrity-p0.test.ts
 *
 * Aucune écriture DB. Aucune donnée MOREL / production.
 */
import assert from "node:assert/strict";
import {
  resolveProjectVisit,
  resolveProjectQuote,
  suggestOrphanVisitsForProject,
  visitSharesSite,
  type PreparationVisit,
  type PreparationQuote,
} from "@/lib/chantier/preparation-inputs";
import {
  assertSameOrganization,
  assertSameProject,
  sameId,
} from "@/lib/chantier/project-binding";
import {
  validatePatchAgainstChatgptContext,
  validatePatchContext,
} from "@/lib/bework-patch/validate-context";
import { parseBeworkPatch } from "@/lib/bework-patch/parse";
import { buildChatgptContextSkeleton } from "@/lib/bework-patch/context";
import { isQuoteProtected } from "@/lib/bework-patch/impact/protection";

const results: Array<{
  id: string;
  title: string;
  expected: string;
  before: string;
  after: string;
  status: "PASS" | "FAIL";
  detail?: string;
}> = [];

function record(
  id: string,
  title: string,
  expected: string,
  before: string,
  fn: () => void,
) {
  try {
    fn();
    results.push({
      id,
      title,
      expected,
      before,
      after: "Comportement conforme",
      status: "PASS",
    });
    console.log(`PASS ${id} — ${title}`);
  } catch (e) {
    const detail = e instanceof Error ? e.message : String(e);
    results.push({
      id,
      title,
      expected,
      before,
      after: "Échec",
      status: "FAIL",
      detail,
    });
    console.error(`FAIL ${id} — ${title}: ${detail}`);
  }
}

const clientDupont = "client-dupont";
const orgA = "org-test-a";
const orgB = "org-test-b";

const projectA1 = {
  id: "proj-a1",
  title: "Rénovation cuisine",
  siteAddress: "12 rue Victor Hugo 75001 Paris",
  siteCity: "Paris",
  clientId: clientDupont,
};
const projectA2 = {
  id: "proj-a2",
  title: "Rénovation salle de bains",
  siteAddress: "45 avenue de la République 75011 Paris",
  siteCity: "Paris",
  clientId: clientDupont,
};
const projectSameAddr = {
  id: "proj-same-addr",
  title: "Extension R+1",
  siteAddress: "12 rue Victor Hugo 75001 Paris",
  siteCity: "Paris",
  clientId: "client-autre",
};
const projectSameTitle = {
  id: "proj-same-title",
  title: "Rénovation cuisine",
  siteAddress: "8 chemin des Vignes 69003 Lyon",
  siteCity: "Lyon",
  clientId: "client-lyon",
};

const visitOrphan: PreparationVisit = {
  id: "visit-orphan",
  status: "IN_PROGRESS",
  projectId: null,
  commercialQuoteId: null,
  siteAddress: "12 rue Victor Hugo 75001 Paris",
  subject: "Rénovation cuisine",
  clientNeed: "Cuisine complète",
};

const visitLinkedA1: PreparationVisit = {
  id: "visit-a1",
  status: "DONE",
  projectId: projectA1.id,
  commercialQuoteId: null,
  siteAddress: projectA1.siteAddress,
  subject: "Visite A1",
  clientNeed: null,
};

const visitLinkedA2: PreparationVisit = {
  id: "visit-a2",
  status: "SCHEDULED",
  projectId: projectA2.id,
  commercialQuoteId: null,
  siteAddress: projectA2.siteAddress,
  subject: "Visite A2",
  clientNeed: null,
};

const quoteA1: PreparationQuote = {
  id: "quote-a1",
  status: "DRAFT",
  isDemonstration: false,
  projectId: projectA1.id,
  sourcePrepStudyId: null,
  subject: "Devis cuisine",
};

function takeoffPatch(opts: {
  projectId: string;
  entityId: string;
  baseVersion: number;
  patchId?: string;
  targetProjectId?: string;
}) {
  return {
    type: "bework_patch_v1",
    schema_version: 1,
    patch_id: opts.patchId ?? `patch_${opts.projectId}_${opts.baseVersion}`,
    origin: {
      section: "TAKEOFF",
      project_id: opts.projectId,
      entity_id: opts.entityId,
      base_version: opts.baseVersion,
    },
    change_intent: "TECHNICAL_CORRECTION",
    reason: "Correction test phase 4",
    operations: [
      {
        op: "update_line",
        target: {
          entity_type: "PREP_LINE",
          study_id: opts.entityId,
          line_id: "line-1",
          line_code: "F01",
          project_id: opts.targetProjectId ?? opts.projectId,
        },
        changes: { designation: "Fondations — corrigé" },
      },
    ],
  };
}

function takeoffContext(opts: {
  orgId: string;
  projectId: string;
  entityId: string;
  version: number;
}) {
  const skeleton = buildChatgptContextSkeleton({
    section: "TAKEOFF",
    project: { id: opts.projectId, title: "Chantier test" },
    target: {
      entity_type: "PREP_STUDY",
      id: opts.entityId,
      version: opts.version,
      code: "METRE",
      base_version: opts.version,
    },
  });
  return {
    ...skeleton,
    organization: { id: opts.orgId, name: "Org test" },
  };
}

// ─── TEST 01 — Deux chantiers même client ───
record(
  "TEST 01",
  "Deux chantiers différents pour un même client",
  "Chaque chantier ne résout que sa visite liée par ID",
  "Avant : risque de fusion via adresse/titre si orpheline",
  () => {
    assert.equal(projectA1.clientId, projectA2.clientId);
    const v1 = resolveProjectVisit({
      projectId: projectA1.id,
      siteAddress: projectA1.siteAddress,
      siteCity: projectA1.siteCity,
      title: projectA1.title,
      quotes: [quoteA1],
      visits: [visitLinkedA1, visitLinkedA2, visitOrphan],
    });
    const v2 = resolveProjectVisit({
      projectId: projectA2.id,
      siteAddress: projectA2.siteAddress,
      siteCity: projectA2.siteCity,
      title: projectA2.title,
      quotes: [],
      visits: [visitLinkedA1, visitLinkedA2, visitOrphan],
    });
    assert.equal(v1?.id, "visit-a1");
    assert.equal(v2?.id, "visit-a2");
    assert.notEqual(v1?.id, v2?.id);
  },
);

// ─── TEST 02 — Même adresse ───
record(
  "TEST 02",
  "Deux chantiers à la même adresse",
  "Pas de rattachement auto de la visite orpheline malgré adresse identique",
  "Avant : resolveProjectVisit pouvait rattacher via visitSharesSite",
  () => {
    assert.ok(
      visitSharesSite(
        { siteAddress: projectA1.siteAddress, siteCity: projectA1.siteCity },
        visitOrphan,
      ),
    );
    assert.ok(
      visitSharesSite(
        {
          siteAddress: projectSameAddr.siteAddress,
          siteCity: projectSameAddr.siteCity,
        },
        visitOrphan,
      ),
    );
    const resolved = resolveProjectVisit({
      projectId: projectSameAddr.id,
      siteAddress: projectSameAddr.siteAddress,
      siteCity: projectSameAddr.siteCity,
      title: projectSameAddr.title,
      quotes: [],
      visits: [visitOrphan],
    });
    assert.equal(resolved, null);
    const suggestions = suggestOrphanVisitsForProject({
      projectId: projectSameAddr.id,
      siteAddress: projectSameAddr.siteAddress,
      siteCity: projectSameAddr.siteCity,
      title: projectSameAddr.title,
      quotes: [],
      visits: [visitOrphan],
    });
    assert.equal(suggestions[0]?.id, "visit-orphan");
  },
);

// ─── TEST 03 — Même intitulé ───
record(
  "TEST 03",
  "Deux chantiers portant le même intitulé",
  "Titre identique ≠ rattachement ; résolution ID uniquement",
  "Avant : tokens du titre pouvaient sélectionner une visite orpheline",
  () => {
    assert.equal(projectA1.title, projectSameTitle.title);
    const resolved = resolveProjectVisit({
      projectId: projectSameTitle.id,
      siteAddress: projectSameTitle.siteAddress,
      siteCity: projectSameTitle.siteCity,
      title: projectSameTitle.title,
      quotes: [],
      visits: [visitOrphan],
    });
    assert.equal(resolved, null);
  },
);

// ─── TEST 04 — Visite sans chantier ───
record(
  "TEST 04",
  "Une visite sans chantier associé",
  "Reste orpheline ; création / édition visite autonome autorisée (projectId null)",
  "Avant : pouvait être absorbée par un chantier via adresse",
  () => {
    const resolved = resolveProjectVisit({
      projectId: projectA1.id,
      siteAddress: projectA1.siteAddress,
      siteCity: projectA1.siteCity,
      title: projectA1.title,
      quotes: [],
      visits: [visitOrphan],
    });
    assert.equal(resolved, null);
    const standalone = assertSameProject({
      openProjectId: null,
      candidateProjectId: null,
      allowBothMissing: true,
    });
    assert.equal(standalone.ok, true);
  },
);

// ─── TEST 05 — Visite d’un autre chantier ───
record(
  "TEST 05",
  "Une visite associée à un chantier différent",
  "Ne remonte pas sur le chantier ouvert",
  "Avant : filtre projectId déjà présent, mais flou adresse pouvait polluer",
  () => {
    const resolved = resolveProjectVisit({
      projectId: projectA1.id,
      quotes: [],
      visits: [visitLinkedA2],
    });
    assert.equal(resolved, null);
  },
);

// ─── TEST 06 — Patch d’un autre chantier ───
record(
  "TEST 06",
  "Un patch ChatGPT provenant d’un autre chantier",
  "PROJECT_MISMATCH — refus avant écriture",
  "Déjà partiellement protégé ; messages renforcés P0.4",
  () => {
    const raw = takeoffPatch({
      projectId: projectA2.id,
      entityId: "study-a2",
      baseVersion: 3,
    });
    const parsed = parseBeworkPatch(raw);
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    const v = validatePatchContext(parsed.patch, {
      organizationId: orgA,
      projectId: projectA1.id,
      currentVersion: 3,
    });
    assert.equal(v.ok, false);
    assert.equal(v.code, "PROJECT_MISMATCH");
  },
);

// ─── TEST 07 — Ancienne version métré ───
record(
  "TEST 07",
  "Un patch provenant d’une ancienne version du métré",
  "VERSION_CONFLICT — demander un nouveau contexte",
  "Déjà protégé via base_version",
  () => {
    const raw = takeoffPatch({
      projectId: projectA1.id,
      entityId: "study-a1",
      baseVersion: 2,
    });
    const parsed = parseBeworkPatch(raw);
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    const v = validatePatchContext(parsed.patch, {
      organizationId: orgA,
      projectId: projectA1.id,
      currentVersion: 5,
    });
    assert.equal(v.ok, false);
    assert.equal(v.code, "VERSION_CONFLICT");
  },
);

// ─── TEST 08 — Double application ───
record(
  "TEST 08",
  "Deux applications successives du même patch",
  "DUPLICATE_PATCH au second passage",
  "Déjà protégé via appliedPatchIds / BeworkUniversalPatch",
  () => {
    const raw = takeoffPatch({
      projectId: projectA1.id,
      entityId: "study-a1",
      baseVersion: 4,
      patchId: "patch_dup_once",
    });
    const parsed = parseBeworkPatch(raw);
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    const first = validatePatchContext(parsed.patch, {
      organizationId: orgA,
      projectId: projectA1.id,
      currentVersion: 4,
      appliedPatchIds: [],
    });
    assert.equal(first.ok, true);
    const second = validatePatchContext(parsed.patch, {
      organizationId: orgA,
      projectId: projectA1.id,
      currentVersion: 4,
      appliedPatchIds: ["patch_dup_once"],
    });
    assert.equal(second.ok, false);
    assert.equal(second.code, "DUPLICATE_PATCH");
  },
);

// ─── TEST 09 — Modif manuelle entre preview et commit ───
record(
  "TEST 09",
  "Document modifié manuellement entre prévisualisation et validation",
  "VERSION_CONFLICT si base_version obsolète (équivalent PREVIEW_STALE côté commit)",
  "Fingerprint déjà recalculé au commit ; ici on vérifie le garde version",
  () => {
    const raw = takeoffPatch({
      projectId: projectA1.id,
      entityId: "study-a1",
      baseVersion: 4,
      patchId: "patch_stale_preview",
    });
    const parsed = parseBeworkPatch(raw);
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    const stillFresh = validatePatchContext(parsed.patch, {
      organizationId: orgA,
      projectId: projectA1.id,
      currentVersion: 4,
    });
    assert.equal(stillFresh.ok, true);
    const afterManualEdit = validatePatchContext(parsed.patch, {
      organizationId: orgA,
      projectId: projectA1.id,
      currentVersion: 5,
    });
    assert.equal(afterManualEdit.ok, false);
    assert.equal(afterManualEdit.code, "VERSION_CONFLICT");
  },
);

// ─── TEST 10 — Devis accepté ───
record(
  "TEST 10",
  "Modification sur un devis déjà accepté",
  "Devis protégé (isQuoteProtected) — pas d’écrasement silencieux",
  "Protection déjà active Impact Engine / commit",
  () => {
    assert.equal(isQuoteProtected("ACCEPTED"), true);
    assert.equal(isQuoteProtected("DRAFT"), false);
    assert.equal(isQuoteProtected("SENT"), true);
  },
);

// ─── TEST 11 — Plusieurs lots ───
record(
  "TEST 11",
  "Un chantier comprenant plusieurs lots",
  "Devis résolu via referenceQuoteId de scope ; pas le « premier » devis",
  "Avant : fallback premier devis non annulé si plusieurs",
  () => {
    const scopes = [
      {
        id: "scope-fond",
        referenceStudyId: "study-fond",
        referenceQuoteId: "quote-fond",
      },
      {
        id: "scope-elec",
        referenceStudyId: "study-elec",
        referenceQuoteId: "quote-elec",
      },
    ];
    const quotes: PreparationQuote[] = [
      {
        id: "quote-fond",
        status: "DRAFT",
        isDemonstration: false,
        projectId: projectA1.id,
        sourcePrepStudyId: "study-fond",
        subject: "Fondations",
      },
      {
        id: "quote-elec",
        status: "DRAFT",
        isDemonstration: false,
        projectId: projectA1.id,
        sourcePrepStudyId: "study-elec",
        subject: "Électricité",
      },
    ];
    const q = resolveProjectQuote({ quotes, scopes });
    assert.equal(q?.id, "quote-fond");

    const ambiguous = resolveProjectQuote({
      quotes,
      scopes: [
        { id: "s1", referenceStudyId: null, referenceQuoteId: null },
        { id: "s2", referenceStudyId: null, referenceQuoteId: null },
      ],
    });
    assert.equal(ambiguous, null);
  },
);

// ─── TEST 12 — Fiche suivi / ancienne révision ───
record(
  "TEST 12",
  "Ancienne fiche de suivi associée à une ancienne révision planning",
  "Conflit de version si base_version obsolète ; pas de mélange ID",
  "Versioning déjà strict sur FOLLOW_UP / PLANNING",
  () => {
    const raw = {
      type: "bework_patch_v1",
      schema_version: 1,
      patch_id: "patch_followup_old",
      origin: {
        section: "FOLLOW_UP",
        project_id: projectA1.id,
        entity_id: "sheet-old",
        base_version: 1,
      },
      change_intent: "ADMINISTRATIVE_UPDATE",
      reason: "Avancement",
      operations: [
        {
          op: "update_follow_up",
          target: {
            entity_type: "FOLLOW_UP_SHEET",
            id: "sheet-old",
            project_id: projectA1.id,
          },
          changes: { notes: "Note sur ancienne révision" },
        },
      ],
    };
    const parsed = parseBeworkPatch(raw);
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    const v = validatePatchContext(parsed.patch, {
      organizationId: orgA,
      projectId: projectA1.id,
      currentVersion: 4,
    });
    assert.equal(v.ok, false);
    assert.equal(v.code, "VERSION_CONFLICT");
  },
);

// ─── TEST 13 — Chantier vierge ───
record(
  "TEST 13",
  "Création d’un nouveau chantier entièrement vierge",
  "Aucune visite / devis hérités d’un autre chantier",
  "Avant : adresse partagée pouvait importer une visite orpheline",
  () => {
    const blank = resolveProjectVisit({
      projectId: "proj-blank",
      siteAddress: projectA1.siteAddress,
      siteCity: projectA1.siteCity,
      title: projectA1.title,
      quotes: [],
      visits: [visitOrphan, visitLinkedA1, visitLinkedA2],
    });
    assert.equal(blank, null);
    const q = resolveProjectQuote({
      quotes: [],
      scopes: [],
    });
    assert.equal(q, null);
  },
);

// ─── TEST 14 — Cross-organisation ───
record(
  "TEST 14",
  "Tentative de rattachement entre deux organisations",
  "ORGANIZATION_MISMATCH / CROSS_TENANT",
  "Contrôle session ↔ contexte désormais explicite",
  () => {
    const org = assertSameOrganization({
      sessionOrgId: orgA,
      candidateOrgId: orgB,
    });
    assert.equal(org.ok, false);
    if (!org.ok) assert.equal(org.code, "CROSS_TENANT");

    const ctx = takeoffContext({
      orgId: orgB,
      projectId: projectA1.id,
      entityId: "study-a1",
      version: 4,
    });
    const raw = takeoffPatch({
      projectId: projectA1.id,
      entityId: "study-a1",
      baseVersion: 4,
      patchId: "patch_cross_org",
    });
    const parsed = parseBeworkPatch(raw);
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    const v = validatePatchAgainstChatgptContext(parsed.patch, ctx, {
      sessionOrganizationId: orgA,
    });
    assert.equal(v.ok, false);
    assert.equal(v.code, "ORGANIZATION_MISMATCH");
  },
);

// ─── TEST 15 — Non-régression 32 postes (fictif) ───
record(
  "TEST 15",
  "Non-régression chaîne 32 postes (données fictives)",
  "IDs study/quote/plan stables ; pas de fusion cross-chantier ; 32 lignes intactes en référence",
  "Cas démo réel non modifié ; reproduction isolée",
  () => {
    const demoProjectId = "proj-demo-32";
    const lines = Array.from({ length: 32 }, (_, i) => ({
      id: `line-${i + 1}`,
      code: `P${String(i + 1).padStart(2, "0")}`,
    }));
    assert.equal(lines.length, 32);
    const visit: PreparationVisit = {
      id: "visit-demo-32",
      status: "READY_TO_QUOTE",
      projectId: demoProjectId,
      commercialQuoteId: "quote-demo-32",
      siteAddress: "4 rue de la pomelle",
      subject: "Démo 32 postes",
      clientNeed: null,
    };
    const resolved = resolveProjectVisit({
      projectId: demoProjectId,
      quotes: [
        {
          id: "quote-demo-32",
          status: "VALIDATED",
          isDemonstration: true,
          projectId: demoProjectId,
          sourcePrepStudyId: "study-demo-32",
          subject: "Démo",
        },
      ],
      visits: [visit, visitOrphan, visitLinkedA1],
    });
    assert.equal(resolved?.id, "visit-demo-32");
    assert.ok(sameId(resolved?.projectId, demoProjectId));
    assert.ok(!sameId(resolved?.projectId, projectA1.id));

    const allowed = lines.map((l) => l.id);
    const raw = takeoffPatch({
      projectId: demoProjectId,
      entityId: "study-demo-32",
      baseVersion: 4,
      patchId: "patch_demo_32",
    });
    const parsed = parseBeworkPatch(raw);
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    const okInScope = validatePatchContext(parsed.patch, {
      organizationId: orgA,
      projectId: demoProjectId,
      currentVersion: 4,
      allowedTargetIds: allowed,
    });
    assert.equal(okInScope.ok, true);

    const foreign = parseBeworkPatch({
      ...raw,
      patch_id: "patch_demo_32_foreign",
      operations: [
        {
          op: "update_line",
          target: {
            entity_type: "PREP_LINE",
            study_id: "study-demo-32",
            line_id: "line-foreign-other-project",
            line_code: "XX",
          },
          changes: { designation: "Intrus" },
        },
      ],
    });
    assert.equal(foreign.ok, true);
    if (!foreign.ok) return;
    const out = validatePatchContext(foreign.patch, {
      organizationId: orgA,
      projectId: demoProjectId,
      currentVersion: 4,
      allowedTargetIds: allowed,
    });
    assert.equal(out.ok, false);
  },
);

const failed = results.filter((r) => r.status === "FAIL");
console.log("\n=== Synthèse Phase 4 P0 ===");
for (const r of results) {
  console.log(
    `${r.status}\t${r.id}\t${r.title}${r.detail ? ` — ${r.detail}` : ""}`,
  );
}
console.log(
  `\n${results.length - failed.length}/${results.length} scénarios PASS`,
);

if (failed.length) {
  process.exitCode = 1;
} else {
  console.log("phase4-integrity-p0.test.ts ok");
}
