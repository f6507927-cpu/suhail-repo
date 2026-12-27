import React from "react";
import { researchArabic } from "../src/i18n/approved-arabic-research";
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { activeAdminSection, activeResearchSubLink } from "../src/lib/auth/admin-navigation";
import { ResearchNavGroup } from "../src/components/research/ResearchNavGroup";
import { InlineEvidenceChip } from "../src/components/research/InlineEvidenceChip";
import { ScreeningContextTable } from "../src/components/research/ScreeningContextTable";
import { ResearchList } from "../src/components/research/ResearchList";
import { ResearchReview } from "../src/components/research/ResearchReview";
import {
  extractEvidenceIds,
  formatDraftAge,
  parseValidationTarget,
  validateFigureTokens,
} from "../src/components/research/review-helpers";
import { fixturePackets } from "./fixtures/research/packets";
import { handwrittenModel } from "./fixtures/research/outputs";
import { assembleDraft } from "../src/ai/research/draft";

vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

const noopAction = async () => ({ ok: true });

describe("research side navigation helpers and component", () => {
  it("resolves active research section and sub-links across locales and nested routes", () => {
    expect(activeAdminSection("/admin/research")).toBe("/admin/research");
    expect(activeAdminSection("/en/admin/research/queue")).toBe("/admin/research");
    expect(activeAdminSection("/ar/admin/research/settings")).toBe("/admin/research");
    expect(activeResearchSubLink("/admin/research")).toBe("/admin/research");
    expect(activeResearchSubLink("/en/admin/research/abc-123")).toBe("/admin/research");
    expect(activeResearchSubLink("/en/admin/research/queue")).toBe("/admin/research/queue");
    expect(activeResearchSubLink("/admin/research/settings")).toBe("/admin/research/settings");
    expect(activeResearchSubLink("/admin/users")).toBeNull();
  });

  it("shows Settings only to admin, marks active sub-links, and displays the in_review badge", () => {
    const adminHtml = renderToStaticMarkup(
      <ResearchNavGroup locale="en" role="admin" currentPath="/admin/research/settings" inReviewCount={3} variant="desktop" />,
    );
    expect(adminHtml).toContain("Research");
    expect(adminHtml).toContain("Drafts");
    expect(adminHtml).toContain("Refresh queue");
    expect(adminHtml).toContain("Settings");
    expect(adminHtml).toContain(">3<");
    expect(adminHtml).toContain('href="/en/admin/research/settings" aria-current="page"');

    const editorHtml = renderToStaticMarkup(
      <ResearchNavGroup locale="ar" role="editor" currentPath="/admin/research/queue" inReviewCount={0} variant="mobile" />,
    );
    expect(editorHtml).toContain(researchArabic.Drafts);
    expect(editorHtml).toContain(researchArabic["Refresh queue"]);
    expect(editorHtml).not.toContain("/admin/research/settings");
    expect(editorHtml).toContain('href="/admin/research/queue" aria-current="page"');
  });
});

describe("research review helpers", () => {
  it("maps raw validation locations to human-readable field labels", () => {
    expect(parseValidationTarget("summary.en")).toEqual({
      slotLocation: "summary",
      lang: "en",
      label: "Summary · English",
    });
    expect(parseValidationTarget("financial_highlights.0.ar")).toEqual({
      slotLocation: "financial_highlights.0",
      lang: "ar",
      label: "Financial highlights · 1 · Arabic",
    });
    expect(parseValidationTarget("analyst_view.reasons.1.en")).toEqual({
      slotLocation: "analyst_view.reasons.1",
      lang: "en",
      label: "Analyst view reasons · 2 · English",
    });
    expect(parseValidationTarget("draft")).toEqual({
      slotLocation: null,
      lang: null,
      label: "Draft",
    });
  });

  it("extracts fig, cite, and ref evidence IDs and validates broken or removed figure tokens", () => {
    const ids = extractEvidenceIds({
      ar: "Revenue {{fig:fin.rev}} per {{cite:scr.main}}",
      en: "Revenue {{fig:fin.rev}}",
      cites: ["fin.rev", "price.latest"],
    });
    expect(ids).toEqual([
      { id: "fin.rev", kind: "fig" },
      { id: "scr.main", kind: "cite" },
      { id: "price.latest", kind: "ref" },
    ]);

    const packetIds = new Set(["fin.rev"]);
    expect(validateFigureTokens("Rev {{fig:fin.rev}}", "Rev {{fig:fin.rev}}", packetIds)).toEqual({
      malformed: false,
      unknownIds: [],
      missingOriginalIds: [],
    });
    expect(validateFigureTokens("Rev {{fig:fin.rev}}", "Rev {{fig:fin.rev", packetIds).malformed).toBe(true);
    expect(validateFigureTokens("Rev {{fig:fin.rev}}", "Rev {{fig:unknown.id}}", packetIds).unknownIds).toEqual(["unknown.id"]);
    expect(validateFigureTokens("Rev {{fig:fin.rev}}", "Rev removed", packetIds).missingOriginalIds).toEqual(["fin.rev"]);
  });

  it("formats draft age with Western digits", () => {
    const now = Date.parse("2026-12-20T12:00:00Z");
    expect(formatDraftAge("2026-12-20T11:45:00Z", now)).toBe("< 1h");
    expect(formatDraftAge("2026-12-20T06:00:00Z", now)).toBe("6h");
    expect(formatDraftAge("2026-12-17T12:00:00Z", now)).toBe("3d");
  });
});

