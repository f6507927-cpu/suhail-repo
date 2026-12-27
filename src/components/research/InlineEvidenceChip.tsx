"use client";
import { useId, useState } from "react";
import type { PacketItem } from "@/ai/research/contracts";
import { formatDate, formatNumber } from "@/lib/format";
import type { Locale } from "../accounts/types";
import { reviewText } from "./research-ui";

export interface InlineEvidenceChipProps {
  locale: Locale;
  itemId: string;
  kind: "fig" | "cite" | "ref";
  item: PacketItem | undefined;
}

function formatItemValue(item: PacketItem, locale: Locale): string {
  if (item.value === null) return item.unavailable ?? "—";
  if (typeof item.value === "number") {
    const formatted = formatNumber(item.value, locale, { maximumFractionDigits: 4 });
    return item.unit.startsWith("percent") ? `${formatted}%` : `${formatted} ${item.unit}`;
  }
  return `${String(item.value)}${item.unit ? ` ${item.unit}` : ""}`;
}

export function InlineEvidenceChip({ locale, itemId, kind, item }: InlineEvidenceChipProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const preview = item && item.value !== null && kind === "fig" ? formatItemValue(item, locale) : null;

  return (
    <span className="inline-flex max-w-full flex-col align-top">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(v => !v)}
        data-evidence-chip={itemId}
        className={`inline-flex min-h-11 items-center gap-2 rounded border px-3 py-1 text-start text-xs transition-colors ${
          open ? "border-primary bg-primary/10 text-foreground" : "border-border bg-secondary/60 text-foreground hover:bg-secondary"
        }`}
      >
        <span className="text-muted-foreground">{kind === "fig" ? "fig" : kind === "cite" ? "cite" : "ref"}</span>
        <bdi dir="ltr" className="font-mono font-medium">{itemId}</bdi>
        {preview && <bdi dir="ltr" className="font-mono text-muted-foreground">({preview})</bdi>}
      </button>
      {open && (
        <div
          id={panelId}
          role="region"
          aria-label={`${reviewText(locale, "Evidence details")}: ${itemId}`}
          className="mt-2 max-w-md border border-border bg-background p-3 text-xs leading-5"
        >
          {!item ? (
            <p className="text-muted-foreground">{reviewText(locale, "Evidence item not found in packet.")}</p>
          ) : (
            <dl className="grid gap-1.5">
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="text-muted-foreground">{reviewText(locale, "Value")}</dt>
                <dd className="font-mono font-medium">
                  <bdi dir="ltr">{formatItemValue(item, locale)}</bdi>
                </dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="text-muted-foreground">{reviewText(locale, "Unit")}</dt>
                <dd className="font-mono"><bdi dir="ltr">{item.unit}</bdi></dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="text-muted-foreground">{reviewText(locale, "Date")}</dt>
                <dd><bdi dir="ltr">{formatDate(item.date, locale)}</bdi></dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2">
                <dt className="text-muted-foreground">{reviewText(locale, "Source")}</dt>
                <dd>
                  {item.source.url ? (
                    <a
                      href={item.source.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-11 items-center underline underline-offset-4"
                    >
                      {item.source.label}
                    </a>
                  ) : (
                    <span>{item.source.label}</span>
                  )}
                </dd>
              </div>
            </dl>
          )}
        </div>
      )}
    </span>
  );
}
