import { expect, test } from "@playwright/test";
import { researchArabic } from "../src/i18n/approved-arabic-research";

const copy = (locale: string, source: string) => locale === "ar" ? researchArabic[source] : source;

for (const locale of ["ar", "en"] as const) {
  test(`P4 ${locale} phone: gate off is blank; eligible stock shows the summary first without cookies or overflow`, async ({ page, context }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    const waitForResearch = () => page.waitForResponse(response => response.url().includes("/api/stock-research/"));
    const off = waitForResearch();
    await page.goto(`/?locale=${locale}&mode=public&stock=gate-off`);
    expect((await off).status()).toBe(404);
    await expect(page.locator("#stock-research")).toHaveCount(0);
    const on = waitForResearch();
    await page.goto(`/?locale=${locale}&mode=public&stock=eligible`);
    const response = await on;
    expect(response.headers()["cache-control"]).toBe("no-store");
    expect(response.headers()["set-cookie"]).toBeUndefined();
    const section = page.locator("#stock-research");
    await expect(section).toBeVisible();
    await expect(section.locator("h2 + ul[data-research-summary] > li")).toHaveCount(3);
    await expect(section.locator("ul[data-research-summary] bdi.font-mono[dir=ltr]")).toHaveText("2");
    await expect(section.getByText(copy(locale, "Why this changed"))).toBeVisible();
    await expect(section.getByText(copy(locale, "New filing data is available."))).toBeVisible();
    await expect(section.getByText(copy(locale, "Why this may be out of date"))).toBeVisible();
    if (locale === "ar") await expect(section.locator("[data-language-notice]")).toBeVisible();
    await section.locator("summary").click();
    await expect(section.getByText("Synthetic evidence record")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
    expect(await context.cookies()).toEqual([]);
    await page.goto(`/?locale=${locale}&mode=public&stock=hidden`);
    await expect(section.getByText(copy(locale, "The analyst’s view is not available for the current screening result."))).toBeVisible();
    await expect(section.getByText(/Synthetic private-to-public thesis|رأي المحلل في المثال التجريبي/)).toHaveCount(0);
  });
}

test("phone review: edit reasons appear only after edit, dirty text blocks Approve, and Save and approve appears when ready", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/?locale=en");
  const approval = page.locator("[data-sticky-review-bar]").getByRole("button", { name: "Approve draft", exact: true });
  await expect(approval).toBeDisabled();
  await expect(page.locator("[data-edit-reasons]")).toHaveCount(0);
  // Six approval checklist checkboxes are visible before any edit.
  const checklistBoxes = page.locator('input[type="checkbox"]');
  await expect(checklistBoxes).toHaveCount(6);
  for (let i = 0; i < 6; i++) await checklistBoxes.nth(i).check();
  await expect(approval).toBeEnabled();

  // Edit the first open field -> unsaved marker + edit reasons appear, Approve becomes disabled.
  const firstText = page.locator("details[open] textarea").first();
  await firstText.fill((await firstText.inputValue()) + " — analyst edit");
  await expect(page.locator("[data-unsaved-marker]")).toBeVisible();
  await expect(page.locator("[data-edit-reasons]")).toBeVisible();
  await page.locator('[data-edit-reasons] input[type="checkbox"]').first().check();
  await expect(page.locator("[data-sticky-review-bar]").getByRole("button", { name: "Save and approve", exact: true })).toBeEnabled();

  await page.getByRole("button", { name: "Save editorial changes", exact: true }).click();
  await expect(page.locator("#recording")).toContainText("edit_reasons");
  const fields = Object.fromEntries(JSON.parse(await page.locator("#recording").textContent() ?? "[]"));
  expect(JSON.parse(String(fields.text))).not.toHaveProperty("shariah_context");
  expect(fields.edit_reasons).not.toContain("[");
});

test("opening a generated draft as an active analyst automatically moves it to in_review with no extra click", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/?locale=en&mode=generated&shell=1");
  await expect(page.locator("#recording")).toContainText("fixture");
  await expect(page.locator("[data-sticky-review-bar]")).toContainText("In review");
});

test("admin side menu shows Research sub-links, active states, badge, mobile drawer, and hides Settings from editors", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const [mode, href] of [
    ["list", "/en/admin/research"],
    ["queue", "/en/admin/research/queue"],
    ["settings", "/en/admin/research/settings"],
  ] as const) {
    await page.goto(`/?locale=en&mode=${mode}&shell=1`);
    const nav = page.locator('[data-research-nav="desktop"]');
    await expect(nav).toBeVisible();
    await expect(nav.getByText("Research")).toBeVisible();
    await expect(nav.locator(`a[href="${href}"][aria-current="page"]`)).toHaveCount(1);
    await expect(nav.getByText("2", { exact: true })).toBeVisible();
  }

  // Editor does not see Settings sub-link.
  await page.goto("/?locale=en&mode=list&shell=1&role=editor");
  const editorNav = page.locator('[data-research-nav="desktop"]');
  await expect(editorNav.locator('a[href="/en/admin/research/settings"]')).toHaveCount(0);
  await expect(editorNav.locator('a[href="/en/admin/research/queue"]')).toHaveCount(1);

  // Mobile drawer works at 375x812.
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/?locale=en&mode=list&shell=1");
  await page.locator("details summary").first().click();
  await expect(page.locator('[data-research-nav="mobile"]')).toBeVisible();
  await expect(page.locator('[data-research-nav="mobile"] a[href="/en/admin/research"][aria-current="page"]')).toHaveCount(1);
});

