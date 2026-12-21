"use client";
import { FileSearch } from "lucide-react";
import { activeAdminSection, activeResearchSubLink } from "@/lib/auth/admin-navigation";
import { localePath } from "@/lib/auth/paths";
import type { Locale } from "../accounts/types";
import { reviewText } from "./research-ui";

export interface ResearchNavGroupProps {
  locale: Locale;
  role: "admin" | "editor";
  currentPath: string;
  inReviewCount?: number;
  variant: "desktop" | "mobile";
}

export function ResearchNavGroup({
  locale,
  role,
  currentPath,
  inReviewCount = 0,
  variant,
}: ResearchNavGroupProps) {
  const isResearchSection = activeAdminSection(currentPath) === "/admin/research";
  const activeSub = activeResearchSubLink(currentPath);
  const subLinks = [
    { href: "/admin/research" as const, label: "Drafts", adminOnly: false },
    { href: "/admin/research/queue" as const, label: "Refresh queue", adminOnly: false },
    { href: "/admin/research/settings" as const, label: "Settings", adminOnly: true },
  ].filter(item => !item.adminOnly || role === "admin");

  return (
    <div className={variant === "desktop" ? "flex flex-col gap-1" : "grid gap-1"} data-research-nav={variant}>
      <a
        href={localePath(locale, "/admin/research")}
        className={
          variant === "desktop"
            ? `flex min-h-11 shrink-0 items-center justify-between gap-2 rounded px-3 text-sm transition-colors ${
                isResearchSection ? "bg-secondary text-foreground font-medium" : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`
            : `flex min-h-11 items-center justify-between gap-2 px-3 text-sm hover:bg-secondary ${
                isResearchSection ? "bg-secondary/70 font-medium text-foreground" : ""
              }`
        }
      >
        <span className="flex items-center gap-3">
          <FileSearch aria-hidden="true" size={16} strokeWidth={1.6} />
          {reviewText(locale, "Research")}
        </span>
        {inReviewCount > 0 && (
          <span
            aria-label={`${inReviewCount} ${reviewText(locale, "in review")}`}
            className="inline-flex min-w-6 items-center justify-center rounded-full border border-border bg-background px-2 py-0.5 font-mono text-xs text-foreground"
          >
            <bdi dir="ltr">{inReviewCount}</bdi>
          </span>
        )}
      </a>
      <div className="flex flex-col gap-0.5 border-s border-border ms-5 ps-2">
        {subLinks.map(item => {
          const active = activeSub === item.href;
          return (
            <a
              key={item.href}
              href={localePath(locale, item.href)}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-11 items-center rounded px-3 text-sm transition-colors ${
                active ? "bg-secondary text-foreground font-medium" : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              {reviewText(locale, item.label)}
            </a>
          );
        })}
      </div>
    </div>
  );
}
