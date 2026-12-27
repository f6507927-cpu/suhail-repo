"use client";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter } from "@/i18n/navigation";
import type { ResearchDraft, ModelDraft } from "@/ai/research/draft";
import type { ResearchPacket, ValidationIssue } from "@/ai/research/contracts";
import { CHECKLIST, EDIT_REASONS, type ResearchState } from "@/lib/research/contracts";
import { TRANSITIONS } from "@/lib/research/workflow";
import { formatDate, formatNumber, formatTimestamp } from "@/lib/format";
import type { Locale } from "../accounts/types";
import { Heading, Message, ResearchFrame, composedLabel, reviewText, type ResearchAction } from "./research-ui";
import type { PacketChange } from "@/ai/research/changes";
import { RefreshPassages } from "./RefreshPassages";
import { InlineEvidenceChip } from "./InlineEvidenceChip";
import { ScreeningContextTable } from "./ScreeningContextTable";
import {
  extractEvidenceIds,
  fieldAnchorId,
  parseValidationTarget,
  slotLabel,
  validateFigureTokens,
} from "./review-helpers";

export interface ResearchReviewMeta {
  ticker?: string;
  companyName?: string;
  requestedBy?: string | null;
  requestedAt?: Date | string | null;
  packetBuiltAt?: Date | string | null;
  model?: string | null;
  estimatedTokens?: number | null;
}

export interface ResearchReviewProps {
  locale: Locale;
  draft: {
    id: string;
    state: ResearchState;
    ai_output: ResearchDraft | null;
    analyst_text: ResearchDraft | null;
    validation_results: ValidationIssue[];
    failure_reason: string | null;
    text_hash: string | null;
  };
  packet: ResearchPacket;
  meta?: ResearchReviewMeta;
  activeAnalyst: boolean;
  saveAction: ResearchAction;
  transitionAction: ResearchAction;
  regenerateAction: ResearchAction;
  saveAndApproveAction?: ResearchAction;
  autoStartReviewAction?: ResearchAction;
  revision?: { previous: ResearchDraft; changes: PacketChange[] };
  analystViewReview?: { required: boolean; runId: string | null; clearAction: ResearchAction };
}

function modelOnly(draft: ResearchDraft | null): ModelDraft | null {
  if (!draft) return null;
  return structuredClone({
    title: draft.title,
    summary: draft.summary,
    plain_summary: draft.plain_summary,
    business_overview: draft.business_overview,
    financial_highlights: draft.financial_highlights,
    strengths: draft.strengths,
    risks: draft.risks,
    valuation_discussion: draft.valuation_discussion,
    analyst_view: draft.analyst_view,
    what_would_change_the_view: draft.what_would_change_the_view,
    open_questions_for_analyst: draft.open_questions_for_analyst,
    data_limitations: draft.data_limitations,
  });
}

const proseKeys = ["title", "summary", "business_overview", "valuation_discussion"] as const;
const arrayKeys = [
  "financial_highlights",
  "strengths",
  "risks",
  "what_would_change_the_view",
  "open_questions_for_analyst",
  "data_limitations",
] as const;

type TextSlot = { location: string; ar: string; en: string; cites?: string[]; covers?: string[] };

function slotsOf(draft: ModelDraft | null): TextSlot[] {
  if (!draft) return [];
  const result: TextSlot[] = proseKeys.map(key => ({ location: key, ar: draft[key].ar, en: draft[key].en }));
  draft.plain_summary.forEach((line, i) => result.push({ location: `plain_summary.${i}`, ar: line.ar, en: line.en }));
  arrayKeys.forEach(key =>
    draft[key].forEach((item, i) =>
      result.push({
        location: `${key}.${i}`,
        ar: item.text.ar,
        en: item.text.en,
        cites: item.cites,
        covers: "covers" in item && Array.isArray(item.covers) ? (item.covers as string[]) : undefined,
      }),
    ),
  );
  draft.analyst_view.reasons.forEach((item, i) =>
    result.push({ location: `analyst_view.reasons.${i}`, ar: item.text.ar, en: item.text.en, cites: item.cites }),
  );
  return result;
}