test("review page inline evidence chip expands in place and validation link scrolls to field", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/?locale=en&mode=blocked&shell=1");
  const validationBtn = page.locator("[data-validation-list] button").first();
  await expect(validationBtn).toContainText("Summary · English");
  await validationBtn.click();
  await expect(page.locator("#field-summary")).toHaveAttribute("open", "");
  // Open Financial highlights · 1 to expand an inline evidence chip in place.
  const firstChipField = page.locator("#field-financial_highlights-0");
  await firstChipField.locator("summary").click();
  const chip = firstChipField.locator("[data-evidence-chip]").first();
  await chip.click();
  await expect(chip).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("[data-screening-context] table")).toBeVisible();
  await expect(page.locator("[data-regenerate-disclosure]")).not.toHaveAttribute("open", "");
});

for (const locale of ["ar", "en"] as const) {
  for (const mode of ["review", "list"] as const) {
    test(`${locale} desktop and phone screenshots for ${mode} with no horizontal overflow`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(`/?locale=${locale}&mode=${mode}&shell=1`);
      await expect(page.locator("html")).toHaveAttribute("dir", locale === "ar" ? "rtl" : "ltr");
      await expect(page.locator("h1")).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await page.screenshot({ path: `generated-artifacts/research-ui/desktop-${locale}-${mode}.png`, fullPage: true });

      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(`/?locale=${locale}&mode=${mode}&shell=1`);
      await expect(page.locator("h1")).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await page.screenshot({ path: `generated-artifacts/research-ui/phone-${locale}-${mode}.png`, fullPage: true });
    });
  }
}

test("settings start off and leave unconfigured thresholds blank", async ({ page }) => {
  await page.goto("/?locale=en&mode=settings");
  for (const checkbox of await page.locator('input[type="checkbox"]').all()) await expect(checkbox).not.toBeChecked();
  await expect(page.locator('[name="max_packet_age_days"]')).toHaveValue("");
  await expect(page.locator('[name="monthly_token_budget"]')).toHaveValue("0");
});

test("admin list offers explicit reconciliation only for a requested draft and filters cleanly", async ({ page }) => {
  await page.goto("/?locale=en&mode=list");
  await expect(page.getByText("Research drafts cannot be generated until the research prompt is approved.")).toHaveCount(0);
  await expect(page.locator("[data-missing-coverage-note]")).toBeVisible();
  const button = page.getByRole("button", { name: "Mark as abandoned and release reserved tokens", exact: true });
  await expect(button).toHaveCount(1);
  await button.click();
  await expect(page.locator("#recording")).toContainText("abandoned-fixture");
  const fields = Object.fromEntries(JSON.parse(await page.locator("#recording").textContent() ?? "[]"));
  expect(fields.draft_id).toBe("abandoned-fixture");

  // Search box filters by company name
  await page.getByPlaceholder("Search by ticker or company name").fill("Alpha");
  await expect(page.locator("[data-drafts-table] tbody tr")).toHaveCount(1);
  await expect(page.locator("[data-drafts-table] tbody tr").first()).toContainText("SYNTHETIC");
});

for (const locale of ["ar", "en"]) {
  test(`${locale} phone queue shows counts and records only the explicitly requested draft`, async ({ page }) => {
    await page.goto(`/?locale=${locale}&mode=queue`);
    await expect(page.locator("html")).toHaveAttribute("dir", locale === "ar" ? "rtl" : "ltr");
    await expect(page.getByRole("heading", { name: copy(locale, "Research refresh queue") })).toBeVisible();
    await expect(page.locator("dt").filter({ hasText: copy(locale, "New filing") }).locator("..").locator("dd")).toHaveText("2");
    await expect(page.locator("dt").filter({ hasText: copy(locale, "Approval out of date") }).locator("..").locator("dd")).toHaveText("0");
    await expect(page.getByRole("button", { name: copy(locale, "Refresh in progress") })).toBeDisabled();
    await expect(page.locator("#recording")).toBeEmpty();
    await page.getByRole("button", { name: copy(locale, "Request refresh"), exact: true }).click();
    expect(Object.fromEntries(JSON.parse(await page.locator("#recording").textContent() ?? "[]")))
      .toEqual({ draft_id: "approved-fixture" });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: `generated-artifacts/research-ui/phone-${locale}-queue.png` });
  });
  test(`${locale} phone review highlights revised prose and ties unchanged passages to changed evidence`, async ({ page }) => {
    await page.goto(`/?locale=${locale}&mode=refresh`);
    const highlights = page.getByRole("region", { name: copy(locale, "Changed passages"), exact: true });
    await expect(highlights.getByRole("heading", { name: copy(locale, "Changed passages") })).toBeVisible();
    await expect(highlights.locator('p[lang="en"] mark')).toContainText("A recent filing changed the available evidence.");
    await expect(highlights.locator('p[lang="ar"] mark')).toContainText("غيّر التقرير الجديد البيانات المتاحة.");
    expect(await highlights.locator("[data-refresh-passage]").count()).toBeGreaterThan(1);
    await expect(highlights.getByText(copy(locale, "Changed evidence") + ":").first()).toBeVisible();
    await highlights.getByText(copy(locale, "Packet changes")).click();
    await expect(highlights.locator("details").getByText("fin.total_revenue.FY2025", { exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: `generated-artifacts/research-ui/phone-${locale}-refresh.png` });
  });
}
