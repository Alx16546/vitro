import type { Game } from "../types";

export interface FranchiseSuggestion {
  franchise: string;
  gameIds: string[];
}

export function detectFranchises(games: Game[]): FranchiseSuggestion[] {
  const buckets = new Map<string, { display: string; ids: string[] }>();
  const skip = new Set(["the", "super", "new", "el", "la", "los", "las"]);
  const connectors = new Set([
    "of",
    "de",
    "del",
    "da",
    "di",
    "the",
    "and",
    "&",
    "in",
    "to",
    "for",
  ]);

  for (const g of games) {
    const clean = g.title
      .replace(/[:–—].*$/, "")
      .replace(/\s+-\s+.*$/, "")
      .replace(/\s+\d+$/, "")
      .trim();
    const words = clean.split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    let end = 1;
    if (skip.has(words[0].toLowerCase()) && words.length > 1) {
      end = 2;
    } else if (words.length > 1 && words[0].length <= 4) {
      end = 2;
    }
    while (end < words.length && end < 5) {
      const prev = words[end - 1].toLowerCase();
      const curr = words[end].toLowerCase();
      if (connectors.has(prev)) {
        end += 1;
        continue;
      }
      if (connectors.has(curr) && end + 1 < words.length) {
        end += 2;
        continue;
      }
      break;
    }
    const prefix = words.slice(0, end).join(" ");
    const key = prefix.toLowerCase();
    const existing = buckets.get(key);
    if (existing) {
      existing.ids.push(g.id);
    } else {
      buckets.set(key, { display: prefix, ids: [g.id] });
    }
  }

  const suggestions: FranchiseSuggestion[] = [];
  for (const { display, ids } of buckets.values()) {
    if (ids.length >= 2) {
      suggestions.push({ franchise: display, gameIds: ids });
    }
  }
  return suggestions.sort((a, b) => b.gameIds.length - a.gameIds.length);
}