describe("research review and list components", () => {
  const packet = fixturePackets[0];
  const draft = assembleDraft(handwrittenModel(packet), packet);

  it("renders inline evidence chips and read-only screening context table without JSON dump", () => {
    const chipHtml = renderToStaticMarkup(
      <InlineEvidenceChip locale="en" itemId={packet.items[0].id} kind="fig" item={packet.items[0]} />,
    );
    expect(chipHtml).toContain(`data-evidence-chip="${packet.items[0].id}"`);
    expect(chipHtml).toContain('aria-expanded="false"');

    const tableHtml = renderToStaticMarkup(
      <ScreeningContextTable
        locale="en"
        context={draft.shariah_context}
        screenings={packet.screenings}
        items={packet.items}
      />,
    );
    expect(tableHtml).toContain("<table");
    expect(tableHtml).toContain("Rule");
    expect(tableHtml).toContain("Value");
    expect(tableHtml).toContain("Result");
    expect(tableHtml).toContain("Source");
    expect(tableHtml).not.toContain("<pre");
  });

  it("renders review header, sticky bar, single-language toggle, hidden edit reasons, and collapsed regenerate", () => {
    const html = renderToStaticMarkup(
      <ResearchReview
        locale="en"
        draft={{
          id: "00000000-0000-4000-8000-000000000001",
          state: "in_review",
          ai_output: draft,
          analyst_text: draft,
          validation_results: [
            { check: "citation", severity: "block", message: "Missing source", location: "summary.en" },
          ],
          failure_reason: null,
          text_hash: "hash-1",
        }}
        packet={packet}
        meta={{
          ticker: packet.security.ticker,
          companyName: packet.security.name,
          requestedBy: "Analyst A",
          requestedAt: "2026-12-19T10:00:00Z",
          packetBuiltAt: packet.built_at,
          model: "claude-sonnet-4-6",
          estimatedTokens: 12500,
        }}
        activeAnalyst={true}
        saveAction={noopAction}
        transitionAction={noopAction}
        regenerateAction={noopAction}
      />,
    );
    expect(html).toContain("data-draft-header");
    expect(html).toContain(packet.security.ticker);
    expect(html).toContain(packet.security.name);
    expect(html).toContain("Analyst A");
    expect(html).toContain("claude-sonnet-4-6");
    expect(html).toContain("data-sticky-review-bar");
    expect(html).toContain("data-lang-toggle");
    expect(html).toContain("Summary · English");
    expect(html).not.toContain("data-edit-reasons");
    expect(html).toContain("data-approve-reasons");
    expect(html).toContain("data-regenerate-disclosure");
    expect(html).toContain("12,500 tokens");
    expect(html).not.toContain("<pre");
  });

  it("renders drafts list table columns, filters, ticker/company dropdown, and missing-coverage note", () => {
    const html = renderToStaticMarkup(
      <ResearchList
        locale="en"
        generationApproved={true}
        missingCoverageCount={2}
        currentAnalystId="analyst-1"
        rows={[
          {
            id: "draft-1",
            ticker: "SYNALPHA",
            companyName: "Synthetic Alpha Corp",
            state: "in_review",
            blocks: 1,
            requestedBy: "Analyst A",
            createdAt: "2026-12-18T10:00:00Z",
            coverageAnalystId: "analyst-1",
          },
        ]}
        securities={[{ id: "sec-1", ticker: "SYNALPHA", companyName: "Synthetic Alpha Corp" }]}
        requestAction={noopAction}
        settingsHref="/admin/research/settings"
      />,
    );
    expect(html).toContain("data-drafts-table");
    expect(html).toContain("SYNALPHA — Synthetic Alpha Corp");
    expect(html).toContain("data-missing-coverage-note");
    expect(html).toContain("Needs my review");
    expect(html).toContain("Search ticker or company");
    expect(html).toContain("Requested by");
    expect(html).toContain("Age");
  });
});
