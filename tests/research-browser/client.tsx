import { createRoot } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { AdminShell } from "../../src/components/accounts/AdminScreens";
import { ResearchReview, ResearchSettings, ResearchList } from "../../src/components/research";
import type { ResearchPacket } from "../../src/ai/research/contracts";
import type { ResearchDraft } from "../../src/ai/research/draft";
import type { PacketChange } from "../../src/ai/research/changes";
import { ResearchQueue } from "../../src/components/research/ResearchQueue";
import { StockResearch } from "../../src/components/stock/StockResearch";

const { packet, draft, refreshed, changes } = JSON.parse(document.querySelector("#fixture")!.textContent!) as {
  packet: ResearchPacket; draft: ResearchDraft; refreshed: ResearchDraft; changes: PacketChange[];
};
const params = new URLSearchParams(location.search);
const locale = params.get("locale") === "en" ? "en" : "ar";
const role = params.get("role") === "editor" ? "editor" : "admin";
const mode = params.get("mode") ?? "review";
const withShell = params.get("shell") === "1";

document.documentElement.lang = locale;
document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";

async function action(form: FormData) {
  document.querySelector("#recording")!.textContent = JSON.stringify([...form.entries()]);
  return { ok: true, message: "Recorded fixture action only" };
}

const currentPath =
  mode === "queue" ? "/admin/research/queue" :
  mode === "settings" ? "/admin/research/settings" :
  mode === "list" ? "/admin/research" :
  "/admin/research/fixture";

const content =
  mode === "public" ? (
    <div className="px-4">
      <StockResearch
        locale={locale}
        slug={params.get("stock") ?? "gate-off"}
        evidence={{}}
        contextLine="Synthetic short context line"
      />
    </div>
  ) : mode === "settings" ? (
    <ResearchSettings
      locale={locale}
      settings={{
        ai_research_publishing: false,
        monthly_token_budget: 0,
        max_active_research_stocks: 0,
        allowed_sectors: [],
        max_packet_age_days: null,
        max_financial_age_days: null,
        price_move_threshold_percent: null,
        publication_age_days: null,
      }}
      saveAction={action}
      gateAction={action}
    />
  ) : mode === "queue" ? (
    <ResearchQueue
      locale={locale}
      rows={[
        { id: "approved-fixture", ticker: "SYNALPHA", reasons: ["new_filing", "price_moved"], review_required: false, refresh_in_progress: false },
        { id: "pending-fixture", ticker: "SYNBETA", reasons: ["new_filing", "status_changed"], review_required: true, refresh_in_progress: true },
      ]}
      activeAnalyst={true}
      requestAction={action}
    />
  ) : mode === "list" ? (
    <ResearchList
      locale={locale}
      generationApproved={true}
      missingCoverageCount={2}
      currentAnalystId="analyst-1"
      rows={[
        {
          id: "fixture",
          ticker: "SYNTHETIC",
          companyName: "Synthetic Alpha Corp",
          state: "in_review",
          blocks: 1,
          requestedBy: "Analyst A",
          createdAt: "2026-12-18T10:00:00Z",
          coverageAnalystId: "analyst-1",
        },
        {
          id: "abandoned-fixture",
          ticker: "SYNBETA",
          companyName: "Synthetic Beta Inc",
          state: "requested",
          blocks: 1,
          requestedBy: "Analyst B",
          createdAt: "2026-12-15T10:00:00Z",
          coverageAnalystId: "analyst-2",
        },
      ]}
      securities={[{ id: "fixture", ticker: "SYNTHETIC", companyName: "Synthetic Alpha Corp" }]}
      requestAction={action}
      reconcileAction={action}
      settingsHref="/admin/research/settings"
    />
  ) : (
    <ResearchReview
      locale={locale}
      draft={{
        id: "fixture",
        state: mode === "generated" ? "generated" : "in_review",
        ai_output: mode === "refresh" ? refreshed : draft,
        analyst_text: mode === "refresh" ? refreshed : draft,
        validation_results: mode === "blocked"
          ? [{ check: "citation", severity: "block", message: "Citation needs verification", location: "summary.en" }]
          : [],
        failure_reason: null,
        text_hash: "fixture-current",
      }}
      packet={packet}
      meta={{
        ticker: packet.security.ticker,
        companyName: packet.security.name,
        requestedBy: "Analyst A",
        requestedAt: "2026-12-19T10:00:00Z",
        packetBuiltAt: packet.built_at,
        model: "claude-sonnet-4-6",
        estimatedTokens: 14200,
      }}
      activeAnalyst={true}
      saveAction={action}
      saveAndApproveAction={action}
      autoStartReviewAction={mode === "generated" ? action : undefined}
      transitionAction={action}
      regenerateAction={action}
      revision={mode === "refresh" ? { previous: draft, changes } : undefined}
    />
  );

createRoot(document.querySelector("#app")!).render(
  withShell && mode !== "public" ? (
    <NextIntlClientProvider locale={locale} messages={{}} timeZone="Asia/Riyadh">
      <AdminShell
        locale={locale}
        role={role}
        currentPath={currentPath}
        userLabel="Analyst A"
        userEmail="analyst@suhail.example"
        researchInReviewCount={2}
      >
        <div className="p-5 sm:p-8">{content}</div>
      </AdminShell>
    </NextIntlClientProvider>
  ) : (
    content
  ),
);
