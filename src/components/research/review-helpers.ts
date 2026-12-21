function extractFigIds(text: string) {
  return [...text.matchAll(/\{\{fig:([^{}]+)\}\}/g)].map(m => m[1]);
}
function extractCiteIds(text: string) {
  return [...text.matchAll(/\{\{cite:([^{}]+)\}\}/g)].map(m => m[1]);
}

export const slotLabels: Record<string, string> = {
  title: "Draft title",
  summary: "Summary",
  business_overview: "Business overview",
  financial_highlights: "Financial highlights",
  strengths: "Strengths",
  risks: "Risks",
  valuation_discussion: "Valuation discussion",
  what_would_change_the_view: "What could change this view",
  open_questions_for_analyst: "Questions for the analyst",
  data_limitations: "Data limitations",
  analyst_view: "Analyst view reasons",
  plain_summary: "Short summary point",
};

export function slotLabel(location: string) {
  const parts = location.split(".");
  const key = parts[0];
  const rawIndex = key === "analyst_view" && parts[1] === "reasons" ? parts[2] : parts[1];
  const idx = rawIndex !== undefined && /^\d+$/.test(rawIndex) ? Number(rawIndex) + 1 : null;
  return `${slotLabels[key] ?? "Draft text"}${idx === null ? "" : ` · ${idx}`}`;
}

export function fieldAnchorId(slotLocation: string) {
  return `field-${slotLocation.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
}

export function parseValidationTarget(location: string): {
  slotLocation: string | null;
  lang: "ar" | "en" | null;
  label: string;
} {
  if (!location || location === "draft" || location === "packet") {
    return { slotLocation: null, lang: null, label: location === "packet" ? "Evidence packet" : "Draft" };
  }
  const parts = location.split(".");
  const last = parts[parts.length - 1];
  const lang: "ar" | "en" | null = last === "ar" || last === "en" ? last : null;
  const trimmed = lang ? parts.slice(0, -1) : parts;
  if (trimmed[trimmed.length - 1] === "text") trimmed.pop();
  const key = trimmed[0];
  if (!slotLabels[key]) {
    return { slotLocation: null, lang, label: "Draft" };
  }
  const slotLocation = trimmed.join(".");
  const baseLabel = slotLabel(slotLocation);
  return {
    slotLocation,
    lang,
    label: lang ? `${baseLabel} · ${lang === "ar" ? "Arabic" : "English"}` : baseLabel,
  };
}

export function extractEvidenceIds(slot: { ar: string; en: string; cites?: string[] }): {
  id: string;
  kind: "fig" | "cite" | "ref";
}[] {
  const seen = new Map<string, "fig" | "cite" | "ref">();
  for (const id of [...extractFigIds(slot.ar), ...extractFigIds(slot.en)]) {
    if (!seen.has(id)) seen.set(id, "fig");
  }
  for (const id of [...extractCiteIds(slot.ar), ...extractCiteIds(slot.en)]) {
    if (!seen.has(id)) seen.set(id, "cite");
  }
  for (const id of slot.cites ?? []) {
    if (!seen.has(id)) seen.set(id, "ref");
  }
  return [...seen.entries()].map(([id, kind]) => ({ id, kind }));
}

export interface TokenValidationResult {
  malformed: boolean;
  unknownIds: string[];
  missingOriginalIds: string[];
}

export function validateFigureTokens(
  originalText: string,
  currentText: string,
  packetIds: Set<string>,
): TokenValidationResult {
  // Detect unclosed or empty {{fig:...}} or {{cite:...}} tokens.
  const withoutValid = currentText
    .replace(/\{\{fig:[A-Za-z0-9._-]+\}\}/g, "")
    .replace(/\{\{cite:[A-Za-z0-9._-]+\}\}/g, "");
  const malformed = /\{\{\s*(?:fig|cite)\b|\{\{[^}]*$/.test(withoutValid);
  const currentFigs = extractFigIds(currentText);
  const originalFigs = extractFigIds(originalText);
  const unknownIds = [...new Set(currentFigs.filter(id => !packetIds.has(id)))];
  const currentSet = new Set(currentFigs);
  const missingOriginalIds = [...new Set(originalFigs.filter(id => !currentSet.has(id)))];
  return { malformed, unknownIds, missingOriginalIds };
}

export function formatDraftAge(createdAt: Date | string, nowMs = Date.now()): string {
  const ts = typeof createdAt === "string" ? Date.parse(createdAt) : createdAt.getTime();
  if (!Number.isFinite(ts)) return "—";
  const diffHours = Math.max(0, Math.floor((nowMs - ts) / 3_600_000));
  if (diffHours < 24) return diffHours < 1 ? "< 1h" : `${diffHours}h`;
  const days = Math.floor(diffHours / 24);
  return `${days}d`;
}
