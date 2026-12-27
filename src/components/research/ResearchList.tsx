"use client";
import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { RESEARCH_STATES } from "@/lib/research/contracts";
import { formatDate } from "@/lib/format";
import type { Locale } from "../accounts/types";
import { localePath } from "@/lib/auth/paths";
import { Heading, Message, ResearchFrame, reviewText, type ResearchAction } from "./research-ui";
import { formatDraftAge } from "./review-helpers";

export interface ResearchListRow {
  id: string;
  ticker: string;
  companyName?: string;
  state: string;
  blocks: number;
  requestedBy?: string | null;
  createdAt?: Date | string | null;
  coverageAnalystId?: string | null;
  publication?: string | null;
}

export interface ResearchListProps {
  locale: Locale;
  rows: ResearchListRow[];
  securities: { id: string; ticker: string; companyName?: string }[];
  missingCoverageCount?: number;
  currentAnalystId?: string | null;
  requestAction: ResearchAction;
  settingsHref: string | null;
  generationApproved: boolean;
  reconcileAction?: ResearchAction;
}

function researchStateLabel(state: string) {
  const labels: Record<string, string> = {
    requested: "Draft requested",
    generated: "Draft generated",
    failed: "Generation failed",
    in_review: "In review",
    changes_requested: "Changes requested",
    edited: "Edited",
    approved: "Approved",
    rejected: "Rejected",
    published: "Published",
    updated: "Updated",
    withdrawn: "Withdrawn",
  };
  return labels[state] ?? "Research draft";
}

