/**
 * Corps d’appel preview/commit du hub ChatGPT.
 * Les modules métré, devis et planning exigent l’empreinte renvoyée
 * par la prévisualisation. Un commit sans cette empreinte est refusé.
 */

export type HubPreviewMeta = {
  sourcesFingerprint: string | null;
  draftHash: string | null;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function firstString(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}

export function extractHubPreviewMeta(data: unknown): HubPreviewMeta {
  const rec = asRecord(data);
  const nested = asRecord(rec?.preview);
  return {
    sourcesFingerprint: firstString(
      rec?.sourcesFingerprint,
      rec?.sourceFingerprint,
      nested?.sourcesFingerprint,
      nested?.sourceFingerprint,
    ),
    draftHash: firstString(rec?.draftHash, nested?.draftHash),
  };
}

export function hubFormatRequiresSourcesFingerprint(format: string): boolean {
  return (
    format === "bework_quote_bundle_v1" ||
    format === "bework_prep_bundle_v1" ||
    format === "bework_takeoff_bundle_v1" ||
    format === "bework_schedule_ai_v2" ||
    format === "bework_schedule_ai_v1"
  );
}

export function buildHubModuleRequestBody(input: {
  format: string;
  mode: "preview" | "commit";
  raw: string;
  projectId: string;
  visitId?: string | null;
  studyId?: string | null;
  section?: string | null;
  entityId?: string | null;
  meta?: HubPreviewMeta | null;
}): Record<string, unknown> {
  const meta = input.meta ?? { sourcesFingerprint: null, draftHash: null };
  if (input.format === "bework_quote_bundle_v1") {
    return {
      raw: input.raw,
      studyId: input.studyId || null,
      sourcesFingerprint: meta.sourcesFingerprint ?? "",
    };
  }
  if (
    input.format === "bework_prep_bundle_v1" ||
    input.format === "bework_takeoff_bundle_v1"
  ) {
    return {
      raw: input.raw,
      visitId: input.visitId || null,
      sourcesFingerprint: meta.sourcesFingerprint ?? "",
    };
  }
  if (
    input.format === "bework_schedule_ai_v2" ||
    input.format === "bework_schedule_ai_v1"
  ) {
    return {
      raw: input.raw,
      studyId: input.studyId || null,
      draftHash: meta.draftHash ?? "",
      sourcesFingerprint: meta.sourcesFingerprint ?? "",
    };
  }
  if (input.format === "bework_patch_v1") {
    return {
      raw: input.raw,
      projectId: input.projectId,
      section: input.section || undefined,
      entityId: input.entityId || undefined,
    };
  }
  return { raw: input.raw };
}

export function hubCommitMissingMetaReason(
  format: string,
  meta: HubPreviewMeta | null | undefined,
): string | null {
  if (!hubFormatRequiresSourcesFingerprint(format)) return null;
  if (!meta?.sourcesFingerprint) {
    return "Empreinte sources manquante — relancez la prévisualisation.";
  }
  if (
    (format === "bework_schedule_ai_v2" || format === "bework_schedule_ai_v1") &&
    !meta.draftHash
  ) {
    return "Empreinte du planning manquante — relancez la prévisualisation.";
  }
  return null;
}