function setSlot(draft: ModelDraft, slot: TextSlot, lang: "ar" | "en", value: string): ModelDraft {
  const next = structuredClone(draft);
  const parts = slot.location.split(".");
  const key = parts[0];
  const rawIndex = key === "analyst_view" && parts[1] === "reasons" ? parts[2] : parts[1];
  if (key === "title" || key === "summary" || key === "business_overview" || key === "valuation_discussion") next[key][lang] = value;
  else if (key === "plain_summary") next.plain_summary[Number(rawIndex)][lang] = value;
  else if (key === "analyst_view") next.analyst_view.reasons[Number(rawIndex)].text[lang] = value;
  else {
    const list = next[key as (typeof arrayKeys)[number]];
    const entry = list[Number(rawIndex)];
    entry.text[lang] = value;
  }
  return next;
}

const editReasonText: Record<(typeof EDIT_REASONS)[number], string> = {
  tone: "Tone",
  accuracy: "Accuracy",
  "too strong": "Overstated claim",
  "missing risk": "Missing risk",
  citation: "Citation problem",
  "compliance wording": "Compliance wording",
  other: "Other",
};

const checklistText: Record<(typeof CHECKLIST)[number], string> = {
  figures_checked: "I checked the figures against the evidence packet",
  risks_adequate: "The material risks are adequately represented",
  wording_compliant: "The wording meets compliance requirements",
  shariah_context_correct: "The screening context is correct",
  disclosure_present: "The required disclosure is present",
  analyst_view_confirmed: "I confirm this analyst view",
};

