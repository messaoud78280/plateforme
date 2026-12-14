/**
 * Empreinte de contenu pour idempotence — indépendante de l’indentation.
 */
import { createHash } from "crypto";

function canonicalize(value: unknown): unknown {
  if (value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map(canonicalize);
  const o = value as Record<string, unknown>;
  const keys = Object.keys(o).sort();
  const out: Record<string, unknown> = {};
  for (const k of keys) {
    out[k] = canonicalize(o[k]);
  }
  return out;
}

/** Hash SHA-256 du JSON canonique (clés triées). */
export function contentFingerprint(value: unknown): string {
  const canonical = JSON.stringify(canonicalize(value));
  return createHash("sha256").update(canonical).digest("hex");
}

export function extractProposalId(value: unknown): string | null {
  if (!value || typeof value !== "object") return null;
  const o = value as Record<string, unknown>;
  const id = o.proposal_id ?? o.proposalId;
  return typeof id === "string" && id.trim() ? id.trim() : null;
}

export function extractPatchId(value: unknown): string | null {
  if (!value || typeof value !== "object") return null;
  const o = value as Record<string, unknown>;
  const id = o.patch_id ?? o.patchId;
  return typeof id === "string" && id.trim() ? id.trim() : null;
}
