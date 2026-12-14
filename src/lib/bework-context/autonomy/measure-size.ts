/**
 * Mesure taille contexte + estimation tokens.
 * Méthode tokens : approximation 1 token ≈ 4 caractères UTF-16 code units
 * (heuristique courante type OpenAI, NON exacte — à titre indicatif).
 */
import {
  CONTEXT_SIZE_HARD_WARN_BYTES,
  CONTEXT_SIZE_SOFT_WARN_BYTES,
  type BeworkDetailLevel,
} from "./detail-levels";

export type ContextSizeReport = {
  chars: number;
  bytes_utf8: number;
  estimated_tokens: number;
  token_method:
    | "approx_chars_div_4_utf16";
  soft_warn: boolean;
  hard_warn: boolean;
  warnings: string[];
};

export function measureClipboardText(text: string): ContextSizeReport {
  const chars = text.length;
  const bytes_utf8 = Buffer.byteLength(text, "utf8");
  const estimated_tokens = Math.ceil(chars / 4);
  const soft_warn = bytes_utf8 >= CONTEXT_SIZE_SOFT_WARN_BYTES;
  const hard_warn = bytes_utf8 >= CONTEXT_SIZE_HARD_WARN_BYTES;
  const warnings: string[] = [];
  if (soft_warn) {
    warnings.push(
      `Contexte volumineux (~${(bytes_utf8 / 1024).toFixed(0)} Ko). Si le collage ChatGPT échoue, passez en détail « essential » ou découpez la mission.`,
    );
  }
  if (hard_warn) {
    warnings.push(
      `Contexte très volumineux (~${(bytes_utf8 / 1024).toFixed(0)} Ko). Réduisez le périmètre (essential) — aucune info indispensable n’a été retirée silencieusement.`,
    );
  }
  return {
    chars,
    bytes_utf8,
    estimated_tokens,
    token_method: "approx_chars_div_4_utf16",
    soft_warn,
    hard_warn,
    warnings,
  };
}

export function formatSizeForUi(report: ContextSizeReport, detail: BeworkDetailLevel): string {
  const ko = (report.bytes_utf8 / 1024).toFixed(report.bytes_utf8 >= 100_000 ? 0 : 1);
  return `${ko} Ko · ~${report.estimated_tokens} tokens · détail ${detail}`;
}