function stateLabel(state: ResearchState) {
  const labels: Record<ResearchState, string> = {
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
  return labels[state];
}

function severityLabel(severity: "block" | "warn") {
  return severity === "block" ? "Blocking issue" : "Warning";
}

export function ResearchReview({
  locale,
  draft,
  packet,
  meta,
  activeAnalyst,
  saveAction,
  transitionAction,
  regenerateAction,
  saveAndApproveAction,
  autoStartReviewAction,
  revision,
  analystViewReview,
}: ResearchReviewProps) {
  const router = useRouter();
  const initial = draft.analyst_text ?? draft.ai_output;
  const baseModel = useMemo(() => modelOnly(initial), [initial]);
  const [edited, setEdited] = useState<ModelDraft | null>(() => baseModel);
  const [activeLang, setActiveLang] = useState<"ar" | "en">(locale);
  const [reasons, setReasons] = useState<string[]>([]);
  const [checklist, setChecklist] = useState<Record<string, boolean>>({});
  const [guidance, setGuidance] = useState("");
  const [pending, setPending] = useState("");
  const [feedback, setFeedback] = useState("");
  const [isError, setIsError] = useState(false);
  const [highlightedField, setHighlightedField] = useState<string | null>(null);
  const [autoMovedToInReview, setAutoMovedToInReview] = useState(false);
  const autoStartedRef = useRef(false);
  const currentState: ResearchState = autoMovedToInReview && draft.state === "generated" ? "in_review" : draft.state;

  // 2f: automatically move a generated draft to in_review via POST Server Action (keeps GET read-only).
  useEffect(() => {
    if (!autoStartReviewAction || autoStartedRef.current) return;
    if (!activeAnalyst || draft.state !== "generated") return;
    autoStartedRef.current = true;
    const form = new FormData();
    form.set("draft_id", draft.id);
    void autoStartReviewAction(form).then(result => {
      if (result.ok) {
        setAutoMovedToInReview(true);
        router.refresh();
      }
    });
  }, [activeAnalyst, autoStartReviewAction, draft.id, draft.state, router]);

  const packetItemMap = useMemo(() => new Map(packet.items.map(item => [item.id, item])), [packet.items]);
  const packetIdSet = useMemo(() => new Set(packet.items.map(item => item.id)), [packet.items]);
  const aiSlots = useMemo(() => slotsOf(draft.ai_output), [draft.ai_output]);
  const editedSlots = useMemo(() => slotsOf(edited), [edited]);

  const issueSlotSet = useMemo(() => {
    const set = new Set<string>();
    for (const issue of draft.validation_results) {
      const target = parseValidationTarget(issue.location);
      if (target.slotLocation) set.add(target.slotLocation);
    }
    return set;
  }, [draft.validation_results]);

  const [openFields, setOpenFields] = useState<Record<string, boolean>>(() => {
    const map: Record<string, boolean> = {};
    const initialSlots = slotsOf(baseModel);
    initialSlots.forEach((slot, idx) => {
      const ai = aiSlots[idx];
      const changedFromAi = Boolean(ai && (slot.ar !== ai.ar || slot.en !== ai.en));
      if (changedFromAi || issueSlotSet.has(slot.location)) {
        map[slot.location] = true;
      }
    });
    // Ensure at least the first slot is open when nothing is changed or blocked.
    if (Object.keys(map).length === 0 && initialSlots[0]) {
      map[initialSlots[0].location] = true;
    }
    return map;
  });

  const changed = editedSlots.filter((slot, index) => slot.ar !== aiSlots[index]?.ar || slot.en !== aiSlots[index]?.en);
  const isDirty = Boolean(edited && baseModel && JSON.stringify(edited) !== JSON.stringify(baseModel));
  const blocks = draft.validation_results.filter(issue => issue.severity === "block").length;
  const remainingChecklist = CHECKLIST.filter(key => checklist[key] !== true).length;
  const completeChecklist = remainingChecklist === 0;

  const tokenProblems = useMemo(() => {
    const problems = new Map<string, ReturnType<typeof validateFigureTokens>>();
    editedSlots.forEach((slot, idx) => {
      const ai = aiSlots[idx];
      const arCheck = validateFigureTokens(ai?.ar ?? "", slot.ar, packetIdSet);
      const enCheck = validateFigureTokens(ai?.en ?? "", slot.en, packetIdSet);
      const malformed = arCheck.malformed || enCheck.malformed;
      const unknownIds = [...new Set([...arCheck.unknownIds, ...enCheck.unknownIds])];
      const missingOriginalIds = [...new Set([...arCheck.missingOriginalIds, ...enCheck.missingOriginalIds])];
      if (malformed || unknownIds.length > 0 || missingOriginalIds.length > 0) {
        problems.set(slot.location, { malformed, unknownIds, missingOriginalIds });
      }
    });
    return problems;
  }, [editedSlots, aiSlots, packetIdSet]);

  const hasBrokenTokens = [...tokenProblems.values()].some(p => p.malformed || p.unknownIds.length > 0);
  const canSave = activeAnalyst && (currentState === "in_review" || currentState === "changes_requested") && !hasBrokenTokens;
  const canApprove = activeAnalyst && currentState === "in_review" && blocks === 0 && completeChecklist && !isDirty;
  const canSaveAndApprove =
    Boolean(saveAndApproveAction) &&
    activeAnalyst &&
    currentState === "in_review" &&
    blocks === 0 &&
    completeChecklist &&
    isDirty &&
    reasons.length > 0 &&
    !hasBrokenTokens;

  const missingApproveReasons: string[] = [];
  if (!activeAnalyst) missingApproveReasons.push(reviewText(locale, "Only an active analyst can approve drafts."));
  if (currentState !== "in_review") missingApproveReasons.push(reviewText(locale, "Draft must be in review before approval."));
  if (blocks > 0) {
    missingApproveReasons.push(
      `${reviewText(locale, "Blocking issues remain")}: ${blocks}`,
    );
  }
  if (!completeChecklist) {
    missingApproveReasons.push(
      `${reviewText(locale, "Unticked checklist items")}: ${remainingChecklist}`,
    );
  }
  if (isDirty) {
    missingApproveReasons.push(reviewText(locale, "Save your editorial changes before approving."));
    if (reasons.length === 0) {
      missingApproveReasons.push(reviewText(locale, "Select at least one edit reason before saving."));
    }
  }
  if (hasBrokenTokens) {
    missingApproveReasons.push(reviewText(locale, "Fix broken figure references before saving."));
  }

  const availableTransitions = TRANSITIONS[currentState].filter(
    next => !["published", "updated", "withdrawn"].includes(next),
  );

  async function run(action: ResearchAction, form: FormData, kind: string) {
    setPending(kind);
    setFeedback("");
    setIsError(false);
    try {
      const result = await action(form);
      setFeedback(result.message || reviewText(locale, result.ok ? "Action completed." : "Action could not be completed."));
      setIsError(!result.ok);
      if (result.ok) router.refresh();
    } catch {
      setFeedback(reviewText(locale, "Action could not be completed."));
      setIsError(true);
    } finally {
      setPending("");
    }
  }

  function buildEditForm(): FormData {
    const form = new FormData();
    form.set("draft_id", draft.id);
    form.set("text_hash", draft.text_hash ?? "");
    form.set("text", JSON.stringify(modelOnlyFromModel(edited!)));
    reasons.forEach(reason => form.append("edit_reasons", reason));
    return form;
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!edited || !canSave) return;
    void run(saveAction, buildEditForm(), "save");
  }

  function saveAndApprove() {
    if (!edited || !saveAndApproveAction || !canSaveAndApprove) return;
    const form = buildEditForm();
    form.set("checklist", JSON.stringify(checklist));
    void run(saveAndApproveAction, form, "save_and_approve");
  }

  function transition(to: ResearchState) {
    const form = new FormData();
    form.set("draft_id", draft.id);
    form.set("text_hash", draft.text_hash ?? "");
    form.set("to_state", to);
    form.set("checklist", JSON.stringify(checklist));
    void run(transitionAction, form, to);
  }

  function jumpToField(slotLocation: string, targetLang: "ar" | "en" | null) {
    if (targetLang) setActiveLang(targetLang);
    setOpenFields(current => ({ ...current, [slotLocation]: true }));
    setHighlightedField(slotLocation);
    window.requestAnimationFrame(() => {
      const el = document.getElementById(fieldAnchorId(slotLocation));
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        const input = el.querySelector("textarea");
        if (input instanceof HTMLTextAreaElement) input.focus({ preventScroll: true });
      }
    });
  }

  const displayTicker = meta?.ticker ?? packet.security.ticker;
  const displayCompany = meta?.companyName ?? packet.security.name;
  const packetDate = meta?.packetBuiltAt ?? packet.built_at;
  const otherLang: "ar" | "en" = activeLang === "ar" ? "en" : "ar";

  return (
    <ResearchFrame>
      <Heading
        locale={locale}
        eyebrow="ADMIN / EVIDENCE REVIEW"
        title="Inspect research draft"
        description="Review blocking checks, compare every edited statement with the model draft, and verify sources before deciding."
      />

      {/* 2a. Header with ticker, company name, requested by/when, packet date, model, state, small draft ID */}
      <section
        aria-label={reviewText(locale, "Draft metadata")}
        className="mb-4 border border-border bg-card p-4 sm:p-5"
        data-draft-header
      >
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-3">
            <bdi dir="ltr" className="font-mono text-2xl font-semibold tracking-tight">{displayTicker}</bdi>
            <span className="text-lg font-medium">{displayCompany}</span>
          </div>
          <span className="border border-border bg-secondary px-2.5 py-1 text-xs font-medium">
            {reviewText(locale, stateLabel(currentState))}
          </span>
        </div>
        <dl className="mt-4 grid gap-3 border-t border-border pt-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-muted-foreground">{reviewText(locale, "Requested by")}</dt>
            <dd className="mt-1 text-foreground">
              {meta?.requestedBy || reviewText(locale, "Not recorded")}
              {meta?.requestedAt && (
                <span className="ms-2 text-muted-foreground">
                  · <bdi dir="ltr">{formatTimestamp(meta.requestedAt, locale, { dateStyle: "medium", timeStyle: "short" })}</bdi>
                </span>
              )}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{reviewText(locale, "Evidence packet date")}</dt>
            <dd className="mt-1"><bdi dir="ltr">{formatDate(packetDate, locale)}</bdi></dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{reviewText(locale, "Model")}</dt>
            <dd className="mt-1 font-mono"><bdi dir="ltr">{meta?.model || "—"}</bdi></dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{reviewText(locale, "Draft ID")}</dt>
            <dd className="mt-1 font-mono text-[11px] text-muted-foreground"><bdi dir="ltr">{draft.id}</bdi></dd>
          </div>
        </dl>
      </section>

      {/* 2c. Sticky top bar with state, blocking count, unsaved marker, Approve / Save and approve */}
      <div
        role="region"
        aria-label={reviewText(locale, "Review status bar")}
        data-sticky-review-bar
        className="sticky top-0 z-20 mb-6 flex flex-wrap items-center justify-between gap-3 border border-border bg-background/95 px-4 py-3 backdrop-blur"
      >
        <div className="flex flex-wrap items-center gap-3 text-sm" aria-live="polite">
          <span className="border border-border bg-secondary px-2.5 py-1 text-xs font-medium">
            {reviewText(locale, stateLabel(currentState))}
          </span>
          <span className="text-xs text-muted-foreground">
            <bdi dir="ltr" className="font-mono font-semibold text-foreground">{blocks}</bdi>{" "}
            {reviewText(locale, blocks === 1 ? "blocking issue" : "blocking issues")}
          </span>
          {isDirty && (
            <span
              data-unsaved-marker
              className="border border-primary/60 bg-primary/10 px-2 py-0.5 text-xs font-medium text-foreground"
            >
              {reviewText(locale, "Unsaved changes")}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canSaveAndApprove ? (
            <button
              type="button"
              disabled={!!pending}
              onClick={saveAndApprove}
              className="min-h-11 bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-40"
            >
              {pending === "save_and_approve" ? reviewText(locale, "Saving and approving") : reviewText(locale, "Save and approve")}
            </button>
          ) : (
            <button
              type="button"
              disabled={!canApprove || !!pending}
              onClick={() => transition("approved")}
              className="min-h-11 bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-40"
            >
              {pending === "approved" ? reviewText(locale, "Approving") : reviewText(locale, "Approve draft")}
            </button>
          )}
        </div>
      </div>

      {/* 2d. Validation list linking each issue to its field with human field labels */}
      {(draft.failure_reason || draft.validation_results.length > 0) && (
        <section
          aria-labelledby="validation-title"
          className="mb-6 border border-border bg-secondary/50 p-4 sm:p-5"
          data-validation-list
        >
          <h2 id="validation-title" className="text-lg font-semibold">
            {reviewText(locale, "Validation and failure review")}
          </h2>
          {draft.failure_reason && (
            <p className="mt-3 border-s-2 border-border ps-3 text-sm leading-6">{draft.failure_reason}</p>
          )}
          <ul className="mt-3 space-y-2">
            {draft.validation_results.map((issue, i) => {
              const target = parseValidationTarget(issue.location);
              return (
                <li
                  key={`${issue.check}-${i}`}
                  className="flex flex-col gap-1 border-t border-border/70 pt-2 text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                >
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-3">
                    <span className="shrink-0 font-semibold">{reviewText(locale, severityLabel(issue.severity))}</span>
                    {target.slotLocation ? (
                      <button
                        type="button"
                        onClick={() => jumpToField(target.slotLocation!, target.lang)}
                        className="inline-flex min-h-11 items-center text-start font-medium underline underline-offset-4 hover:text-primary"
                      >
                        {composedLabel(locale, target.label)}
                      </button>
                    ) : (
                      <span className="font-medium">{composedLabel(locale, target.label)}</span>
                    )}
                    <span>{issue.message}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {!initial && (
        <Message error>{reviewText(locale, "No generated text is available. Inspect the failure details before retrying.")}</Message>
      )}

      {analystViewReview?.required && (
        <section className="mb-6 border border-border bg-card p-4">
          <h2 className="font-semibold">{reviewText(locale, "Analyst view needs review")}</h2>
          <p className="mt-2 text-sm">
            {reviewText(
              locale,
              analystViewReview.runId
                ? "The default screening result is Likely Compliant again. Review the analyst view before restoring it."
                : "The analyst view stays hidden unless the default screening result is Likely Compliant.",
            )}
          </p>
          {analystViewReview.runId && (
            <button
              type="button"
              disabled={!activeAnalyst || !!pending}
              onClick={() => {
                const form = new FormData();
                form.set("draft_id", draft.id);
                form.set("reviewed_run_id", analystViewReview.runId!);
                void run(analystViewReview.clearAction, form, "confirm_view");
              }}
              className="mt-3 min-h-11 border border-border px-4 disabled:opacity-40"
            >
              {reviewText(locale, "Confirm analyst view after screening review")}
            </button>
          )}
        </section>
      )}

      {revision && initial && (
        <RefreshPassages
          locale={locale}
          previous={slotsOf(revision.previous)}
          current={editedSlots}
          changes={revision.changes}
          label={slotLabel}
        />
      )}

      {edited && (
        <form onSubmit={save} className="space-y-6">
          <section className="border border-border bg-card p-4 sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold">{reviewText(locale, "Field-by-field editorial review")}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {reviewText(locale, "Arabic and English remain paired; evidence references are preserved.")}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div
                  role="group"
                  aria-label={reviewText(locale, "Editing language")}
                  className="inline-flex border border-border bg-background"
                  data-lang-toggle
                >
                  {(["ar", "en"] as const).map(lang => (
                    <button
                      key={lang}
                      type="button"
                      aria-pressed={activeLang === lang}
                      onClick={() => setActiveLang(lang)}
                      className={`min-h-11 px-4 text-sm font-medium ${
                        activeLang === lang ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-secondary"
                      }`}
                    >
                      {reviewText(locale, lang === "ar" ? "Arabic" : "English")}
                    </button>
                  ))}
                </div>
                <span className="text-xs text-muted-foreground">
                  <bdi dir="ltr" className="font-mono">{changed.length}</bdi> {reviewText(locale, "changed fields")}
                </span>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              {editedSlots.map((slot, index) => {
                const ai = aiSlots[index];
                const isChanged = slot.ar !== ai?.ar || slot.en !== ai?.en;
                const hasIssue = issueSlotSet.has(slot.location);
                const isOpen = Boolean(openFields[slot.location]);
                const isHighlighted = highlightedField === slot.location;
                const evidenceIds = extractEvidenceIds(slot);
                const tokenProblem = tokenProblems.get(slot.location);

                return (
                  <details
                    key={slot.location}
                    id={fieldAnchorId(slot.location)}
                    open={isOpen}
                    onToggle={event => {
                      const nextOpen = event.currentTarget.open;
                      setOpenFields(current => (current[slot.location] === nextOpen ? current : { ...current, [slot.location]: nextOpen }));
                    }}
                    className={`border transition-colors ${
                      isHighlighted
                        ? "border-primary ring-2 ring-primary/40"
                        : isChanged
                          ? "border-primary/50 bg-primary/5"
                          : "border-border"
                    }`}
                  >
                    <summary className="min-h-11 cursor-pointer px-4 py-3 text-sm font-medium">
                      <span className="flex flex-wrap items-center gap-2">
                        <span>{composedLabel(locale, slotLabel(slot.location))}</span>
                        {isChanged && (
                          <span className="border border-primary/50 bg-primary/10 px-2 py-0.5 text-xs">
                            {reviewText(locale, "Edited")}
                          </span>
                        )}
                        {hasIssue && (
                          <span className="border border-border bg-secondary px-2 py-0.5 text-xs font-semibold">
                            {reviewText(locale, "Needs attention")}
                          </span>
                        )}
                      </span>
                    </summary>

                    <div className="border-t border-border p-4">
                      {isChanged && (
                        <div className="mb-3 grid gap-2 border-s-2 border-primary ps-3 text-xs sm:grid-cols-2">
                          <p>
                            <span className="font-medium">{reviewText(locale, "AI draft")}</span>
                            <span className="mt-1 block text-muted-foreground" dir={activeLang === "ar" ? "rtl" : "ltr"}>
                              {ai?.[activeLang]}
                            </span>
                          </p>
                          <p>
                            <span className="font-medium">{reviewText(locale, "Edited version")}</span>
                            <span className="mt-1 block" dir={activeLang === "ar" ? "rtl" : "ltr"}>
                              {slot[activeLang]}
                            </span>
                          </p>
                        </div>
                      )}

                      <label className="block text-sm">
                        <span className="mb-1 block text-xs text-muted-foreground">
                          {reviewText(locale, activeLang === "ar" ? "Arabic" : "English")} ({reviewText(locale, "Editing")})
                        </span>
                        <textarea
                          required
                          value={slot[activeLang]}
                          dir={activeLang === "ar" ? "rtl" : "ltr"}
                          rows={Math.min(6, Math.max(2, Math.ceil(slot[activeLang].length / 78)))}
                          onChange={e => setEdited(current => (current ? setSlot(current, slot, activeLang, e.target.value) : current))}
                          className="w-full border border-input bg-background p-3 leading-7"
                        />
                      </label>

                      <div className="mt-3 border border-border/70 bg-secondary/30 p-3 text-sm">
                        <p className="text-xs text-muted-foreground">
                          {reviewText(locale, otherLang === "ar" ? "Arabic" : "English")} ({reviewText(locale, "Read-only reference")})
                        </p>
                        <p className="mt-1 leading-7 text-foreground/90" dir={otherLang === "ar" ? "rtl" : "ltr"}>
                          {slot[otherLang]}
                        </p>
                      </div>

                      {tokenProblem && (
                        <div
                          role="alert"
                          className="mt-3 flex flex-wrap items-center justify-between gap-2 border-s-2 border-foreground bg-secondary/70 px-3 py-2 text-xs"
                        >
                          <span>
                            {tokenProblem.malformed || tokenProblem.unknownIds.length > 0
                              ? reviewText(locale, "A figure reference is broken or is not in the evidence packet. Restore it before saving.")
                              : reviewText(locale, "Original figure references were removed from this field.")}
                          </span>
                          {ai && (
                            <button
                              type="button"
                              onClick={() =>
                                setEdited(current => (current ? setSlot(current, slot, activeLang, ai[activeLang]) : current))
                              }
                              className="min-h-11 border border-border bg-background px-3 text-xs font-medium hover:bg-secondary"
                            >
                              {reviewText(locale, "Restore AI draft text")}
                            </button>
                          )}
                        </div>
                      )}

                      {evidenceIds.length > 0 && (
                        <div className="mt-3">
                          <p className="mb-2 text-xs text-muted-foreground">{reviewText(locale, "Cited evidence")}</p>
                          <div className="flex flex-wrap gap-2">
                            {evidenceIds.map(ev => (
                              <InlineEvidenceChip
                                key={`${slot.location}-${ev.id}`}
                                locale={locale}
                                itemId={ev.id}
                                kind={ev.kind}
                                item={packetItemMap.get(ev.id)}
                              />
                            ))}
                          </div>
                        </div>
                      )}

                      {slot.covers && (
                        <p className="mt-2 text-xs text-muted-foreground">
                          {reviewText(locale, "Risk coverage")}: <bdi dir="ltr" className="font-mono">{slot.covers.join(", ")}</bdi>
                        </p>
                      )}
                    </div>
                  </details>
                );
              })}
            </div>
          </section>

          {/* 2i. Edit-reason checkboxes appear only after a change has been made */}
          {isDirty && (
            <section className="border border-border bg-card p-4 sm:p-6" data-edit-reasons>
              <h2 className="text-lg font-semibold">{reviewText(locale, "Why was the draft edited?")}</h2>
              <div className="mt-3 grid gap-1 sm:grid-cols-2">
                {EDIT_REASONS.map(reason => (
                  <label key={reason} className="flex min-h-11 items-center gap-3 border border-border px-3 text-sm">
                    <input
                      type="checkbox"
                      checked={reasons.includes(reason)}
                      onChange={e =>
                        setReasons(list => (e.target.checked ? [...list, reason] : list.filter(value => value !== reason)))
                      }
                    />
                    {reviewText(locale, editReasonText[reason])}
                  </label>
                ))}
              </div>
            </section>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
            <button
              disabled={!canSave || !!pending}
              className="min-h-11 bg-primary px-5 font-medium text-primary-foreground disabled:opacity-50"
            >
              {pending === "save" ? reviewText(locale, "Saving") : reviewText(locale, "Save editorial changes")}
            </button>
          </div>
        </form>
      )}

      {/* 2h. Code-owned screening context rendered as a read-only table */}
      <section className="mt-6 border border-border bg-card p-4 sm:p-6">
        <h2 className="text-lg font-semibold">{reviewText(locale, "Screening context")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {reviewText(locale, "Read-only results from the screening system. They cannot be edited here.")}
        </p>
        <ScreeningContextTable
          locale={locale}
          context={draft.ai_output?.shariah_context ?? []}
          screenings={packet.screenings}
          items={packet.items}
        />
      </section>

      {/* Full evidence packet reference */}
      <details className="group mt-4 border border-border bg-card">
        <summary className="min-h-11 cursor-pointer px-4 py-3 font-medium">{reviewText(locale, "Evidence packet")}</summary>
        <div className="border-t border-border p-4">
          <p className="text-xs text-muted-foreground">
            {reviewText(locale, "Packet hash")} <bdi dir="ltr" className="font-mono">{packet.packet_hash}</bdi>
          </p>
          <div className="mt-4 space-y-3">
            {packet.items.map(item => (
              <article key={item.id} className="border border-border p-3">
                <div className="flex flex-wrap justify-between gap-2 text-xs">
                  <bdi dir="ltr" className="font-mono">{item.id}</bdi>
                  <span>{item.unavailable ? reviewText(locale, "Unavailable") : reviewText(locale, "Available")}</span>
                </div>
                <p className="mt-2 text-sm">{item.kind} · {item.unit}</p>
                <p className="mt-1 break-all text-xs text-muted-foreground">
                  {item.value === null ? (item.unavailable ?? "—") : String(item.value)} {item.unit}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">{item.source.label} · {item.date}</p>
                {item.source.url && (
                  <a href={item.source.url} target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-11 items-center text-sm underline underline-offset-4">
                    {reviewText(locale, "Open source")}
                  </a>
                )}
              </article>
            ))}
          </div>
        </div>
      </details>

      {/* 2e. Analyst approval checklist + plain-word disabled reasons + Save and approve */}
      <section className="mt-6 border border-border bg-card p-4 sm:p-6">
        <h2 className="text-lg font-semibold">{reviewText(locale, "Analyst approval checklist")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {reviewText(locale, "All six answers are required to approve. Approval never publishes.")}
        </p>
        <div className="mt-3 space-y-1">
          {CHECKLIST.map(key => (
            <label key={key} className="flex min-h-11 items-center gap-3 border-b border-border py-2 text-sm">
              <input
                type="checkbox"
                checked={checklist[key] === true}
                onChange={e => setChecklist(current => ({ ...current, [key]: e.target.checked }))}
              />
              {reviewText(locale, checklistText[key])}
            </label>
          ))}
        </div>

        {!canApprove && missingApproveReasons.length > 0 && (
          <div className="mt-4 border-s-2 border-border bg-secondary/40 px-3 py-2 text-xs text-muted-foreground" data-approve-reasons>
            <p className="font-medium text-foreground">{reviewText(locale, "Before approving")}</p>
            <ul className="mt-1 list-disc space-y-1 ps-4">
              {missingApproveReasons.map((reason, idx) => (
                <li key={idx}>{reason}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          {canSaveAndApprove && (
            <button
              type="button"
              disabled={!!pending}
              onClick={saveAndApprove}
              className="min-h-11 bg-primary px-5 font-semibold text-primary-foreground disabled:opacity-40"
            >
              {pending === "save_and_approve" ? reviewText(locale, "Saving and approving") : reviewText(locale, "Save and approve")}
            </button>
          )}
          <button
            type="button"
            disabled={!canApprove || !!pending}
            onClick={() => transition("approved")}
            className="min-h-11 bg-primary px-5 font-semibold text-primary-foreground disabled:opacity-40"
          >
            {pending === "approved" ? reviewText(locale, "Approving") : reviewText(locale, "Approve draft")}
          </button>
          {availableTransitions
            .filter(next => next !== "approved")
            .map(next => (
              <button
                type="button"
                key={next}
                disabled={!activeAnalyst || !!pending}
                onClick={() => transition(next)}
                className="min-h-11 border border-border px-4 hover:bg-secondary disabled:opacity-40"
              >
                {reviewText(locale, transitionLabel(next))}
              </button>
            ))}
        </div>
      </section>

      {/* 2j. Regenerate section collapsed by default with estimated token cost */}
      <details className="mt-6 border border-border bg-card" data-regenerate-disclosure>
        <summary className="min-h-11 cursor-pointer px-4 py-3 text-lg font-semibold">
          {reviewText(locale, "Regenerate after inspection")}
        </summary>
        <form
          onSubmit={e => {
            e.preventDefault();
            const form = new FormData();
            form.set("draft_id", draft.id);
            form.set("guidance", guidance);
            void run(regenerateAction, form, "regenerate");
          }}
          className="border-t border-border p-4 sm:p-6"
        >
          <p className="text-sm text-muted-foreground">
            {reviewText(locale, "Use only after reviewing why the prior output failed or needs correction.")}
          </p>
          <p className="mt-2 text-xs text-muted-foreground" data-estimated-tokens>
            {reviewText(locale, "Estimated token cost")}:{" "}
            <bdi dir="ltr" className="font-mono font-medium text-foreground">
              {meta?.estimatedTokens ? `${formatNumber(meta.estimatedTokens, locale)} tokens` : reviewText(locale, "Up to the configured token limit")}
            </bdi>
          </p>
          <label className="mt-4 block text-sm">
            <span className="mb-2 block text-muted-foreground">{reviewText(locale, "Regeneration guidance")}</span>
            <textarea
              value={guidance}
              onChange={e => setGuidance(e.target.value)}
              maxLength={1200}
              rows={3}
              className="w-full border border-input bg-background p-3"
            />
          </label>
          <button
            disabled={!activeAnalyst || !guidance.trim() || !!pending}
            className="mt-3 min-h-11 border border-border px-4 hover:bg-secondary disabled:opacity-40"
          >
            {pending === "regenerate" ? reviewText(locale, "Regenerating") : reviewText(locale, "Regenerate draft")}
          </button>
        </form>
      </details>

      {feedback && <Message error={isError}>{feedback}</Message>}
    </ResearchFrame>
  );
}

function modelOnlyFromModel(draft: ModelDraft): ModelDraft {
  return {
    title: draft.title,
    summary: draft.summary,
    plain_summary: draft.plain_summary,
    business_overview: draft.business_overview,
    financial_highlights: draft.financial_highlights,
    strengths: draft.strengths,
    risks: draft.risks,
    valuation_discussion: draft.valuation_discussion,
    analyst_view: draft.analyst_view,
    what_would_change_the_view: draft.what_would_change_the_view,
    open_questions_for_analyst: draft.open_questions_for_analyst,
    data_limitations: draft.data_limitations,
  };
}

function transitionLabel(state: ResearchState) {
  const labels: Partial<Record<ResearchState, string>> = {
    generated: "Draft generated",
    failed: "Failed",
    in_review: "Move to review",
    changes_requested: "Request changes",
    edited: "Mark edited",
    rejected: "Reject draft",
  };
  return labels[state] ?? stateLabel(state);
}
