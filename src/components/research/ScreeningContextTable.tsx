"use client";
import type { PacketItem, PacketRun } from "@/ai/research/contracts";
import type { ScreeningContext } from "@/ai/research/draft";
import { formatDate, formatNumber } from "@/lib/format";
import type { Locale } from "../accounts/types";
import { reviewText } from "./research-ui";

export interface ScreeningContextTableProps {
  locale: Locale;
  context: ScreeningContext;
  screenings: PacketRun[];
  items: PacketItem[];
}

function statusDisplay(status: string) {
  const labels: Record<string, string> = {
    passes_selected_methodology: "Likely Compliant",
    requires_review: "Requires Review",
    fails_selected_methodology: "Likely Non-Compliant",
    insufficient_data: "Insufficient Data",
  };
  return labels[status] ?? status;
}

export function ScreeningContextTable({ locale, context, screenings, items }: ScreeningContextTableProps) {
  const itemByKey = new Map(items.map(i => [i.id, i]));
  const runByMethodology = new Map(screenings.map(s => [s.methodology, s]));

  if (context.length === 0 && screenings.length === 0) {
    return (
      <p className="mt-3 text-sm text-muted-foreground">
        {reviewText(locale, "No screening context recorded in this packet.")}
      </p>
    );
  }

  return (
    <div className="mt-4 space-y-5" data-screening-context>
      {context.map(run => {
        const packetRun = runByMethodology.get(run.methodology);
        const packetSource = items.find(i => i.kind === "screening" && i.id.includes(run.methodology))?.source;
        const rows = packetRun?.reasons.length
          ? packetRun.reasons.map((reason, idx) => {
              const criterionItem = reason.criterionId
                ? itemByKey.get(`scr.${run.methodology}.${reason.criterionId}`)
                : undefined;
              const valueStr = reason.ratio !== null
                ? `${formatNumber(reason.ratio, locale, { maximumFractionDigits: 2 })}${reason.thresholdUnit?.startsWith("percent") ? "%" : ""}${reason.threshold !== null ? ` / ${formatNumber(reason.threshold, locale, { maximumFractionDigits: 2 })}${reason.thresholdUnit?.startsWith("percent") ? "%" : ""}` : ""}`
                : "—";
              const resultText = run.reasons[idx]?.[locale] ?? run.reasons[idx]?.en ?? reason.kind;
              const source = criterionItem?.source ?? packetSource;
              return {
                key: `${run.methodology}-${reason.criterionId ?? idx}`,
                rule: reason.label || reason.criterionId || reviewText(locale, "Screening rule"),
                value: valueStr,
                result: resultText,
                source,
              };
            })
          : run.reasons.map((reason, idx) => ({
              key: `${run.methodology}-reason-${idx}`,
              rule: reviewText(locale, "Screening rule"),
              value: "—",
              result: reason[locale] || reason.en,
              source: packetSource,
            }));

        return (
          <div key={`${run.methodology}-${run.version}`} className="border border-border bg-background">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-secondary/40 px-4 py-3 text-sm">
              <span className="font-medium">
                {run.label} · <bdi dir="ltr" className="font-mono text-xs">{run.version}</bdi>
              </span>
              <span className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                <span className="border border-border px-2 py-0.5 text-foreground">
                  {reviewText(locale, statusDisplay(run.status))}
                </span>
                <bdi dir="ltr">{formatDate(run.data_as_of, locale)}</bdi>
              </span>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-start text-xs text-muted-foreground">
                  <th scope="col" className="px-4 py-2.5 text-start font-medium">{reviewText(locale, "Rule")}</th>
                  <th scope="col" className="px-4 py-2.5 text-start font-medium">{reviewText(locale, "Value")}</th>
                  <th scope="col" className="px-4 py-2.5 text-start font-medium">{reviewText(locale, "Result")}</th>
                  <th scope="col" className="px-4 py-2.5 text-start font-medium">{reviewText(locale, "Source")}</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-3 text-muted-foreground">
                      {reviewText(locale, "All recorded screening rules passed with no additional issues.")}
                    </td>
                  </tr>
                ) : (
                  rows.map(row => (
                    <tr key={row.key} className="border-b border-border/60 last:border-b-0">
                      <td data-label={reviewText(locale, "Rule")} className="px-4 py-3 font-medium">{row.rule}</td>
                      <td data-label={reviewText(locale, "Value")} className="px-4 py-3 font-mono text-xs">
                        <bdi dir="ltr">{row.value}</bdi>
                      </td>
                      <td data-label={reviewText(locale, "Result")} className="px-4 py-3">{row.result}</td>
                      <td data-label={reviewText(locale, "Source")} className="px-4 py-3 text-xs">
                        {row.source?.url ? (
                          <a href={row.source.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-4">
                            {row.source.label}
                          </a>
                        ) : (
                          <span>{row.source?.label ?? "—"}</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}
