/**
 * Extraction JSON depuis collage ChatGPT — BOM, markdown, multi-blocs.
 * Ne sélectionne jamais un bloc arbitrairement si plusieurs candidats.
 */
import type { DetectedJsonBlock } from "./types";
import { detectFormatKind } from "./detect-format";

function stripBom(raw: string): string {
  if (raw.charCodeAt(0) === 0xfeff) return raw.slice(1);
  return raw.replace(/^\uFEFF/, "");
}

/** Extrait un objet `{…}` équilibré. */
export function extractBalancedJsonObject(
  text: string,
  fromIndex = 0,
): { json: string; start: number; end: number } | null {
  const start = text.indexOf("{", fromIndex);
  if (start < 0) return null;
  let depth = 0;
  let inString = false;
  let escape = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i]!;
    if (inString) {
      if (escape) escape = false;
      else if (c === "\\") escape = true;
      else if (c === '"') inString = false;
      continue;
    }
    if (c === '"') inString = true;
    else if (c === "{") depth += 1;
    else if (c === "}") {
      depth -= 1;
      if (depth === 0) {
        return { json: text.slice(start, i + 1), start, end: i + 1 };
      }
    }
  }
  return null;
}

function tryParse(raw: string): unknown | null {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Détecte tous les blocs JSON objet candidats dans un collage.
 */
export function detectJsonBlocks(rawInput: string): DetectedJsonBlock[] {
  const text = stripBom(rawInput ?? "").trim();
  if (!text) return [];

  const blocks: DetectedJsonBlock[] = [];
  const seen = new Set<string>();

  const push = (json: string, start: number, end: number) => {
    const key = `${start}:${end}:${json.length}`;
    if (seen.has(key)) return;
    seen.add(key);
    const parsed = tryParse(json);
    const format = parsed ? detectFormatKind(parsed) : null;
    blocks.push({
      index: blocks.length,
      raw: json,
      start,
      end,
      format,
      parseable: parsed != null && typeof parsed === "object",
    });
  };

  // 1) fences markdown
  const fenceRe = /```(?:json)?\s*([\s\S]*?)```/gi;
  let fm: RegExpExecArray | null;
  while ((fm = fenceRe.exec(text))) {
    const inner = (fm[1] ?? "").trim();
    if (!inner.startsWith("{")) continue;
    const bal = extractBalancedJsonObject(inner, 0);
    if (bal) {
      const absStart = (fm.index ?? 0) + (fm[0]!.indexOf(bal.json) >= 0
        ? fm[0]!.indexOf(bal.json)
        : 0);
      push(bal.json, absStart, absStart + bal.json.length);
    }
  }

  // 2) tous les objets équilibrés
  let from = 0;
  while (from < text.length) {
    const bal = extractBalancedJsonObject(text, from);
    if (!bal) break;
    push(bal.json, bal.start, bal.end);
    from = bal.end;
  }

  // 3) texte entier si JSON unique
  if (blocks.length === 0) {
    const parsed = tryParse(text);
    if (parsed && typeof parsed === "object") {
      push(text, 0, text.length);
    }
  }

  return blocks.map((b, i) => ({ ...b, index: i }));
}

/**
 * Si un seul bloc parseable → le retourne.
 * Si plusieurs → null + liste (sélection utilisateur requise).
 */
export function resolveSingleJsonBlock(rawInput: string): {
  ambiguous: boolean;
  blocks: DetectedJsonBlock[];
  selected: DetectedJsonBlock | null;
} {
  const blocks = detectJsonBlocks(rawInput);
  const parseable = blocks.filter((b) => b.parseable);
  if (parseable.length === 1) {
    return { ambiguous: false, blocks, selected: parseable[0]! };
  }
  if (parseable.length === 0) {
    return { ambiguous: false, blocks, selected: null };
  }
  // Plusieurs blocs : ne jamais choisir arbitrairement
  return { ambiguous: true, blocks, selected: null };
}