export function ResearchList({
  locale,
  rows,
  securities,
  missingCoverageCount = 0,
  currentAnalystId = null,
  requestAction,
  settingsHref,
  reconcileAction,
  generationApproved,
}: ResearchListProps) {
  const router = useRouter();
  const [stateFilter, setStateFilter] = useState("");
  const [needsMyReview, setNeedsMyReview] = useState(false);
  const [query, setQuery] = useState("");
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [failed, setFailed] = useState(false);
  const lock = useRef(false);

  async function reconcile(id: string) {
    if (!reconcileAction || lock.current) return;
    lock.current = true;
    setPending(true);
    setFeedback("");
    setFailed(false);
    try {
      const form = new FormData();
      form.set("draft_id", id);
      const result = await reconcileAction(form);
      setFailed(!result.ok);
      setFeedback(result.message || reviewText(locale, result.ok ? "Action completed." : "Action could not be completed."));
      if (result.ok) router.refresh();
    } catch {
      setFailed(true);
      setFeedback(reviewText(locale, "Action could not be completed."));
    } finally {
      lock.current = false;
      setPending(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current) return;
    const formElement = event.currentTarget;
    lock.current = true;
    setPending(true);
    setFeedback("");
    setFailed(false);
    try {
      const result = await requestAction(new FormData(formElement));
      setFeedback(result.message || reviewText(locale, result.ok ? "Research request submitted." : "Request could not be submitted. Try again."));
      setFailed(!result.ok);
      if (result.ok) {
        formElement.reset();
        router.refresh();
      }
    } catch {
      setFeedback(reviewText(locale, "Request could not be submitted. Try again."));
      setFailed(true);
    } finally {
      lock.current = false;
      setPending(false);
    }
  }

  const normalizedQuery = query.trim().toLowerCase();
  const filteredRows = rows.filter(row => {
    if (stateFilter && row.state !== stateFilter) return false;
    if (needsMyReview) {
      const reviewable = row.state === "generated" || row.state === "in_review";
      if (!reviewable) return false;
      if (currentAnalystId && row.coverageAnalystId && row.coverageAnalystId !== currentAnalystId) return false;
    }
    if (normalizedQuery) {
      const hay = `${row.ticker} ${row.companyName ?? ""}`.toLowerCase();
      if (!hay.includes(normalizedQuery)) return false;
    }
    return true;
  });

  return (
    <ResearchFrame>
      <Heading
        locale={locale}
        eyebrow="ADMIN / RESEARCH WORKFLOW"
        title="Research drafts"
        description="Request an evidence packet, then inspect failures and validation before review."
      />
      {!generationApproved && (
        <aside className="mb-5 border-s-2 border-border bg-secondary/50 px-4 py-3 text-sm leading-6">
          {reviewText(locale, "Research drafts cannot be generated until the research prompt is approved.")}
        </aside>
      )}
      <form
        onSubmit={submit}
        className="grid gap-4 border border-border bg-card p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end sm:p-6"
      >
        <label className="block text-sm">
          <span className="mb-2 block text-muted-foreground">{reviewText(locale, "Security")}</span>
          <select name="security_id" required defaultValue="" className="w-full border border-input bg-background px-3">
            <option value="" disabled>{reviewText(locale, "Choose a covered security")}</option>
            {securities.map(item => (
              <option key={item.id} value={item.id}>
                {item.companyName ? `${item.ticker} — ${item.companyName}` : item.ticker}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-2 block text-muted-foreground">{reviewText(locale, "Optional guidance")}</span>
          <input
            name="guidance"
            maxLength={1200}
            className="w-full border border-input bg-background px-3"
            placeholder={reviewText(locale, "What should the draft focus on?")}
          />
        </label>
        <button
          disabled={pending || securities.length === 0}
          className="min-h-11 bg-primary px-5 font-medium text-primary-foreground disabled:opacity-50"
        >
          {pending ? reviewText(locale, "Submitting") : reviewText(locale, "Request research")}
        </button>
        {missingCoverageCount > 0 && (
          <p className="text-xs text-muted-foreground sm:col-span-3" data-missing-coverage-note>
            {reviewText(locale, "Some stocks are not listed because they have no assigned coverage analyst.")}
          </p>
        )}
        {feedback && <div className="sm:col-span-3"><Message error={failed}>{feedback}</Message></div>}
      </form>

      <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">{reviewText(locale, "Draft queue")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {reviewText(locale, "Blocking checks remain visible until resolved.")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <a href={localePath(locale, "/admin/research/queue")} className="inline-flex min-h-11 items-center text-sm underline">
            {reviewText(locale, "Research refresh queue")}
          </a>
          {settingsHref && (
            <a href={localePath(locale, settingsHref)} className="inline-flex min-h-11 items-center border border-border px-4 py-2 text-sm hover:bg-secondary">
              {reviewText(locale, "Research settings")}
            </a>
          )}
        </div>
      </div>

      {/* Filters: search box, state filter, "Needs my review" toggle */}
      <div className="mt-4 grid gap-3 border border-border bg-card p-4 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto] sm:items-end">
        <label className="block text-sm">
          <span className="mb-1.5 block text-xs text-muted-foreground">{reviewText(locale, "Search ticker or company")}</span>
          <input
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={reviewText(locale, "Search by ticker or company name")}
            className="w-full border border-input bg-background px-3"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1.5 block text-xs text-muted-foreground">{reviewText(locale, "Filter by state")}</span>
          <select
            value={stateFilter}
            onChange={event => setStateFilter(event.target.value)}
            className="block w-full border border-input bg-background px-3"
          >
            <option value="">{reviewText(locale, "All states")}</option>
            {RESEARCH_STATES.filter(state => !["published", "updated", "withdrawn"].includes(state)).map(state => (
              <option key={state} value={state}>{reviewText(locale, researchStateLabel(state))}</option>
            ))}
          </select>
        </label>
        <label className="flex min-h-11 cursor-pointer items-center gap-2.5 border border-border bg-background px-3 text-sm">
          <input
            type="checkbox"
            checked={needsMyReview}
            onChange={e => setNeedsMyReview(e.target.checked)}
          />
          <span>{reviewText(locale, "Needs my review")}</span>
        </label>
      </div>

      <div className="mt-4 overflow-x-auto border border-border bg-card">
        {filteredRows.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <p className="font-medium">
              {rows.length === 0
                ? reviewText(locale, "No research drafts yet")
                : reviewText(locale, "No matching drafts")}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              {rows.length === 0
                ? reviewText(locale, "Choose a covered security above to begin an evidence-led review.")
                : reviewText(locale, "Adjust your search or filters to view other drafts.")}
            </p>
          </div>
        ) : (
          <table className="w-full table-auto text-sm" data-drafts-table>
            <thead>
              <tr className="border-b border-border text-start text-xs text-muted-foreground">
                <th scope="col" className="whitespace-nowrap px-3 py-3 text-start font-medium">{reviewText(locale, "Ticker")}</th>
                <th scope="col" className="px-3 py-3 text-start font-medium">{reviewText(locale, "Company")}</th>
                <th scope="col" className="whitespace-nowrap px-3 py-3 text-start font-medium">{reviewText(locale, "State")}</th>
                <th scope="col" className="whitespace-nowrap px-3 py-3 text-start font-medium">{reviewText(locale, "Blocking")}</th>
                <th scope="col" className="whitespace-nowrap px-3 py-3 text-start font-medium">{reviewText(locale, "Requested by")}</th>
                <th scope="col" className="whitespace-nowrap px-3 py-3 text-start font-medium">{reviewText(locale, "Date")}</th>
                <th scope="col" className="whitespace-nowrap px-3 py-3 text-start font-medium">{reviewText(locale, "Age")}</th>
                <th scope="col" className="whitespace-nowrap px-3 py-3 text-start font-medium">{reviewText(locale, "Actions")}</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map(row => (
                <tr key={row.id} className="border-b border-border/70 last:border-b-0">
                  <td data-label={reviewText(locale, "Ticker")} className="whitespace-nowrap px-3 py-3">
                    <bdi dir="ltr" className="font-mono font-semibold">{row.ticker}</bdi>
                  </td>
                  <td data-label={reviewText(locale, "Company")} className="min-w-36 px-3 py-3">
                    <span>{row.companyName || "—"}</span>
                  </td>
                  <td data-label={reviewText(locale, "State")} className="whitespace-nowrap px-3 py-3">
                    <span className="inline-block border border-border px-2 py-0.5 text-xs">
                      {reviewText(locale, researchStateLabel(row.state))}
                    </span>
                    {row.publication && (
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {reviewText(locale, "Research publication")}: {reviewText(locale, researchStateLabel(row.publication))}
                      </span>
                    )}
                  </td>
                  <td data-label={reviewText(locale, "Blocking")} className="whitespace-nowrap px-3 py-3 font-mono text-xs">
                    <bdi dir="ltr">{row.blocks}</bdi>
                  </td>
                  <td data-label={reviewText(locale, "Requested by")} className="whitespace-nowrap px-3 py-3 text-xs">
                    <span>{row.requestedBy || "—"}</span>
                  </td>
                  <td data-label={reviewText(locale, "Date")} className="whitespace-nowrap px-3 py-3 text-xs">
                    <bdi dir="ltr">{row.createdAt ? formatDate(row.createdAt, locale) : "—"}</bdi>
                  </td>
                  <td data-label={reviewText(locale, "Age")} className="whitespace-nowrap px-3 py-3 font-mono text-xs">
                    <bdi dir="ltr">{row.createdAt ? formatDraftAge(row.createdAt) : "—"}</bdi>
                  </td>
                  <td data-label={reviewText(locale, "Actions")} className="px-3 py-3">
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={localePath(locale, `/admin/research/${encodeURIComponent(row.id)}`)}
                        className="inline-flex min-h-11 items-center justify-center bg-secondary px-3 text-center text-xs font-medium hover:bg-muted"
                      >
                        {reviewText(locale, "Inspect draft")}
                      </a>
                      {row.state === "requested" && reconcileAction && (
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => void reconcile(row.id)}
                          className="min-h-11 border border-border px-3 py-1.5 text-start text-xs leading-snug"
                        >
                          {reviewText(locale, "Mark as abandoned and release reserved tokens")}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </ResearchFrame>
  );
}
