/**
 * Normalisation des sources plan — calcul pur, sans I/O.
 * Importable côté client : le dossier chantier ne doit pas tirer Prisma dans le navigateur.
 */
import type { PrepSource } from "@/lib/preparation/types";

export const PREP_STUDY_FILE_LINK = "PREP_STUDY";

export type ResolvedPlanSourceFile = {
  id: string;
  name: string;
  fileUrl: string | null;
  mimeType: string | null;
  status: string;
  documentType: string | null;
  versionLabel: string | null;
  indice: string | null;
  documentDate: string | null;
  category: string | null;
  isCurrentVersion: boolean;
  previewHref: string;
};

export type ResolvedPlanSource = {
  source: PrepSource;
  file: ResolvedPlanSourceFile | null;
  /** Métadonnée présente mais aucun fichier GED rattaché. */
  fileMissing: boolean;
  displayTitle: string;
  revisionLabel: string | null;
};

function asSources(raw: unknown): PrepSource[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item, i) => {
    const o = item && typeof item === "object" && !Array.isArray(item)
      ? (item as Record<string, unknown>)
      : {};
    const str = (v: unknown) =>
      typeof v === "string" && v.trim() ? v.trim() : null;
    return {
      id: str(o.id) ?? `SRC-${i + 1}`,
      filename: str(o.filename),
      planNumber: str(o.planNumber) ?? str(o.plan_number),
      title: str(o.title),
      revision: str(o.revision),
      scale: str(o.scale),
      page: typeof o.page === "number" ? o.page : null,
      isRaster: typeof o.isRaster === "boolean" ? o.isRaster : typeof o.is_raster === "boolean" ? o.is_raster : null,
      legibility: str(o.legibility),
      note: str(o.note),
      chantierFileId: str(o.chantierFileId) ?? str(o.chantier_file_id),
    };
  });
}

export function normalizePrepSources(raw: unknown): PrepSource[] {
  return asSources(raw);
}

export function primaryPrepSource(raw: unknown): PrepSource | null {
  return asSources(raw)[0] ?? null;
}

export function planSourceDisplayTitle(source: PrepSource): string {
  if (source.planNumber && source.title) {
    return `Plan d'exécution ${source.planNumber}`;
  }
  if (source.planNumber) return `Plan d'exécution ${source.planNumber}`;
  if (source.title) return source.title;
  if (source.filename) return source.filename;
  return "Plan source";
}

export function planSourceRevisionLabel(source: PrepSource, file: ResolvedPlanSourceFile | null): string | null {
  if (source.revision) return source.revision;
  if (file?.indice) return file.indice;
  if (file?.versionLabel && file.versionLabel !== "1") return file.versionLabel;
  return null;
}
