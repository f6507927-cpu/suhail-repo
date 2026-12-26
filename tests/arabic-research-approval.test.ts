import { describe, expect, it } from "vitest";
import approval from "./fixtures/arabic-research-approval.json";
import { reviewText } from "../src/components/accounts/types";
import { composedLabel } from "../src/components/research/research-ui";
import { approvedArabicCopy } from "../src/i18n/approved-arabic";
import { researchArabic } from "../src/i18n/approved-arabic-research";
import { PUBLIC_RESEARCH_COPY_APPROVED } from "../src/lib/research/publication-policy";

describe("D-233 interface wording accepted by the founder", () => {
  it("shows every accepted Arabic text for its exact English source", () => {
    expect(approval.rows).toHaveLength(212);
    for (const { source, applied } of approval.rows) {
      expect(reviewText("ar", source), source).toBe(applied);
      expect(reviewText("en", source)).toBe(source);
    }
  });
  it("gives the draft states their own Arabic, apart from the same words on other pages", () => {
    for (const { source, applied } of approval.additions_not_yet_confirmed) expect(reviewText("ar", source)).toBe(applied);
    expect(reviewText("ar", "Requested")).toBe("سجّلنا طلبك");
    expect(reviewText("ar", "Generated")).toBe("تاريخ الإنشاء");
  });
  it("translates numbered field labels part by part", () => {
    expect(composedLabel("ar", "Risks · 1 · Arabic")).toBe(`${reviewText("ar", "Risks")} · 1 · ${reviewText("ar", "Arabic")}`);
    expect(composedLabel("ar", "Risks · 1")).not.toContain("Risks");
    expect(composedLabel("en", "Risks · 1 · Arabic")).toBe("Risks · 1 · Arabic");
  });
  it("adds only the accepted rows and the listed additions", () => {
    const accepted = new Set([...approval.rows, ...approval.additions_not_yet_confirmed].map(row => row.source));
    expect(Object.keys(researchArabic).filter(source => !accepted.has(source))).toEqual([]);
  });
  it("leaves the lawyer rows untranslated and the publication gate closed", () => {
    for (const source of ["AI-assisted research, reviewed by the named analyst.",
      "Conflict disclosures are not recorded for this research."]) {
      expect(approvedArabicCopy[source]).toBeUndefined();
      expect(reviewText("ar", source)).toBe(source);
    }
    expect(PUBLIC_RESEARCH_COPY_APPROVED).toBe(false);
  });
});
