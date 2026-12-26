# Suhail — Decision Log

## 24 December 2026 — interface wording review, with AI-drafted Arabic

| ID | Decision |
| --- | --- |
| D-233 | **One-time exception to D-216 and D-224 for the enumerated interface texts.** The founder asked Claude to review the 216 pending rows and to draft and approve the Arabic, then accepted the result on 24 December 2026. The revised English and the AI-drafted Arabic are applied for 212 rows, pinned in `tests/fixtures/arabic-research-approval.json`; earlier human-written approvals keep precedence. **No native Arabic speaker has checked this wording yet.** Four rows are unchanged and pending the lawyer: the Privacy and Terms bodies (O-7), the AI-assisted disclosure and the conflict notice. The screening table now uses the specification status names (Likely Compliant, Likely Non-Compliant, Requires Review, Insufficient Data). Two draft states, "Draft requested" and "Draft generated", were added afterwards because "Requested" and "Generated" already carry Arabic for other pages; the founder has not yet confirmed those two. This is not the public research copy approval: `PUBLIC_RESEARCH_COPY_APPROVED` stays false and O-9, O-10, O-11 and O-13 stay open. New research copy still needs human-authored Arabic. |

## Research review UX and admin side navigation (UI only)

| ID | Decision |
| --- | --- |
| D-230 | **Research side navigation with sub-links.** Add a Research entry to the admin side navigation (`AdminShell` desktop sidebar and mobile drawer) visible to `admin` and `editor`, with sub-links Drafts (`/admin/research`), Refresh queue (`/admin/research/queue`), and admin-only Settings (`/admin/research/settings`), and active state across all three pages. `ResearchNavGroup` supports an optional `in_review` badge prop, but the shared `admin/(protected)/layout.tsx` omits a layout-wide count query to preserve the 5-query admin request budget enforced by `tests/performance-request.test.ts`. All new navigation labels live in `src/components/research/` and enter `docs/arabic-drafts.json` as `PENDING HUMAN-AUTHORED ARABIC` with English fallback. |
| D-231 | **Evidence-first review page and automatic transition to `in_review`.** Upgrade `/admin/research/[id]` without changing migrations, validators, state machine, gates, or budget logic: compact metadata header (ticker, company, requester/time, packet date, model, state, small draft ID), sticky review bar with Approve / Save-and-approve (orchestrating the existing `in_review → edited → in_review → approved` transitions atomically) and plain-word disabled reasons, collapsible fields (changed or blocked open by default) with a single-language AR/EN toggle and paired read-only reference below, clickable validation issues using human field labels, in-place expandable evidence chips for `{{fig:…}}`/`{{cite:…}}`/cited IDs, live `{{fig:…}}` token protection and save validation, a read-only code-owned screening context table replacing the JSON dump, dirty-only edit-reason checkboxes, and a collapsed Regenerate disclosure showing estimated token cost. Opening a `generated` draft as an active analyst automatically transitions it to `in_review` with a `research_transition` audit event. |
| D-232 | **Drafts list metadata, filtering, and coverage visibility.** Upgrade `/admin/research` to display ticker, company name, state, blocking count, requester, date, and age; add state, "Needs my review", and ticker/company search filters; show ticker and company name in the request dropdown; and explain when in-universe stocks are omitted for lacking an assigned coverage analyst. All new strings remain `PENDING HUMAN-AUTHORED ARABIC` with English fallback (no invented Arabic). |

## AI research P4 — gated stock-page publication

| ID | Decision |
| --- | --- |
| D-223 | **Prepare publication without opening the gate.** Migration 0026 keeps append-only publish, update and withdrawal events tied to approved drafts and the real approving analyst’s profile. The current version is derived. Only active analyst administrators with AAL2 can write through the UI. An update requires an approved refresh of the current publication. Approval alone never publishes. |
| D-224 | **Stock-page-only presentation; pending copy stays pending.** Keep the stock shell on ISR but read the gated projection without caching, so a new read hides publication when the gate closes and hides the analyst view on a non-pass or uncleared latch. No home card, menu item, public list or legal body change. New Arabic strings and the AI-assisted disclosure remain pending human review; `PUBLIC_RESEARCH_COPY_APPROVED` stays false. O-9, O-10, O-11 and the publication-copy portion of O-13 remain unresolved. |

## Founder’s provisional research approvals

| ID | Decision |
| --- | --- |
| D-221 | **O-12 answered provisionally; adjustable later.** Any active analyst with the existing review permissions may approve; the analyst need not cover that stock. If publication is separately authorised, research belongs on the stock page only, not on an Editor’s Pick card. The founder records the first ten real packets and model outputs on his own machine, never from hosted CI or any machine in this workspace. Tokens are the budget unit, and hiding the analyst view at read time when the default methodology stops passing is confirmed. Suggested starting values to enter in Research settings: 300,000 tokens per month, 10% price movement, and 90 days since approval or publication. These are not application defaults and have not been applied. O-9, O-10, and O-11 remain open. |
| D-222 | **O-13 answered provisionally, for two exact artifacts only.** The founder approves `BANNED_AR` in `src/ai/research/banned-phrases.ts` and the existing English `RESEARCH_SYSTEM_PROMPT` in `src/lib/research/prompt.ts` unchanged. The English prompt instructs bilingual generation; this is not approval of an Arabic-language prompt or of Arabic admin-screen labels or the Arabic AI-assisted disclosure (P4). The labels keep their English fallback and `PENDING HUMAN-AUTHORED ARABIC` review rows. The wording flag is enabled, but provider credentials and configured research scope remain necessary. O-9, O-10 and O-11 remain open, and no publication or legal gate is enabled. |

## 23 November 2026 — AI research P3, private refresh

| ID | Decision |
| --- | --- |
| D-218 | **Record staleness without changing approved text.** Compare genuine stored filing dates, production screening hashes/statuses, comparable month-end closes and approval age. Use configured thresholds and append only changed flag states with an atomic audit. No job may request generation. |
| D-219 | **Hide the analyst view on the live default screening result.** A non-pass or missing result hides the private projection immediately. A recorded stop remains hidden after recovery until an active analyst confirms the current passing run; that confirmation and its evidence are audited. |
| D-220 | **Refresh from the latest approved draft, by request only.** Keep the linked version and code-owned evidence diff, use P2 limits and reconciliation, validate all returned text, and highlight the changed passages in the existing analyst workflow. Publishing, public output, legal copy and the O-13 generation gate stay unchanged. |

## 18 November 2026 — P2 review corrections

| ID | Decision |
| --- | --- |
| D-217 | **Auditable settings, explicit orphan reconciliation and compact prompts.** Research settings/gate writes lock their singleton row and retain complete before/after budget, scope, threshold and gate evidence in the same transaction's audit event, including evidence cleared when disabling the gate. An admin-only manual action can mark a `requested` draft `failed / abandoned`; it releases only that draft's tracked reservation and frees its active-stock slot. No arbitrary timeout is introduced. Reservation amount, UTC month and attempt/settlement identity are stored on the draft so retry, repeated reconciliation and a late provider response cannot release another reservation or resurrect a failed draft; late reported usage is charged once. Unknown usage still follows D-216, except that an explicit admin abandonment releases the outstanding reservation. Pre-existing aggregate-only reservations cannot be safely attributed retrospectively and are never guessed or reset. Migration 0024 adds this tracking without editing 0023; neither is applied to Supabase here. Prompt version 2 isolates only free text (with per-request unpredictable boundaries and separate analyst guidance); identifiers, enums, dates and numbers remain structured, and repeated exact text shares a referenced section. Prompt-size comparisons use an offline, explicitly labelled legacy reference tokenizer, not a live provider request or a claim about current-model billing. The tokenizer is a development-only measurement dependency. O-13 still blocks live generation; publishing remains off, and no public/legal text changes. |

## 18 November 2026 — AI research P2, private generation and review

| ID | Decision |
| --- | --- |
| D-216 | **P2 implementation only; publishing remains off.** Private research packets/events are append-only, model output is immutable after generation, and the database guards transitions and approval against the current validated text hash, open blocks, an active analyst and all six checklist answers. Admin/editor MFA guards are rechecked inside short role-locked write transactions; provider calls and stored-evidence reads run outside write transactions. Manual requests only, bounded by configured coverage/universe/sectors/active-stock limits. Budget starts at zero, stock cap zero and allowed sectors empty; freshness/price thresholds have no invented operational defaults. Each attempt atomically reserves input+output ceilings against its UTC month, then true-ups reported tokens; unknown transport usage conservatively consumes the reservation, and crash reservations are not automatically reclaimed. Only structural JSON/schema/truncation failures retry once; content failures remain blocking findings for the analyst. The server-only Anthropic SDK uses the documented `output_config.format` shape; its tuple-transform limitation is handled only in the transport schema, while the original P1 schema still validates exactly three short summary lines. Arabic research prompt/list approval remains unresolved (O-13), so real generation is refused until reviewed code records that approval. The P2 brief forbids invented/machine-translated Arabic UI wording: new private research rows remain visibly **PENDING HUMAN-AUTHORED ARABIC** in the review inventory, a narrow call-site exception to D-138, not an Arabic proposal or approval. Existing approvals, public pages, legal text, screening decisions and P1 packet hashes are unchanged. Migration 0023 is prepared only, never applied to Supabase here; tests use disposable PostgreSQL and recorded providers only. Publication transitions remain refused throughout P2, irrespective of valid evidence for a future gate change. No P3/P4 work, live provider call, hosted write or deployment is authorised. |

## 18 November 2026 — AI research P1, fixture-only contracts

| ID | Decision |
| --- | --- |
| D-215 | **Offline P1 implementation of the approved research design.** Packets select current, explicitly sourced facts from the two latest annual periods and the latest stored run per production-enabled methodology; missing inputs, zero denominators/growth bases and incompatible units remain unavailable, while zero numerators compute normally and stored zero cash flows remain zero. The closed derived list is revenue growth, net/gross/operating margins, debt/equity and unchanged stored operating/investing/financing cash flows; exact decimal decomposition reuses the engine, with six-place half-away-from-zero derived ratios. Hashes omit only build time and the hash itself. The strict model schema excludes code-owned D-42 context/citations, requires three bilingual plain-summary lines (up to 240 characters each), and limitations identify unavailable/stale items by `covers` IDs. Typed figures need block or sentence-local citations; figure tokens resolve their own citations. Guidance is capped at 2,000 characters. Freshness settings are explicit caller inputs, not production defaults. Ten clearly synthetic fixtures, frozen packet hashes and hand-written positive/negative outputs evaluate safety, not human usefulness. Arabic safety lists remain DRAFT under O-13. No provider client, automatic request/queue, database access, schema, migration, role, UI, legal-copy, deployment or P2 work is included. D-197 and D-210–D-214 are preserved. |

## 18 November 2026 — AI research assistant additions (design only)

**Proposed, pending founder approval.** Documentation only. Extends D-182 to D-196; detail is in [AI_RESEARCH_DESIGN.md](AI_RESEARCH_DESIGN.md) sections 4, 6, 7, 8 and 13. IDs D-210 to D-214 are reserved for this set so they cannot collide with decisions numbered in parallel branches.

| ID | Decision |
| --- | --- |
| D-214 | **Value and experience test for every addition.** Before building any screen, field or feature in the AI research work, state who gains and what effort or confusion is removed; keep it easier than the alternative; lead with the answer and put detail behind a disclosure; check 375×812 and Arabic first; one main action per screen and no new navigation item without merging or removing one; reuse existing tokens and components. The PR description records the answers. See AI_RESEARCH_DESIGN.md section 14. |
| D-213 | **Consumer aids.** The public research section opens with a plain three-line `plain_summary`, and shows a "why this changed" note when research was updated or flagged outdated. The note is filled by code from the stored trigger and date, not by the model; corrections are prominent (reference §4.6). |
| D-212 | **Edit-reason tags.** Analysts tag why they changed AI text (tone, accuracy, too strong, missing risk, citation, compliance wording, other). Tags are stored with the review event and reported monthly. They feed prompt and style-guide improvement, not model training. |
| D-211 | **Refresh drafts.** A refresh starts from the last published version; code computes `changes[]` between the old and new packets; the model revises only what the changes require; the review screen highlights changed passages. All validators still run on the whole text. |
| D-210 | **Manual first, bounded scope.** Drafts are analyst-requested, one stock at a time; no automatic queuing. Settings cap the number of stocks under active research and restrict research to an allowed-sector list with an optional per-sector limit, checked at request time. Learning from analysts is a feedback loop on prompt and style guide with re-scoring of the evaluation set; approved-example prompting waits until research is published. |

## 8 November 2026 — Published methodology workflow labels

| ID | Decision |
| --- | --- |
| D-197 | **Founder-requested public display correction after D-181's naming mapping.** Apply D-159's stale-draft cleanup after the approved Arabic/English version-label mappings, including UI-8's short and full 1.1 forms. Known launch labels omit stale “Draft” / «مسودة» while retaining the upper-bound assumption caveat. Public stock summaries, full records and methodology pages show the recorded workflow state; a stored draft label must neither suppress an approved badge nor override recorded workflow or production flags. Actual draft versions retain their draft workflow label. Preserve D-181's public name, approved translation tables, arbitrary custom labels, stored version labels, evidence, historical runs, governance and production flags. Fixture tests only; no database, migration or deployment change. |

## 13 November 2026 — AI research assistant, design only (P0)

**Proposed, pending founder approval.** Documentation only: no code, schema, setting, dependency or live-data change is applied by these entries. Detail is in [AI_RESEARCH_DESIGN.md](AI_RESEARCH_DESIGN.md). IDs continue after D-181.

| ID | Decision |
| --- | --- |
| D-196 | **Phases, one PR each; no Supabase writes or deploys from any machine.** P0 design; P1 packet builder + validators + evaluation harness (no AI calls, no migration); P2 generation, storage, review workflow, audit, budget (migration 0023, publishing off); P3 staleness and refresh queue (0024); P4 gated public display + legal drafts (0025); P5 optional 10-K excerpts. Journal timestamps must exceed `1794000750014`. Applied migrations are never edited. Every PR description lists decisions, open questions (founder, lawyer, Shariah reviewer) and what is not done. |
| D-195 | **Legal and content (P4).** Terms and Privacy changes (AR + EN) are separate commits for founder approval and share one version bump (as D-175). Content: research is opinion, not personalised advice; AI-assisted and analyst-reviewed; Anthropic is a service provider receiving no personal data. The current Privacy sentence covers only "AI explanations of screening results" in the future tense and must be widened (O-9). A short research methodology page is added. New Arabic UI text goes to the Arabic review list; legal bodies stay pending (O-7). |
| D-194 | **Evaluation.** Ten covered stocks with recorded packets and recorded model outputs, a rubric (accuracy against the packet, citation coverage, compliance wording, both languages, usefulness) and a scoring script so prompt or model changes can be compared. CI uses recordings and a mocked client only. Usefulness is human-scored. |
| D-193 | **Audit and reproducibility.** `research_review_event` is append-only (D-17 pattern) and records actor, time, from/to state, packet hash, model, model version returned by the API, prompt version, validator version and text hash. Every admin write also writes an `audit_event` in the same transaction; the new `research_*` event types are added by a new migration. Packets are stored immutably so any draft can be re-validated against exactly what the model saw. |
| D-192 | **Public display and staleness.** Research is a per-stock `research_publication`, not rows in `pick`/`edition`, but renders through the Editor's Pick structure (D-157 and D-151 unchanged). The analyst is resolved by `analyst_profile` foreign key through a security-barrier view exposing only name, title, credentials, headshot and bio. Outdated triggers: new 10-K/10-Q, any methodology status change, month-end price moved beyond a threshold, age (default 90 days). Hiding the analyst view when the stock stops passing the default methodology is enforced at read time in the public view, not only by a job; it is re-shown only after an analyst review. No list-all endpoint. |
| D-191 | **Language and style.** Arabic is primary, written rather than translated; English alongside. A style guide and versioned AR + EN banned-phrase lists are checked automatically. The Arabic prompt, Arabic banned list and Arabic status/disclosure strings are drafts until a person approves them; P2 may not generate Arabic for analysts before that approval (extends O-3, D-26). |
| D-190 | **Validation.** Blocking checks: number and date grounding (rounding tolerance as reference §10.4), citation coverage, banned phrases and personalised-advice wording, status consistency, both languages present with equal figures, covered stock and non-stale packet, data limitations carried, disclosure present at publish, personal data in analyst guidance. They rerun on every analyst save, at approval and at publish; a draft with an open blocking result cannot be approved (also enforced in the database transition function). The reference §10.4 banned patterns, including the word *halal*, remain the floor. |
| D-189 | **Research packet.** Built by a pure function (no IO, no DB, clock as a parameter) from stored data only, canonicalised and hashed with the engine's `canonicalize`/`hash`. Every item has an ID, source, period/date and confidence tier; missing inputs are explicit `unavailable` items. Derived figures (growth, margins, debt/equity, stored cash-flow figures) are computed in code from a closed list. Synthetic or production-blocked sources (D-93, D-170) cannot enter a packet. The "Shariah screening context" section of a draft is filled by code from stored results and the D-42 templates; the model has no slot to write or re-judge a status. |
| D-188 | **Cost controls.** The budget unit is tokens (not currency). A per-draft cap (input ceiling and `AI_RESEARCH_MAX_OUTPUT_TOKENS`), a monthly budget setting, a `research_usage` counter (pattern of D-153) with atomic reservation before each call, and a hard stop with an admin-visible message when the budget is reached. No model calls in CI. |
| D-187 | **Provider and security.** Anthropic API, server-side only (job or admin server action), through `@anthropic-ai/sdk`, a new dependency added in P2 because `replit.md` names it as the stack but `package.json` lacks it. Env: `ANTHROPIC_API_KEY` (secret), `LLM_MODEL` (no default), `AI_RESEARCH_MAX_OUTPUT_TOKENS`, `AI_RESEARCH_MAX_INPUT_TOKENS`. No personal data (no user, analyst e-mail or ID) in any request; the model is given no tools; every stored free-text field and the analyst guidance is delimited untrusted data; structured output validated against a schema, one retry for structural failures only, then the draft is `failed` with the reason. |
| D-186 | **Recommendation wording.** Default `research_language` (analyst view: positive / neutral / cautious, with reasons). Explicit buy/hold/sell ratings and price targets are separate settings, default off, reserved but **not built** until a separate decision and legal approval; reference §4.6 stays in force. |
| D-185 | **Legal gate `AI_RESEARCH_PUBLISHING`.** A database setting, default off. Enabling it is an admin, AAL2 action that must record the founder decision ID and a lawyer-answer reference (database CHECK), and is audited. RLS lets the public role read research only when the gate is on and the publication is published and not withdrawn. With the gate off, drafts can be generated, reviewed and approved but never shown publicly. |
| D-184 | **Human in the loop; analyst capability.** No new `user_role` value and no multi-role column: a person can be admin/editor and analyst at once, because the role is `users.role` and the analyst capability is `analyst_profile`. An analyst is an `admin`/`editor` (AAL2 + verified TOTP, D-47) with an active `analyst_profile` linked by `user_id`; approving and publishing need both. AI output is always a draft. States: requested → generated/failed → in_review → changes_requested/edited → approved → published → updated/withdrawn; rejected and failed drafts are kept. The tracked diff is AI output versus analyst text; a checklist is required before approval. |
| D-183 | **Deterministic ownership.** The engine owns every status, ratio and figure; the AI never computes, changes or overrides one, and model output never triggers an action. Every number in a draft traces to a packet item and cites it. This restates `replit.md` "Never let LLM output set or change a status, a number or a source". |
| D-182 | **Scope and supersession.** An AI research assistant drafting stock research for analyst review is in scope, delivered in phases (D-196). This lifts the D-63/D-54 deferral **for research drafts only**; per-run screening explanations (`explanation_object`, D-25/D-26) stay deferred. `ANTHROPIC_API_KEY` and `LLM_MODEL` leave the "deferred" list in `docs/DEPLOY.md` only when P2 lands. |

## 8 November 2026 — Public name of the default methodology

| ID | Decision |
| --- | --- |
| D-181 | **Founder-chosen public name, presentation only.** The default methodology (stored name "Research implementation based on publicly documented criteria from Al Rajhi Capital", short label "Al Rajhi criteria — adapted research") is shown publicly as "Suhail core methodology" / «منهجية سهيل الأساسية», on the homepage, stock pages, the "Other methodologies" switcher and the methodology pages. The founder chose this name and its Arabic on 8 November 2026. The mapping lives in `src/i18n/methodology-public-names.ts` and applies in `uiOneProse`; `uiOneDisplay` keeps the D-157 approved pair unchanged and pinned. The stored methodology record, history, runs and admin screens are unchanged. The source credit stays on the methodology page (source document title, link and notes naming Al Rajhi Capital), and Terms §4 is unchanged. AAOIFI and MSCI keep their names. No database, migration or deployment change. |

## 7 November 2026 — Track founder approval attachments used by tests

| ID | Decision |
| --- | --- |
| D-180 | **Founder-requested CI fix.** Three regression tests pin approved Arabic/English pairs against founder attachments. Those files lived only in the ignored `attached_assets/` folder (D-82), so they never reached CI. `pnpm test` therefore failed on every push and stopped the database and browser suites from running. The originals were no longer in the Replit workspace. On 7 November 2026 the founder re-supplied the three prompt texts, and they are committed verbatim under their original names in the tracked folder `docs/founder-approvals/`. One exception: the re-supplied UI-1B copy ended with two extra rows, the two "Adapted research 1.1 — draft…" labels. These were approved separately under UI-8 (D-166) and are kept in `src/i18n/approved-arabic-ui-eight.ts`. With the founder's agreement, they are left out, so the committed UI-1B table has the 107 rows of the UI-1B approval, matching `src/i18n/approved-arabic-ui-one-b.ts` exactly. Before committing, check them for secrets, keys and personal data beyond the founder's name and email. Point `tests/ui-one-display.test.tsx` (UI-1, D-157), `tests/ui-one-b-copy.test.tsx` (UI-1B) and `tests/ui-nine-admin.test.tsx` (UI-9, D-167) at that folder. `attached_assets/` stays ignored; this is a narrow exception to D-82, not a reversal. The tests are not skipped or weakened: a missing approval file still fails with ENOENT. The text of earlier entries, including the paths cited in D-157 and D-167, is unchanged. The approved wording, pinned pairs, application code, statuses, migrations, Supabase and deployment are unchanged. |

## 7 November 2026 — Public UX polish

| ID | Decision |
| --- | --- |
| D-169 | **Founder-requested public display/UX only (PR #3, branch `feat/ux-improvements`).** (1) Each stock page leads with a hero: a thin bar in the stored status colour (solid for pass/fail, dashed for review/insufficient data), the large status badge (moved from the summary panel, not duplicated), the company name, a decorative ticker monogram and one sentence built from fixed templates using only the stored status label, the first stored status reason's approved criterion label (priority: failure, blocking unknown, criterion unknown, review unknown, borderline; count-only reasons skipped) and the stored company name. It is never AI text. (2) Per-stock Open Graph/Twitter preview images (`summary_large_image`) render public stock data only, with the page's 900-second ISR and no cookies or request headers; preview `noindex` (D-24/D-139) is unchanged. (3) "Recently viewed" stocks are stored only in the visitor's browser (`localStorage`: slug, ticker and names, never a status), are never sent to the server or written as cookies, are hidden when empty and have a Clear control; the homepage stays static and ISR-cacheable (D-20/D-22/D-51). Disclosing this in Privacy Policy §4 is a separate draft for founder approval; it does not change the privacy version, which will be batched with the next Terms change. (4) Tap-to-explain for interest-bearing debt, market value basis and non-permissible revenue uses native popovers (bottom sheet on phones) with text from `content/glossary/glossary.json`. (5) Public stock sections separate by spacing and background shade instead of outlines and side stripes, using the existing radius tokens. (6) Decorative ticker monograms (no company logos) appear in search results, the homepage featured card, stock headers and recently viewed. (7) Light-theme contrast fixes: a visible search-field border on sand and a visible empty ratio track. Loading skeletons are excluded (owned by the mobile-nav work). Every new Arabic string, including the glossary, is **pending founder approval** in `docs/UX_POLISH_ARABIC_APPROVAL.md` and lives apart from the approved registries until approved; merging waits for that approval and green CI. Search suggestions, a public list of all covered stocks and saved stocks/alerts are proposals only (`docs/proposals/`). No status, number, source, threshold, stored run, hash, engine/reason template, methodology record, schema, migration, Supabase write or deployment change. O-7 remains open. |

## 7 November 2026 — Additional methodologies and public demo hiding (branch `feat/methodologies`)

Founder-assigned range D-170–D-179 (D-168 and D-169 are reserved for other sessions). Local implementation and fixture tests only; no Supabase connection, write, installer run, approval, publication, production enablement or default change is authorized by these entries.

| ID | Decision |
| --- | --- |
| D-170 | **Demo/example/synthetic content is hidden from every public page on every deployment, including `SITE_MODE=preview`** (production runs preview, D-24). Covers the methodology list and detail (demo slug = 404), homepage default methodology/featured card/editor pick, stock pages (demo issuer = 404; demo runs, editions, synthetic closes and sources hidden) and search (results, statuses, coverage count, screened tickers). Migration 0021 grants `suhail_public` SELECT on the boolean D-93 `production_blocked` latch for `methodology`, `methodology_version` and `source`; derived demo markers are filtered too. Only local fixture servers/tests may opt in with `PUBLIC_DEMO_FIXTURES=1`, ignored in live mode and unless `SITE_URL` is loopback or a reserved `.test`/`.localhost`/`.invalid` host. No sitemap exists; none was added. |
| D-171 | **AAOIFI Shari'ah Standard No. 21 — adapted research draft** (`data/methodologies/aaoifi-ss21-adapted-1.0.json`, English 2015 printing, clause 3/4, pp. 562–565). Primary activity reuses the Al Rajhi prohibited categories, carry-forward, SIC and override rules; interest-bearing debt / market cap ≤ 30% (3/4/2); cash + short- and long-term investments / market cap ≤ 30% (3/4/3, conservative Suhail assumption that all cash and investments may bear interest); prohibited income / total revenue ≤ 5% with v1.1 precedence (3/4/4). Market cap is the latest stored month-end `market_cap` (close × shares), never D-122's `market_value_basis`; none = unknown. At the limit passes (source: must not exceed). Asset numerators use engine-only `suhail_assets_*` inputs from the validated D-155 filing context, independent of income protection; incomplete = unknown. Not applied: purification (3/4/6), continuous observation (3/4/8), 3/4/7, and 3/19. Reviewer questions: "market capitalization of total equity" (3/4/3), deposits vs all investments, total income vs revenue, point-in-time vs averaged cap, 3/19, reused category list. |
| D-172 | **MSCI Islamic Index Series (total-assets) — adapted research draft of the December 2025 edition** (founder chose it over October 2024 after being told both newer editions exist). Two business criteria (founder): primary activity in an excluded category fails; cumulative excluded-segment revenue + `prohibited_income` / total revenue ≤ 5% (conservative interest proxy for §2.1 footnote 4; new opt-in engine option `additional_numerator_line_items`, only `prohibited_income`, only on `non_permissible_revenue`, refused on engine-1.0.1 replay). Existing-constituent Financial Ratio Thresholds (§2.2.1), because Suhail is a screen, not an index: total debt / total assets ≤ 33.33%; cash + interest-bearing securities / total assets ≤ 33.33%; receivables + cash / total assets ≤ 70% (October 2024: 33.33%). At the limit passes (source: "exceeds" fails), superseding the brief's "< 33.33%". Total debt = interest-bearing borrowings + finance lease liabilities, excluding operating leases (founder; a labelled Suhail interpretation; D-123 unchanged for Al Rajhi); an absent finance-lease line is unknown. The installer dry run reports how many covered stocks would change status if operating leases were included. `conventional_media` is not on the list (recommended default; founder confirmation pending). Not applied: membership, entry/exit buffers, three-review rule and four-period averages, review timing, country exceptions, Islamic financial institution exemption, GICS list, insufficient-information-as-non-compliant, M-Series, purification. |
| D-173 | **Activity categories `music`, `hotels`, `cinema`** added by migration 0022 (MSCI §2.1); `conventional_media` keeps its meaning. The shared SIC table stays methodology-neutral: no code is remapped to the new categories; 7011, 7812–7841, 4832, 4833, 4841, 2711, 7990 and 7993 stay ambiguous (unclassified → unknown) for every methodology, so installing AAOIFI/MSCI changes no Al Rajhi result. New categories come only from analyst classification. Arabic labels are pending review (D-162 English fallback). Optional per-code candidate hints for analysts were not implemented. |
| D-174 | **"Other methodologies" stock-page section.** Lists each other production-enabled, public, genuine methodology's own latest result (status, the deciding criterion — first failure, else first unknown — and a link to its methodology page), never combined into one score, server-rendered for ISR. A browser-only switcher chooses which result to show: `?m=<slug>` link first, then the visitor's saved choice (`localStorage`), else the site default (Al Rajhi). The choice never changes the editorial default or any server state. The MSCI card shows the total-debt components used. The main verdict above is unchanged and always the site default. New English copy is in the Arabic review list. |
| D-175 | **Terms §4 multi-methodology wording** (separate commit). Names each published methodology as an independent research implementation of publicly documented criteria, with no affiliation, endorsement or licence from Al Rajhi Capital, AAOIFI or MSCI, and bumps the terms version so account holders re-accept through the existing consent mechanism. **Founder approvals, 8 November 2026:** (1) Terms §4, Arabic and English, approved exactly as written in this branch, version `draft-2026-11-07`. (2) `conventional_media` stays off the MSCI prohibited list: confirmed. (3) Privacy Policy in the same legal batch: §4 gains one more line, English "Your chosen screening methodology is stored only in your browser and never sent to us." and Arabic «تُحفظ المنهجية التي تختارها في متصفحك فقط، ولا تُرسل إلينا.», alongside the D-169 recently viewed line. The privacy version moves to `draft-2026-11-08` (the Terms version is pinned separately and stays `draft-2026-11-07`), the pinned legal hashes are updated and the new Arabic line is added to the review list. Existing account holders re-accept once through the existing consent mechanism. The legal texts keep their legal-review markers: O-7 legal review is unchanged. (4) The 16 new interface strings from D-171–D-174 get Arabic proposals in `src/i18n/methodologies-review-proposals.ts`, following the D-162 proposals pattern: listed for founder review, not claimed as approved, lowest precedence. Activity and line-item labels keep showing English until approved. |

## 6 November 2026 — Phone menu navigation feedback

| ID | Decision |
| --- | --- |
| D-168 | **Founder-requested navigation feedback and repo hygiene only.** Header brand, "Screen a stock" and Methodology links become client-side `next/link` navigations with plain `<a href>` fallbacks. Opening the phone menu prefetches both destinations. While a navigation is pending, the header shows a thin progress bar on its lower edge. The bar appears after 120 ms, and under `prefers-reduced-motion` it is static and full width with no animation. The tapped link shows a pressed state (`data-pending`, `aria-busy`), and every header link is `aria-disabled`. A second tap is ignored and does not start another navigation. The menu stays open until the new page commits, then closes. From other pages "Screen a stock" navigates to the homepage without the default scroll, then scrolls `#stock-query` into view and focuses it. On the homepage it only scrolls and focuses, and adds `#stock-query` to the URL with Next-compatible `history.pushState`. No `loading.tsx` is added: public pages stay force-static ISR with unchanged streaming. No new visible copy, so there are no Arabic review rows. Cold starts are documented with options and published prices in `docs/DEPLOY.md` for a founder decision. No deployment setting is changed. Root-level run output (`bound*.txt`, `*dry-run*.txt`, `ingest*.txt`, `*.log`) is removed and ignored. The hydration browser fixture now copies `data/`, which application code imports. No status, engine, methodology, query, stock page, homepage section, legal text, migration, Supabase or deployment change. |

## 6 November 2026 — Remove decorative footer wordmark

The founder explicitly reverses D-165's footer-wordmark restoration: remove the
large decorative «سهيل» below the legal links from the shared public footer in
both locales, including its styles. Do not restore it in later UI work without
explicit founder approval. D-165's other decisions remain unchanged; preserve
the header branding, Terms/Privacy links and all disclaimer text and behavior.

## 5 November 2026 — Admin phone usability

| ID | Decision |
| --- | --- |
| D-167 | Founder approved UI-9 admin display/UX only, including every exact Arabic/English pair in `attached_assets/Pasted-Step-UI-9-Scope-admin-UX-only-Do-not-change-any-status-_1793900661946.txt`, recorded in `src/i18n/approved-arabic-ui-nine.ts` and pinned against the attachment. No role/AAL2 check, permission, audit write, action/job implementation, methodology content/version/gate, financial input, source, threshold, status, engine output, hash or stored run changes. This is not deployment, database-write, import, methodology, legal or public-copy approval. |

Stock selection is explicit. The locally searched A–Z list changes to a record
view on phones, with a back control; desktop selection retains both panes.
Seven native disclosures retain record content, with Company details open first.
Known financial keys override placeholder headings; unknown stored names remain
plain text. Settings hide example versions unless saved as default, keep a saved
featured slug absent from the in-universe picker, and retain existing save data.
Version numbers come first with default/example annotations.

Bulk confirmations show in-universe stock counts and the actual loaded version
set. **Screen all still uses the editorial default plus eligible production
versions**, not the single-stock dropdown. The server remains authoritative if
configuration changes after loading. Cancel invokes no action. New starts disable
while a stored job is running; existing resumes remain available when no request
is pending, including resumable stored-running jobs. Plain job names and genuine
failure messages remain visible; raw codes/counters move into Details.

Audit event options use the existing enum. **Entity names are stored text, not an
enum**: options use distinct existing audit values while retaining an incoming
filter not currently listed; backend filtering is unchanged. Phone filters
collapse, desktop filters open. Methodology UUIDs move into technical details,
null limits display Not applicable, and criterion disclosures start closed
without changing content/workflow gates. Users use labelled phone cards.
Admin controls follow UI-8 minimum sizes without hiding body overflow.

Editions/Analysts disappear from navigation only; protected routes remain.
There is no current admin UI/action that creates analyst profiles; coverage
selects existing records. The guarded preview-only demo seed can provision demo
analysts, but refuses live mode; it is not a live analyst-creation workflow.
This work does not run it, build a creation workflow or provision a profile.
Verification uses an isolated local mock server, never a runtime auth bypass.
No production job or write is authorized. O-7 remains open.

## 5 November 2026 — Phone-first public site

| ID | Decision |
| --- | --- |
| D-166 | **Founder rule for UI-8 and all future work:** the phone is the primary public device. Design at 375px first, then widen; check 360px and 390px too. Every summary leads with a 375×812 screenshot. In Arabic and English, the page must not scroll sideways at these widths even with every disclosure open. Tap targets have at least 44px height or padded hit area, except inline links in sentences. Inputs are at least 16px, reading text at least 14px and quiet metadata at least 13px. No hover-only access; hover styles stay inside `@media (hover: hover)`. Wide public tables become stacked label/value rows on phones, not sideways-scrolling required content. Important content comes first in DOM order. Respect bottom safe-area insets. Admin screens only need to remain phone-usable, not redesigned. UI-8 is layout/display only, with no status, number, source, engine decision or stored-data edit. The exact approved 1.1 display is `الإصدار 1.1 · مسودة` in the compact stock summary, and `الإصدار 1.1 · مسودة، ويعتمد على افتراض الحد الأعلى لدى سهيل` on methodology and in full record; apply it at display time, retain raw labels and expose the full caveat outside inner technical disclosures. |

## 5 November 2026 — UI-6 public shape consistency

| ID | Decision |
| --- | --- |
| D-165 | **Founder-requested public display only.** Public cards use 20px radius and raised backgrounds instead of outline frames; inputs and primary buttons use pills, small controls 12px and badges pills. Scope public overrides to the public shell and sign-in opt-in; preserve legacy radius and admin/private account styling. Sign-in becomes one centred card with title, existing value sentence, Google button and unchanged consent line, removing serial/corner/double-frame decoration. The requested placement of consent below the button supersedes D-49's display-order instruction only; legal text, versions, acceptance before OAuth and all auth behavior remain intact. Public 404 adds existing explanatory copy, GET stock search and home navigation; standalone recovery remains provider-independent with both home locales. English header link has at least a 44px tap target. Restore the mockup's Arabic footer wordmark: commit 0884385 removed its JSX/CSS and added two UX-only absence assertions, but no recorded decision prohibits it; this request supersedes that cosmetic removal only, preserving footer legal/disclosure behavior. Remove passive homepage outcome hover-card markers, and require all remaining public hover-card markers to own radius and padding or be removed. No admin, data, engine, methodology record, legal-body, auth-policy, migration, hosted-setting or deployment change. |

## 5 November 2026 — UI-5 public methodology presentation

| ID | Decision |
| --- | --- |
| D-164 | **Founder-requested display only; D-11 remains intact.** Use UI-1's approved name/description/change-note/verifier mappings. Public methodology documents show a short summary and honest provisional/analyst-review disclosure, followed by one criterion card with its existing limit and localized explanation when present. Definition/formula/input/treatment/source evidence remains in initially closed native technical details in server HTML; long governance/purification information is also collapsible. Strip internal decision IDs only on public display, retaining private audit text and all stored evidence. A draft-labelled version displays “مسودة · قيد المراجعة” / “Draft · Under review” instead of the enabled-for-production label without changing either production flag or workflow. Null limits display “لا ينطبق” / “Not applicable”. Exclude example/demo methodology directory entries only in live site mode; retain preview visibility and existing records/versions. Remove external-link arrows from internal methodology navigation. Existing public explanation-column grants are reused, with no schema or grant changes. No methodology record/version, rule, source, threshold, status decision, legal text, engine, database write, setting or deployment change; provisional review and O-7 remain open. |

## 5 November 2026 — UI-4 search presentation

| ID | Decision |
| --- | --- |
| D-163 | **Founder-requested display only.** Every listed search result, screened or not, is one whole-row native stock link with a minimum 56px target and row hover/keyboard-focus states. Show the Arabic/curated display name first, actual English name/ticker/exchange muted below and existing status at the inline end; use no multi-column phone grid or input-like unscreened box. Reuse the homepage pill/Brass search treatment through the shared GET form, including stock search-again, while preserving navigation, constraints, submit protection and existing statuses. Quiet the search heading; show the returned-list count with Western digits and locale ICU plurals. Hide the complete Try prompt/list when there are no screened suggestions, using a separate localized coverage summary and retaining existing approved coverage wording when suggestions exist. No query, database, screening, source, status, financial, engine, record, hash, legal or deployment change. |

## 5 November 2026 — UI-1B interface labels and unmarked fallbacks

| ID | Decision |
| --- | --- |
| D-162 | **Founder-approved display labels only, across public/account/sign-in/MFA/admin interfaces.** Apply the exact 107 supplied UI-1B pairs through a separate approval file; earlier approved Arabic for an identical English source wins. Supersede earlier runtime `⟦AR-REVIEW⟧` behavior: missing translations retain the nonblank, unmarked English source with English language/LTR isolation at rendering boundaries. No marker construction or marker-based language detection remains in the named copy/bidi/theme/locale/shared helpers. Legacy annotation cleanup is confined to presentation copies; immutable inputs remain unchanged. Additional finite interface translations requested by the sweep are separately identified as proposals for founder review, not claimed as individually pre-approved. The founder expressly authorized changing the marker-fallback assertion in the audit-baseline test and equivalent unapproved-marker assertions, retaining every baseline/audit-code comparison; arbitrary summaries must remain unapproved English, with no annotation or Arabic. Legal launch-gate file markers remain intact and are not rendered; O-7 remains open. No status, financial value, source, threshold, stored run, hash, engine/reason template, methodology record, legal body, database migration or deployment change is authorized. |

## 5 November 2026 — UI-3 public stock hierarchy

| ID | Decision |
| --- | --- |
| D-160 | **Founder-requested layout only.** Use one quiet ticker/exchange/sector line, with the existing SEC label as a title, and one short unboxed intro link. Put the status and reasons before follow-up share actions; keep reasons/meaning free of side-border accents. Present methodology, version and date/confidence as three compact rows; shorten only known methodology display names using existing approved wording while retaining the complete title and full record. Omit the summary's empty passing-reason fallback and empty unknown panel; show the confidence explanation with confidence. A not-screened page shows its message and search-again without empty criteria, figure cards or share actions. Preserve §4.2a pass words/bars and limit markers, every applicable §5.3 full-record section, UI-1/2 wording/formatting, sources, numerical evidence, stored statuses and workflow state. No engine, database, financial derivation, legal, migration or deployment change is authorized. |

## Public stock localization and methodology display

| ID | Decision |
| --- | --- |
| D-159 | **Founder-requested presentation fixes; fixture tests only, no Supabase writes.** The stock's short disclaimer uses the existing locale dictionary, superseding D-150's hard-coded English §11 context. Known unknown-impact keys use existing approved severity labels; arbitrary prose is preserved. The once-per-page language notice names sections actually containing English-only content, including the closed evidence record, and is absent when none exist. Known Al Rajhi launch labels “Adapted research 1.0 — draft” and “Adapted research 1.1 — draft; Suhail upper-bound assumption” omit only their stale draft wording on public stock/methodology displays and stock document/social metadata; preserve the upper-bound assumption qualifier. Stored names, labels, workflow badges, methodology status, evidence, legal wording and arbitrary custom labels remain unchanged. No approval, publication, production enablement or hosted write is authorized. |

## Activity-evidence Arabic copy approval

| ID | Decision |
| --- | --- |
| D-158 | **Founder-approved wording only.** Approve “Source period” → «فترة المصدر» and “Suhail SIC mapping v1 — pending analyst review” → «تصنيف سهيل وفق رمز SIC، الإصدار 1 — بانتظار مراجعة المحلل». Apply through the existing approved-Arabic mechanism and remove these two entries from the pending review inventory. This approves the UI wording, not the SIC classifications or any other pending Arabic copy. |

## Annual rollover evidence and public locale parity

| ID | Decision |
| --- | --- |
| D-157 | **Founder-approved local fixes and fixture tests; no hosted writes.** Public locales use the same configured editorial default and featured security; invalidate external and locale-rewritten ISR paths after committed changes, never substitute examples. Hide the whole Editor's Pick section until eligible published research exists. Activity evidence order: current-period analyst classification (including explicit unknown overrides), then immediately previous annual-period analyst classification only if that period ended within the last 18 calendar months, then the founder's explicit SIC table, then unknown. Carry-forward is Estimated, retains historical shares solely to identify the previous primary activity, discards historical revenue amounts, and publicly identifies the original source period; it is not a new-period disclosure and cannot supply segment-revenue numerators. No older-period search past an empty immediately preceding period. New current-period classifications automatically replace fallback selection. Store official SEC SIC codes as sourced evidence during future SEC refresh outside network-held transactions, never infer a code from a sector description. Label fallback “Suhail SIC mapping v1 — pending analyst review”, source “SEC SIC code”. `conventional_finance`: 6020,6021,6022,6029,6035,6036,6099,6199,6200,6211,6221; `interest_based_lending`: 6111,6141,6153,6159,6162,6163,6172; `insurance_conventional`: 6311,6321,6324,6331,6351,6361,6399,6411; `alcohol`: 2082,2084,2085,5180,5813; `tobacco`: 2100,2111,2121,2131,5194. These are prohibited activity categories. Ambiguous (unknown/review): 7011,7990,7993,2011,7812,7819,7822,7829,7830,7841,4832,4833,4841,2711,6282,6798,6770. Other valid SIC codes pass activity only as Estimated; financial criteria still apply. Existing analyst evidence always wins. Fill absent new-period market capitalization from that period's usable sourced shares and an eligible stored close, keeping source identities; never overwrite an existing/manual/protected capitalization. Keep the quarterly market-value denominator, methodology rules, engine/replay versions and historical runs unchanged. Public Arabic labels/reason fields reuse approved wording without changing stored reasons or §7.3 templates; new copy remains in the Arabic review inventory. Business activity displays a result, not its internal numeric sentinel. No migration, live import, screening execution, Supabase write or deployment is authorized by this decision. |

## UI-2 stock date and number presentation (5 November 2026)

| ID | Decision |
| --- | --- |
| D-161 | **Founder-requested UI-2, display only.** Extend D-21's Gregorian/Western-digit rule: Arabic stock dates use RTL Arabic body text in day–month-name–year order, isolating only digit runs; use the same format for prior runs. Fundamentals monetary values display as full US dollars with one table caption rather than repeated USD/absolute-unit cells; declared multipliers affect presentation only. Move the existing stored close under the four figures as a quiet fifth line, formatted `$344.63` with its localized date and available source link; D-04's prohibition on live quotes remains. Ratio notes name both stored operands; missing operands display the approved missing-figure wording. Do not change the market-value card's `market_cap` fact selection or substitute `market_value_basis`; report their distinct provenance for a later founder decision. No financial evidence, engine output, status, source, threshold, stored record, migration, data repair, Supabase write, live import or deployment is authorized. |

## UI-1 display labels (5 November 2026)

| ID | Decision |
| --- | --- |
| D-157 | **Founder-approved bilingual display-only wording.** Apply the exact supplied UI-1 pairs recorded separately in `src/i18n/approved-arabic-ui-one.ts` at render time across public stock records, reasons, metadata and the home card. Structured `numerator_unavailable` selects `الرقم غير متاح، ولم نفترض أي قيمة.` by code; this display approval takes precedence over D-101's numerator wording and the earlier engine statement, without editing historical engine templates or approval baseline pins. Preserve stored runs, reason objects, arrays, hashes, numbers, sources, thresholds, decisions and methodology/workflow records. Hide counts only when both are zero; deduplicate equivalent criterion/unknown reasons without merging distinct inputs. Business activity displays result/explanation, not numeric boolean internals. Only the supplied draft label displays Version 1.0 · Draft / الإصدار 1.0 · مسودة without an adjacent approved label. Stock titles omit version. The English-only notice concerns rendered whole English sentences/paragraphs, excluding company/ticker/exchange/source identities; search has no notice. Explicitly supersede UX-5 item 4: stock short context uses the already-approved localized `disclaimer.short`; neither key nor legal bodies change. Conflicting UX-only assertions may change; protected engine/history/immutable/legal assertions may not. No new company-name pairs were supplied. O-7 remains open. No methodology, legal, migration, Supabase, import or deployment approval. |

## FSN normalization and local methodology v1.1 draft

| ID | Decision |
| --- | --- |
| D-154 | **Founder approved local implementation and fixture tests only; methodology approval and activation remain pending.** Match SEC Notes by accession, CIK, selected annual filing metadata, rounded month-end and one consolidated USD NUM revenue context matching companyfacts. Preserve companyfacts' exact fiscal start/end; numeric `datp`/`durp` distinguish NUM contexts, without guessing conversions between offset encodings. Require numerator and revenue to share the complete NUM context. Accept explicit zero-dimensional hexadecimal hashes, including `0x` prefix. `sec-fsn-2` versions this adapter change; existing evidence and historical engine replay remain unchanged. Include AAPL 2025-09-27 and PEP 2025-12-27 fixtures and per-candidate rejection/context diagnostics. Prepare an opt-in v1.1 draft, leaving v1.0 untouched: only when existing income and protected analyst decisions do not take precedence, estimate an upper bound from same-filing/end cash/equivalents plus short/long-term securities, multiplied by the named version configuration `annual_yield_assumption` (0.06). Completeness comes from `pre.txt`, `stmt=BS`: cash is required; securities with no BS line count as zero labelled “not on balance sheet”; custom BS tags, unmapped cash/investment/securities lines or unreadable values make completeness unknown. Use explicit standard tags, and prefer one total over disjoint presented children without double counting. A complete bound / positive annual revenue ≤5% passes as estimated/Estimated, labelled “upper bound”; an excessive or unprovable bound stays unknown, never automatically fails. State publicly that this is a conservative assumption chosen by Suhail, not part of the Al Rajhi document, reported income or a guaranteed actual income ceiling. Eligibility must be explicitly supplied after checking protected analyst evidence; absent eligibility fails closed. The no-write comparison covers every universe ticker, prints per-component evidence, bound, ratio, selected income and filing links, and skips actual screening-status/override claims without database reads. The local definition must pass normal version/criterion contracts and remain unpublished; no governance bypass. No live SEC requests/import, Supabase access/writes, migrations, database draft creation, workflow advancement or production/default changes are authorized. |

## Pre-test analyst-case additions

| ID | Decision |
| --- | --- |
| D-156 | **Founder-approved narrow exception to D-11.** Missing analyst-case definitions may be appended while a non-production-enabled version is `draft`, `source_verified` or `rules_normalized`. Existing cases must remain unchanged and ordered; duplicates by name or identical inputs/expected outcomes must not be appended. The installer reuses a dedicated audited append service under the methodology lock, with read-only dry-run and write-free no-op reruns. Replacement/editing through `saveCases` remains draft-only. At `tests_passed` or later, additions are refused; no workflow reset, advance, approval, report copying, production enablement or default change is authorized. Migration `0014_pretest_analyst_cases` narrowly permits only the append and timestamp at the two non-draft pre-test stages, preserving all other immutability rules. Supersedes D-155's draft-only case-backfill restriction, not rule/criterion immutability. Local implementation and synthetic fixture tests only; the founder applies the migration and runs the installer separately. |

## Stored v1.1 evidence and draft installation

| ID | Decision |
| --- | --- |
| D-155 | **Founder approved local implementation and tests only.** During covered-universe SEC refresh, store versioned upper-bound cash, short/long securities and completeness/context as normal sourced evidence in existing financial facts, never as `prohibited_income`. Preserve filing/accession/fiscal context, tags, component states, revenue anchor and primary Verified provenance; derived upper-bound results remain Estimated. Incomplete refreshes supersede prior completeness. Download/parse outside transactions; reuse existing SEC limiter. Screen all, screening jobs and methodology impact/universe reports share stored-evidence preparation, with no SEC download during screening. Recheck current protected decisions, source authenticity and exact component/revenue context before eligibility; analyst decisions (including protected unknown/zero), then existing income/proxies, then eligible upper bound, then unknown. Only opt-in v1.1 gets prepared inputs; v1.0 inputs and historical replay stay unchanged. Use the named version-configured 6% assumption, identified as Suhail's and not Al Rajhi's. Keep prepared context out of ordinary public fundamentals; criterion traces/source links retain the amounts and assumption. Add `setup:methodology-v11 -- --actor <existing-admin-email> [--dry-run]`: dry-run is read-only; write mode atomically uses existing lock and audited services to create an unpublished draft with its criteria and the same eligible Verified document linked to v1.0. Require existing identities/document; never fabricate a source. Identical reruns write nothing, even after governance advances. Conflicting/partial v1.1 stops; never overwrite or reset it. Never approve, publish, advance workflow, enable production, set defaults, alter v1.0/examples or copy test outcomes. Fixture tests and disposable loopback PostgreSQL only; no Supabase writes, live refresh, installer execution or activation without separate owner authorization. No new migration or deployment configuration is needed. |

### D-155 addendum — founder-approved analyst-case installation

The draft installer now copies v1.0 analyst cases without changing inputs,
expected outcomes or aggregate statuses; only criterion UUIDs are remapped to
matching v1.1 criteria. This authorizes copying case definitions/expectations,
not stored test reports, gate results or workflow approval. Add synthetic v1.1
cases for an upper bound below/at 5% (Estimated), reported income precedence,
excessive/incomplete bounds and analyst-resolved income/zero/protected unknown.
Overrides are resolved before the engine; the synthetic cases provide the
resolved fact and eligibility, rather than inventing a new engine override flag.

On existing drafts, append missing cases through the existing audited
`saveCases` service. Preserve existing cases exactly, including owner edits;
an existing name or identical inputs/expectations is not inserted again.
Dry-run reports planned additions using a read-only transaction. A completed
rerun writes nothing. D-156 extends append-only case backfill to `source_verified`
and `rules_normalized`; additions at `tests_passed` or later remain refused.
The installer never marks tests as
passed or advances workflow; the normal report must execute and pass every
case and criterion-coverage requirement. Local fixture tests only; no hosted
database access or live installer execution is authorized by this change.

### D-155 addendum — founder-approved upper-bound tag mapping

Extend only the draft v1.1 asset evidence mapping (prepared-input version
`sec-fsn-bound-2`); companyfacts income mapping, v1.0 and replay versions are
unchanged. Include restricted cash, the reviewed additional investment tags and
cash/short-term subtotal. The cash/short-term subtotal replaces its cash and
short-term components: retain its full amount once in cash and mark short-term
zero as **included in subtotal**, not reported zero or absent. The combined
restricted-cash total replaces cash/restricted components; otherwise add
restricted current/noncurrent cash to reported cash and equivalents. Refuse
unproven overlap between cash/short-term and restricted-cash subtotals.

Use Assets/AssetsCurrent PRE subtotals and CAL membership for location, rejecting
contradictions. Generic MarketableSecurities is only accepted inside current
assets; generic EquityInvestments requires noncurrent placement. Explicitly
current/noncurrent tags cannot contradict a proven placement. OtherShortTerm-
Investments and OtherLongTermInvestments are additive components, not totals.
Standard EquityMethodInvestments is excluded from both amounts and blockers,
labelled **excluded: equity-method investment**. Custom lookalikes remain unsafe
unless separately reviewed. The founder-approved custom INTC EquityInvestments
entry is exact ticker + CIK 0000050863 + tag + filing namespace; the saved local
report identifies namespace/accession 0000050863-26-000011. No other issuer or
custom tag inherits that approval.

SIC 6000–6299 in the selected filing's SUB excludes the bound, reason **not
applicable: financial institution**; reported income/overrides still win.
Unreadable values retain all NUM candidates and rejection reasons (including
dimensions, fiscal context, value and iprx) in JSON and one-line summary output.
Fixture tests only; no live SEC requests, import, installer or Supabase
operations are authorized by this extension.

### D-154 correction — asset-side completeness and fact indices

Follow-up diagnostics: `--summary` includes blocker tags and PRE labels, with
whitespace normalized to retain one line per ticker. Archive discovery probes
the filing month before its quarter even when the monthly link is not listed.
Only HTTP 404/410 establishes a missing archive; both missing yields “archive
not yet published”, with a fresh attempt next run (no persistent negative cache).
Other failures retain their error rather than claiming non-publication.
At that correction the opt-in engine support remained distinct from live
evidence preparation. D-155 subsequently authorizes local implementation of the
stored-evidence wiring and audited installer, not their execution on Supabase.
Creating a plain cloned draft still does not install the v1.1 policy.

The founder's dry-run correction supersedes the blanket custom-BS blocker above.
Use PRE report/line order within the Assets total and CAL Assets descendants
(keeping CAL groups and taxonomy versions separate). Only potential
cash/deposit/investment/securities **asset** lines can block completeness.
Unrelated custom inventory/prepaid assets and liabilities, including
`AccruedRebatesReturnsAndPromotions` and `SalesRebatesAndDiscounts`, do not block.
Missing or ambiguous asset boundaries remain unknown; they never establish zero.

The [SEC FSN specification, §5.4](https://www.sec.gov/dera/data/fsnds.pdf) describes
`iprx` as a sequential/disambiguating priority index, not a primary-fact flag.
The documentation describes positive integers, whereas supplied rows include 0.
Do not require `iprx=1`: identical consolidated values in the same filing,
taxonomy and fiscal context count once regardless of index; different values
still fail, including revenue anchors. This is `sec-fsn-3`; historical evidence,
v1.0 and the engine's version/precision rules are unchanged.

Add upper-bound `--summary` output: one line per ticker with cash, short-term,
long-term, bound, ratio and pass/unknown plus reason. It remains hypothetical and
read-only, preserves unknown/absence states and never overrides selected income.
Verification uses fixtures only; no live data import or Supabase writes.

## Optional stored month-end closes

Storage rollout clarification for D-153: `API_NINJAS_STORAGE_READY` defaults off
and may only be set to `1` after separately authorized migration application and
verification. A key alone does not enable it. Until then, public pages skip the
new query and existing manual/admin/derived/launch paths retain pre-migration
SELECT/INSERT/RETURNING columns. Provider CLIs refuse before database access.

| ID | Decision |
| --- | --- |
| D-153 | **API Ninjas month-end preparation only.** Narrowly extend D-08 and D-57/D-147 to permit sourced stored historical month-end closes and linked `Prices: API Ninjas` attribution; D-04 still prohibits live quotes. Manual/analyst (including launch CSV) wins within each month, then API Ninjas, then missing; latest display chooses the newest eligible month first. Preserve D-122/D-134 attestations, quarter fallback, protected corrections and immutable runs. Only explicit CLI execution may use GET /v1/stockprice, strictly after the actual final session close and strictly before the second following trading session closes, with fail-closed calendar coverage. **Founder-approved window extension:** an exact month-end session-close `updated` timestamp selects `price`; an exact first-following-session-close timestamp selects `previous_close`. Both store the month's last trading date and use identical identity, currency and amount validation; an invalid selected field never falls back to the other. Dry-run output names the selected field. Reserve every attempted call atomically against the Eastern call-month cap (default 500), without retries/redirects; durable target claims prevent concurrent/restarted duplicate fetches. One-stock dry run may write **only budget usage**, including on failure; it creates no claims, status, source, price, audit, derived facts or screens. No key means disabled with no provider writes/network. Founder authorizes code/artifacts and mocked tests only: no live calls, Supabase access, applied migrations (even tests), production configuration, schedules or activation. Founder supplies the key. API Ninjas documentation (https://api-ninjas.com/api/stockprice, consulted 2 November 2026) says free prices are most-recent completed-session closes, `updated` is price time, and free-tier commercial use is prohibited. Attribution is not a licence; live commercial activation requires suitable provider permission and separate founder authorization. Do not silently switch to premium/live data. Existing methodology/publication and Arabic/legal approval gates remain unchanged. |

## Public UX redesign (1 November 2026)

These founder-approved decisions record the scope of the later UX steps only.
UX-0 is documentation-only: no UI, translation, schema, setting or live-data
change is applied here. D-142 is already occupied by the SEC Notes fallback;
the next free IDs after D-141 are D-143–D-152, listed newest first below.

| ID | Decision |
| --- | --- |
| D-152 | **Request this stock (UX-8).** Signed-in users can request a stock their search did not find. Each request is stored against the requesting user and is deleted with their account (D-50). Admins see counts per query only, never the requesting identities. This is distinct from the existing identity-free unmet-search counts. Legal text is not approved or edited by this decision; O-7 remains open, including review of whether the privacy policy needs to describe stock requests. |
| D-151 | **No placeholder analyst identity.** Until an active `analyst_profile` exists, hide the seal byline and the Editor's Pick portrait. Never show a placeholder analyst name. The seal itself still follows the existing passing-and-covered rule (D-37); this does not invent an analyst profile or change screening status. |
| D-150 | **Public labels and review-marker presentation.** Remove uppercase English eyebrow labels from public pages. Never render `⟦AR-REVIEW⟧` on public pages, including public preview mode (D-137/D-139); pending keys remain tracked in the review documents and hiding the marker does not approve pending wording. Add a unit test that fails whenever `ar.json` lacks any key present in `en.json`. |
| D-149 | **Single-row public header.** Keep the header to one row at every width. On phones move navigation links, the account control (D-51) and the theme toggle (D-22) into a menu. Remove the header search box. Preserve client-side account state, the existing theme behavior and cookie/header-free public rendering. |
| D-148 | **Curated English company display names.** Add nullable `company.display_name_en`, editable in the admin, extending D-30. Pages use this display name when present and fall back to the SEC name when it is empty. This does not replace the stored SEC issuer identity. |
| D-147 | **Answer-first stock page with a complete server-rendered record.** Present the status badge, the reference §7.3 reason rendered from D-42 deterministic templates, criteria as ratio bars, unknowns and four key figures first. Retain every reference §5.3 section, subject to existing scope decisions such as D-04/D-57 (no live-price section) and D-63 (AI generation deferred), grouping the detailed record below a “Full record” disclosure whose content is in the server HTML. Also include a one-line introduction, fixed “what this means / when it changes” text per status code, a plain explanation per criterion, WhatsApp/copy-link sharing and a search-again box. Store criterion explanations in new nullable `methodology_criterion.explanation_ar` / `explanation_en` columns; they are editable only while the version is draft (D-11). The layout and explanatory UI wording do not change status reasons, calculations, stored evidence or fixed-copy approval states. |
| D-146 | **Admin-selected featured verdict.** Add nullable `editorial_setting.featured_security_id`, set through the admin settings page with an audit event, and expose it through `app.public_settings` (extending D-36). The founder's choice is `nasdaq-aapl`; recording that choice does not set the live setting. Hide the card when the setting is empty or the selected security has no run under the default public methodology version. |
| D-145 | **Homepage order.** `/` shows, in order: hero (headline, one supporting sentence, search), featured verdict card, “three results” section, “how we screen” section, latest published Editor's Pick, footer. **Founder UX-6 clarification:** when no Editor's Pick is published, retain the Sand section's introduction and hide only the pick content and analyst identity. D-02 still restricts the published content to Editor's Pick. Featured-card visibility follows D-146. |
| D-144 | **Founder-approved redesign Arabic UI wording.** Approve every Arabic string in `docs/design/suhail-ux.html` and the UX-1 and UX-8 tables in `docs/design/UX_PROMPTS.md`. Where D-130, D-131 or D-138 already approves the same key, that existing approval wins; do not overwrite it with conflicting mockup/table wording. This approves UI wording only, not legal text (O-7), reference §11 disclaimers or reference §7.3 status-reason templates (O-3). Those retain their current approval/review states; this neither extends nor revokes their existing approvals. |
| D-143 | **Public layout reference, not a new search behavior.** `docs/design/suhail-ux.html` is the layout reference for public pages. Branding rules in reference §4, including accessible status badges/colors in §4.2a, win wherever the mockup differs. The mockup's suggestions-as-you-type search is excluded: D-129 is unchanged, the existing server-rendered search remains, and no new search API is authorized. |

## SEC Financial Statement and Notes fallback

| ID | Decision |
| --- | --- |
| D-142 | **Founder-approved `sec_fsn` missing-fundamental fallback, initially prohibited income only.** `development` is the source of truth; retain D-141's impact-report decision and current deployment build/run commands. Use the official SEC Notes-data catalog to select monthly archives by the companyfacts-selected annual filing date, or an available quarterly archive when that month is absent; `--dataset` is an optional explicit override, never permission to switch filings. Stream ZIPs in memory, parse only SUB/NUM and retain only covered targets' accession evidence; do not store ZIPs in the database or Git. Use the existing identifying User-Agent and shared process-local 8/s limiter (below 10/s), including retries; keep serial ingestion and network work outside database transactions. Preserve analyst overrides and every companyfacts value, including zero. Reuse the `calc-2026.10.6` ordered income tags and D-124 warnings; source provenance is Verified primary filing, while the incomplete prohibited-income proxy remains estimated/Estimated. Custom tags require exact reviewed ticker+CIK+tag→field allowlist entries and per-entry tests; the initial allowlist is empty. Report-only custom `Interest`/`InvestmentIncome` suggestions never select values. Require the same accession/fiscal period as total revenue: match a unique consolidated USD NUM revenue anchor to companyfacts' exact tag/value and annual end (accounting for `datp`), then require identical NUM period keys for the numerator. Reject ambiguous, dimensional, co-registrant, incompatible-period/unit, missing or negative evidence. Recheck current denominator and field precedence under the existing transaction lock. Reuse existing source/fact columns, SEC filing URLs, audits and evidence-key deduplication; tag fallback provenance `sec-fsn-1` without changing companyfacts mapping, engine versions or historical hashes. `pnpm sec:fsn:dry-run` has no database dependency or writes, reports the eight founder-named stocks, and skips screening-status prediction because the active methodology/current results/protected corrections require database reads. Verification uses committed fixtures, mocked HTTP and disposable loopback PostgreSQL only. No Supabase connection, migration, live archive download, live import or deployment is authorized; the founder runs the dry run and separately authorizes any real run. |

## First production methodology impact report

| ID | Decision |
| --- | --- |
| D-141 | **Permit a complete first-production impact report without a default baseline.** When no editorial default methodology version is configured, evaluate the candidate against every in-universe security and pass only if all evaluations complete without error. Persist and display `baseline: none (first production methodology)`; do not invent old statuses, transition counts or comparison drivers. An empty universe remains explicitly reported. A configured default whose rules are unusable (`baselineError`) always fails, including with an empty universe. Any security evaluation/evidence error, including `No usable annual period`, still fails. Workflow order, approval, source verification, publication, production enablement and default-selection gates are unchanged. No Supabase access or live workflow changes are authorized. |

## Public legal drafts — founder facts

| ID | Decision |
| --- | --- |
| D-140 | **Founder facts replace every visible legal placeholder (22 October 2026).** Operator: Suhail, run by its founding team in Cairo, Egypt; company registration pending. Contact: suhailroboadvisor@gmail.com. Supabase processing location: India (Mumbai, `ap-south-1`); Google sign-in: United States. Minimum account age 18; data-subject response target 30 days. Lawyer questions that had appeared inline as `[CONFIRM: …]` are removed from the public text and kept in [LEGAL_REVIEW_QUESTIONS.md](LEGAL_REVIEW_QUESTIONS.md); the Terms name the methodology as an independent research implementation based on publicly documented Al Rajhi Capital criteria, with no affiliation, endorsement or licence. `⟦LEGAL-REVIEW⟧`/`⟦AR-REVIEW⟧` markers stay in the files for the launch gate but are not rendered; the visible "Draft — under legal review" banner remains. Consent versions stay `draft-2026-10-11`. O-7 stays open: none of this is legal approval. |

## Step 14 local preparation — latest founder confirmation

| ID | Decision |
| --- | --- |
| D-139 | **Session pooler / public but unindexed / Autoscale preparation.** The founder reports postgres-js pipelining stalled through Transaction port 6543 with active / ClientRead sessions up to 4,893 seconds, and app/public URLs now use Session port 5432. This is reported incident evidence, not reproduced here. Supersede prior runtime Transaction recommendations in D-91/D-94 and maintained instructions: both restricted runtime roles retain their exact project-qualified identities, verified CA/hostname TLS, prepare:false, max:3 and lazy initialization, with max_lifetime:1800 seconds and explicit supported TCP keep_alive:30 seconds. These settings are not a universal stall cure or timeout-policy change. Founder-supplied hosted facts, not independently verified: Session pool size 15 separately per user+database (suhail_app and suhail_public), Nano fixed 200-client limit, Phase 0 steady-state minimum 1 / maximum 3 Autoscale instances. Each role uses 9 of its own 15 slots, leaving 6; aggregate web clients 18 is compared only to the separate 200-client limit. Workspace/scripts and old/new rollout overlap count; full 3+3 overlap needs 18 per role and is not safe. Use a bounded/drained release procedure (DEPLOY.md), not a changed steady-state limit. Latest explicit policy is **public but unindexed** until a separate founder-authorized SITE_MODE=live switch: preserve preview without any Basic Auth gate/credential dependency, noindex,nofollow on every response, robots disallow-all and no sitemap submission. This supersedes the intervening request to restore Basic Auth and reaffirms D-137. Supabase sign-in, consent, roles/MFA, private guards, rate limits and cache/CSP controls are unchanged. Install the supplied Arabic-first legal drafts without legal approval, keep all placeholders/markers and draft-2026-10-11 consent versions; O-7 and its supporting lawyer questions remain open. No hosted URL, pooler setting, role default, schema, migration, deployment, data refresh or live-mode change is authorized or performed. |


## Bounded Arabic follow-up approval

| ID | Decision |
| --- | --- |
| D-138 | **Apply only the founder's supplied Arabic follow-up.** Source: `attached_assets/Pasted-Do-not-approve-rows-whose-draft-is-only-the-English-sou_1792593077683.txt`. Sections 2–3 approve the exact 48 source/presentation pairs pinned in `src/i18n/approved-arabic-follow-up.json` (CIK retains its spelling with LTR isolation); section 1 approves all 19 EN/AR activity pairs, retains estimated = تقديرية, and adds inactive = غير نشط. These explicitly supersede the D-131 activity labels for interest_based_lending, pork_related, conventional_media, generic_permissible, real_estate_permissible, retail_permissible and industrials; all other prior approvals stand. Original review tables and approval fixtures remain historical evidence. The supplied attachment independently pins the new values in regression tests. Route confirmed activity/input-state enums through approved bilingual maps, with the approved unknown-label fallback; arbitrary evidence names retain their identities. No English-only row, workbook, unrelated phrase, or documentation draft is approved. Every maintained pending-review inventory must expose a genuine Arabic proposal separately from an empty approval column and fail on non-legal draft gaps. Both legal bodies remain pending O-7 with their legal/review markers and unchanged versions; do not invent legal translations. No engine, evidence, stored value, methodology, permission, migration or launch approval changes. |

## Security and stock review corrections

| ID | Decision |
| --- | --- |
| D-138 | **Narrow security/display corrections.** Preview Next static chunks keep public immutable caching; documents/RSC and other preview responses stay no-store/noindex. Marked auth/search prefetch does not spend D-136 tokens; APIs and ordinary requests still do. Header Sign in disables prefetch. Temporary forwarding diagnostics log only count/classification, off by default, with no identity/trust-policy change. Failed ratios use adaptive precision/bounds without changing evidence or verdicts. Criteria use accessible cards at 1366px/mobile and semantic isolated analyst bylines. Only explicit engine-1.0.1 canonical payloads retain legacy rounding; no supported-version/version bump. Migration 0012 prepares operator-only daily 90-day UTC unmet-search cleanup, not a hosted schedule. Optional PG17+ app transaction_timeout=60s SQL lives outside the automatic migration journal and explicitly skips older servers. No hosted SQL/settings/application is authorized; see SECURITY_STOCK_REVIEW.md. |

## Founder removal of preview password

| ID | Decision |
| --- | --- |
| D-137 | **Remove preview HTTP Basic Auth.** The founder requested removal of the extra preview username/password gate. This supersedes only the password requirement in D-24: preview public pages are accessible without Basic credentials, including to anyone who has the URL. Remove the gate and its environment requirements; do not switch SITE_MODE to live. Preview noindex headers, robots disallow, existing cache/security headers and rate limits remain. Supabase sign-in, account consent, admin roles and MFA checks remain unchanged. |

## Admin transaction incident

| ID | Decision |
| --- | --- |
| D-135 | **Bound admin lock scope and database waits.** Ordinary admin/user mutations take shared transaction advisory lock 73501947 and retain the in-transaction user/role recheck. Role changes (including CLI grants) take it exclusively; governance/entity locks remain scoped to their invariants. GET rendering never opens mutation transactions or takes advisory locks. Migration 0011 sets role defaults: app statement 30s, lock 5s, idle-in-transaction 30s; public statement 10s. The founder applies it to Supabase; this change authorizes disposable PostgreSQL verification only. Existing pooler backends need operator recycling and effective-setting verification. Longer job SQL must use explicit SET LOCAL in its own transaction, never network/file IO or timers while holding a transaction. Move dynamic imports out of transaction callbacks and statically check callbacks/local helpers for external IO. Timeout errors use existing sanitized failure/reload responses without automatic retries. The 120s request duration alone does not prove which infrastructure timeout fired; see `docs/ADMIN_TRANSACTION_SAFETY.md`. |

## Founder-authorized launch preparation

| ID | Decision |
| --- | --- |
| D-136 | **Local application token buckets (Step 13 approval).** Add per-instance, in-memory budgets: search 30 tokens/60s, capacity 30 shared across locales; auth 10/60s, capacity 10; API 60/60s, capacity 20. Exact `/api/health` is exempt. Client identity is the trimmed LAST platform-appended X-Forwarded-For entry; missing/invalid entries share one unknown identity per category. Return uncached 429 with refill-based Retry-After. This supersedes the earlier edge-only preparation boundary for local implementation only, not D-129's disabled Cloudflare policy or separate activation approval. Instances and restarts do not share budgets; forwarding assumptions still require hosted verification. |
| D-132 | **Candidate-only prohibited primary activities:** `conventional_finance`, `interest_based_lending`, `insurance_conventional`, `alcohol`, `pork_related`, `gambling`, `adult_entertainment`, `tobacco`, `conventional_media`. Provisional founder decision based on a cautious reading of «الأغراض والأنشطة المباحة», explicitly pending Shariah-analyst review, not source verification or approval. All other valid classified categories are permissible for this criterion only. `unclassified` is unknown, never pass; invalid strings remain validation errors. |
| D-133 | **Launch brief scope:** prepare only the committed adapted 1.0 draft and exact 25-security universe. This supersedes D-128's content-creation hold only for this scope and D-112's empty-universe preparation rule, not permission to execute live. Preserve D-10/D-11/D-17 and provisional G1 rules, incomplete verification, non-affiliation, Arabic review, publication/default/production gates. No live migration, import or launch setting change. |
| D-134 | **Quarter rollover extension of D-122:** choose the newest complete three-month quarter among the two latest completed calendar quarters relative to screening asOf. One-quarter fallback retains “prices from &lt;quarter&gt;”, estimated freshness quality and reduced screening confidence/adequacy; older evidence is unknown. Keep exact month attestations, sourced correction precedence, shares/equity rules and immutable historical runs. Flag shares only for explicit latest-cover-page multiple classes/members or explicit aggregation; a single dei value is accepted and absent dimensional metadata, historical duplicates, sibling listings or reputation never establishes plurality. |


## Provisional adapted Al Rajhi support (G1.2)

These are founder adaptations, **not Shariah-analyst approval**, a claim about
the published source, affiliation, or production enablement. All seven remain
subject to analyst review; later methodology changes require a new version
(D-11). D-121 identifies the stock-verification date-display work. The incoming
edge-policy entry reused D-121; it is renumbered D-129 without changing its policy.

| ID | Provisional founder decision |
| --- | --- |
| D-122 | `market_value_basis` = max(mean of three month-end market values, mapped `total_equity`) for the latest completed calendar quarter before the caller's screening `asOf`. Each market value uses that month's **last trading-day close**, explicitly confirmed in chat, multiplied by latest `shares_outstanding`. Do not substitute an arbitrary earlier available close or carry a close across months. Nonpositive equity uses the average; **missing/unknown equity makes the basis unknown**, explicitly confirmed in chat. Missing any required close or shares also makes it unknown. Retain weakest-input quality, sources and full calculation evidence. |
| D-123 | Exclude both finance and operating leases from interest-bearing debt for this adaptation. Keep their separate facts; this does not amend the published source or unrelated methodology rules (D-44). |
| D-124 | `prohibited_income` is the gross annual amount for the same period as `total_revenue`: interest income, prohibited-activity revenue and other analyst-identified prohibited income. Only genuinely verified SEC interest-income candidates may prefill an **estimated / Estimated**, incomplete-coverage proxy with explicit limitations. Analysts may supply sourced reported / Verified totals or conservative estimated / Estimated totals. Missing is unknown, never zero. Preserve protected corrections and the stored SEC alternative/accept workflow. |
| D-125 | Estimated numeric inputs may pass with corresponding confidence/adequacy; required unknown inputs never pass. The engine does not invent estimates. New engine decisions compare **unrounded** ratios to thresholds; displayed ratios remain rounded. Historical runs retain their own calculation/hash semantics. |
| D-126 | Launch statement evidence remains latest annual 10-K (including existing annual amendment and provenance handling), not quarterly/monthly expansion. Existing cover-page shares provenance is retained. This is an adaptation of the source's broader statement-recency allowance. |
| D-127 | No borderline margin for this adapted methodology. A null margin is not zero: zero still creates a borderline result at equality. Do not change other methodologies' configured margins. |
| D-128 | Future content must say **adapted**, cite Al Rajhi Capital's supplied criteria at https://www.alrajhi-capital.com/-/media/Feature/AlRajhiCapital/PDFs/Shariah-groups/Shariah-Regulations/AR/6-The-Mechanism-for-Calculating-The-Prohibited-Income-AR.pdf and include a non-affiliation note. Do not create that content/methodology/criteria record or invent approved Arabic wording now. Existing source, approval, default and production gates remain unchanged. |

Decisions taken on 9 Oct 2026, after `SUHAIL_BUILD_REFERENCE.md` v1.1. They extend the reference. Where the two conflict, this file wins because it is newer. Where neither covers something, ask the founder before building it.

Each decision has a stable ID; the numbers are not in date or section order. Code comments, migrations and pull requests cite the ID (e.g. `// D-08`).

---

## Scope

| ID | Decision |
| --- | --- |
| D-01 | **Phase 0 market is US equities** (NASDAQ and NYSE). Saudi (Tadawul) comes later. The UI stays Arabic-first (reference §2). |
| D-02 | **Phase 0 weekly edition = Editor's Pick only** (1–2 analyst calls per week). The 4 AI picks, the factor/scoring engine and its tables (`CandidateEvaluation`, `FactorResult`, `ScoreDefinition`, `ScoreModelVersion`, `ScoreResult`, `MarketUniverseSnapshot`) are **Phase 1**. They are not built or migrated in Phase 0. `Pick.slot_key` and `Pick.pick_type` stay so Phase 1 can add AI slots without a breaking change. |
| D-03 | **Screening universe is a curated list** kept by admins (add a ticker → it is ingested and screened). Phase 0 has no automatic whole-market ingestion. |
| D-04 | **No live prices in Phase 0.** The live-quote block of the stock page (§5.3 "Market data") is not built. |
| D-45 | **Public user accounts ship in Phase 0.** This overrides reference §2's "no accounts for end users". Registration and sign-in are one "Continue with Google" step. A signed-in user gets an **account page only**: profile, language preference, delete account. No content is gated, and every verdict page, methodology page and edition stays public. Accounts are groundwork for subscriptions (reference §3.4 entitlements, Phase 1). Watchlists, alerts and portfolios are still out of scope. |

## Data

| ID | Decision |
| --- | --- |
| D-05 | **Financial-statement figures come from the SEC EDGAR XBRL API** (`companyfacts`, `submissions`, `company_tickers_exchange.json`). Every figure is stored with a `Source` row naming the filing (form, accession number, filed date, URL). A value read from one XBRL tag gets `input_state = reported`, tier `Verified`. A value summed from several tags gets `input_state = derived`, tier `Calculated`, and the mapping goes in `mapping_note`. |
| D-06 | **The XBRL → line-item mapping is a versioned config file** (`src/ingest/sec/mapping.ts`). Any change to it bumps `calculation_version`. `interest_bearing_investments` cannot be proven interest-bearing from XBRL alone: it is ingested as `estimated` / `Estimated` until an analyst confirms it from the filing notes. |
| D-07 | **Segments and activity categories are entered by the analyst** from the 10-K segment note, in the admin. `activity_category` is never inferred from a SIC code, sector label or AI (reference §7.2). Until a segment is classified it stays `unclassified`, and the engine returns `unknown` for it. |
| D-08 | **Prices go through a `PriceProvider` interface.** The Phase 0 implementation is `manual`: an admin enters a close, its date and its source. It is used for Editor's Pick starting prices and for market cap (shares outstanding from SEC `dei:EntityCommonStockSharesOutstanding` × close; `derived`, weakest tier wins). If the verified Al Rajhi methodology uses market-cap denominators and the universe is too large for manual entry, a licensed end-of-day provider whose licence allows public display becomes a launch requirement. Revisit at gate G1. |
| D-09 | **Analyst corrections never edit a fact in place.** An override inserts a new `FinancialFact` with its own `Source` (`source_type = internal` or the filing note) and a reason, and supersedes the earlier one. The earlier fact remains for audit. |

## Methodology

| ID | Decision |
| --- | --- |
| D-10 | **The Al Rajhi / Awaied criteria document has not been sourced yet.** EX-A and EX-B (reference §8) are seeded as fixtures (`is_demo = true`, `official_or_inspired = internal_example`). Nothing can be production-enabled until gate G1 in the build guide is complete. Thresholds are never typed from memory or from third-party summaries. |
| D-11 | **Methodology versions and criteria can be edited only while `workflow_status = draft`.** A database trigger rejects edits after that. A change means a new version. |
| D-12 | **Impact and test reports are stored rows** (`methodology_version_report`: `kind` = `impact` or `test`, `payload` jsonb, author, time; append-only). They satisfy the production gate in reference §7.5. An approval is recorded on the version (`approved_by`, `approved_at`) and as an `AuditEvent` of type `approval_recorded`. |
| D-42 | **Status reasons are stored as structured objects** (`screening_run.status_reasons` jsonb: kind, criterion id and label, ratio, threshold, reason code). Each locale renders them at display time from deterministic templates (reference §7.3), so Arabic never depends on translating stored English. |
| D-43 | **Every screening run stores its canonical hash payload** (`screening_run.hash_payload` jsonb, the exact object hashed in reference §7.4). A run can then be re-verified later (reference §13.3 check 10) even after facts or segments change. |
| D-44 | **Lease liabilities are stored as separate line items** (`finance_lease_liabilities`, `operating_lease_liabilities`) and are **not** folded into `interest_bearing_debt`. Whether they count is a methodology rule, so the verified Al Rajhi document decides at G1. Also added: `shares_outstanding` (SEC `dei` cover-page value, with its as-of date). |
| D-13 | **Business-activity criterion with no segment disclosure recorded:** the unknown has severity `review`, not `blocking`. The reference (§7.2) does not say. Change it if the founder decides otherwise. |

## Platform

| ID | Decision |
| --- | --- |
| D-14 | **Supabase** for Postgres, Auth and Storage. Auth covers everyone (D-45 to D-51): Google sign-in with sign-ups on, and the email/password provider off. Storage is used through its **S3-compatible endpoint** with `@aws-sdk/client-s3`, so it stays portable. The app never uses `supabase-js` for data, only for auth. The deployed app never holds a Supabase service-role/secret key; the only use of one is the workspace CLI in D-48. |
| D-15 | **All app tables live in a Postgres schema named `app`**, which is **not** exposed through the Supabase Data API (PostgREST). This keeps reference §12 defect 1 (open data API) from coming back. |
| D-16 | **Database roles:** `suhail_public` (SELECT only, and only what RLS policies allow: published, public rows); `suhail_app` (read/write for admin actions and jobs, but no UPDATE/DELETE on append-only tables); migrations run as `postgres`. Every table has RLS enabled. Public pages connect as `suhail_public`. Admin server actions, signed-in users' account actions and jobs connect as `suhail_app`, and account actions only ever touch the session user's own row. |
| D-17 | **Append-only tables:** `screening_run`, `screening_criterion_result`, `screening_unknown`, `explanation_object`, `audit_event`, `edition_revision`, `editorial_approval`, `methodology_version_report`. Enforced by grants and by a trigger that raises on UPDATE/DELETE. |
| D-18 | **Drizzle ORM** with `drizzle-kit`. Migrations are generated, reviewed and committed. An applied migration is never edited. |
| D-19 | **Next.js 16+ App Router**, Node 22 LTS, pnpm, TypeScript strict. `proxy.ts` (not `middleware.ts`). Classic ISR (`export const revalidate`), with `cacheComponents` off in Phase 0. |
| D-20 | **Caching on Autoscale:** instances do not share the Next.js cache, so public pages use time-based revalidation (`revalidate = 900`). The job's call to `/api/internal/revalidate` is best-effort. No Redis cache handler in Phase 0. |
| D-21 | **i18n:** `next-intl`, `localePrefix: 'as-needed'`, `localeDetection: false` (no redirects based on the browser language, so URLs stay canonical and cacheable). Arabic is the default with no prefix; English lives under `/en`. All numbers and dates are formatted with `ar-u-ca-gregory-nu-latn` / `en-US` (Gregorian calendar, Western digits; reference §4.3). Plain `ar-SA` is never used, because it defaults to the Hijri calendar. |
| D-22 | **Theme is dark-first:** dark by default, light derived from it. The user's choice is kept in `localStorage` and applied by a tiny inline script before paint. Public pages never read cookies or headers, so they stay ISR-cacheable. |
| D-23 | **Scheduled job** = one bundled entry (`dist/jobs/weekly.js`) that ingests, screens, explains and then revalidates. It works in batches of 100, records a resumable cursor in `job_run`, and is idempotent: if a run's computed hash equals the latest stored hash for the same security and version, no new run is inserted and the job logs "unchanged". |
| D-40 | **Security headers are split by surface.** Public ISR pages get a fixed CSP (`default-src 'self'`; `script-src 'self' 'unsafe-inline'`, because static pages cannot carry a per-request nonce; `object-src 'none'`; `base-uri 'self'`; `form-action 'self'`; `frame-ancestors 'none'`). Admin pages are dynamic and get a strict nonce-based CSP (`'nonce-…' 'strict-dynamic'`). Revisit if public pages ever render user-supplied HTML. |
| D-41 | **Two Replit apps from one GitHub repo**, unless Replit lets one app hold both deployment types: `suhail-web` (development with Agent, plus the Autoscale deployment) and `suhail-jobs` (pulls `main`; Scheduled deployment only). Both have the same secrets. |
| D-24 | **Pre-launch mode (password requirement superseded by D-137, reaffirmed D-139):** `SITE_MODE=preview` sends `X-Robots-Tag: noindex, nofollow` on every response and serves a robots.txt that disallows everything. Preview is public to anyone with the URL without HTTP Basic Auth or preview credentials. No sitemap submission. `SITE_MODE=live` is a separate later founder-authorized launch decision. |

## Accounts and sign-in

| ID | Decision |
| --- | --- |
| D-46 | **Phase 0 sign-in = Google only**, through Supabase Auth (redirect flow; no Google scripts loaded on our pages). One page, `/auth/sign-in`, handles both registration and sign-in. The first callback creates the `app.users` row with `role = user`; the upsert is idempotent. |
| D-47 | **Admins and editors are not invited.** They register as ordinary users with Google, and an existing admin promotes them in the admin's **Users** page (`user` → `editor` / `admin`, audited). A promoted user must enrol **TOTP** before entering `/admin`, which requires the admin/editor role **and** AAL2. The first admin is bootstrapped with the CLI `pnpm admin:grant <email> admin`. The last remaining admin cannot be demoted. |
| D-48 | **Lost authenticator (admins):** the workspace-only CLI `pnpm admin:reset-mfa <email>` removes the user's TOTP factors through the Supabase Admin API. It uses `SUPABASE_SECRET_KEY`, which is set only in the workspace shell and never in any deployment's secrets. |
| D-49 | **Consent:** the sign-in page shows "By continuing you agree to the Terms and the Privacy Policy" with links, before the Google button. On first sign-in (and whenever a policy version changes) the user's acceptance is recorded: `terms_version`, `privacy_version` and `accepted_at` on `app.users`. A user with an outdated acceptance sees a re-consent screen before the account page. `/terms` and `/privacy` are public pages whose content comes from versioned files in the repo (Arabic first), supplied by the founder (O-7). |
| D-50 | **Self-service account deletion** on the account page, with typed confirmation. It deletes the `auth.users` row through a `SECURITY DEFINER` Postgres function `app.delete_own_account(uuid)` (owned by `postgres`, EXECUTE granted only to `suhail_app`), called after the server has verified the session user equals the id. The `app.users` row cascades away, and `created_by` references are set to null. Admins must be demoted before they can delete their account. An audit event records the user id only, with no email (minimal personal data). |
| D-51 | **Public pages stay ISR-cacheable with accounts.** The header's sign-in / account control is a small client component that reads the session in the browser (`@supabase/ssr` browser client). Server-side session refresh runs in `proxy.ts` only for `/auth/*`, `/account*` and `/admin*`, in both locales. The public CSP's `connect-src` adds the Supabase URL. Avatars are initials only (no Google image host). `/account`, `/auth` and `/admin` are `noindex` and disallowed in robots.txt. |
| D-52 | **Mobile-number OTP comes later**, with **WhatsApp** as the preferred channel. It is built on Supabase phone auth with the **Send SMS hook** pointing at our own signed endpoint (`/api/hooks/send-otp`, Standard Webhooks signature), which sends through the chosen provider: WhatsApp Business (Meta Cloud API authentication template, or Twilio), with SMS fallback (a Saudi provider such as Unifonic/Taqnyat, or Twilio). The provider is open (O-8). Phase 0 code must not assume email is always present on a user, so phone-only users fit later. |
| D-53 | **Audit event types added** to the reference §6 enum: `user_registered`, `user_role_change`, `user_mfa_reset`, `user_account_deleted`, `consent_recorded`. |

## AI

| ID | Decision |
| --- | --- |
| D-25 | **Anthropic API with our own key.** The model id comes from env `LLM_MODEL`, temperature 0. Every call stores model, `prompt_version` (a column added to `explanation_object`), validation status and details. |
| D-26 | **Phase 0 generates English explanations only**, using reference §10.1 verbatim. Arabic pages show structured evidence only until an Arabic prompt and an Arabic forbidden-word list have been written and approved by a person (reference §10.1). Status reasons (§7.3) are deterministic templates in both languages; the Arabic templates carry a review marker until approved. |
| D-27 | **The editor's text is checked against the banned-register list** (reference §4.6 and §10.4). Hard-banned terms block publishing; other matches show as warnings in the editor. |

## Data-model additions (beyond reference §6)

| ID | Addition | Why |
| --- | --- | --- |
| D-28 | `job_run` (job name, status, cursor, counts, errors, timings) | Resumable, observable scheduled jobs |
| D-29 | `analyst_profile` (user id, name AR/EN, title AR/EN, credentials, headshot object key, bio AR/EN, active) | Brand §4.4: real names, headshots and credentials on all research |
| D-30 | `company.name_ar`, `company.description_ar`, `company.description_en` | Arabic-first pages for US issuers |
| D-31 | `security.slug` (unique, e.g. `nasdaq-aapl`), `security.in_universe`, `security.coverage_analyst_id`, `security.coverage_started_at` | Readable URLs (§5.2), curated universe (D-03), coverage flag for the seal |
| D-32 | `methodology.slug`, and an `is_public` flag on methodology versions | `/methodology/[slug]` and RLS |
| D-33 | Editor's Pick text fields in two languages: `*_ar` required, `*_en` optional. On `/en`, a missing English field falls back to Arabic with an "Arabic only" note | Arabic-first content |
| D-34 | `methodology_version_report` | See D-12 |
| D-35 | `app.users.id` = Supabase `auth.users.id`; `role` enum `admin` / `editor` / `user` (default `user`); `email` and `phone` both nullable (D-52); `full_name`, `locale_pref` (`ar` / `en`), `terms_version`, `privacy_version`, `accepted_at`, `last_sign_in_at` | Reference §3.4, D-45 to D-52 |
| D-36 | View `app.public_settings` exposing only `default_shariah_methodology_version_id` to `suhail_public` | Public pages need the default version without reading `EditorialSetting` |

## Provisional decisions (build them this way; the founder can change them)

| ID | Decision |
| --- | --- |
| D-37 | **"Covered"** means an analyst has been assigned to the security in the admin (`coverage_analyst_id` set). The seal shows only when the security is covered **and** its latest status is `passes_selected_methodology` (reference §4.2). |
| D-38 | **Approvals:** the stages are `qa` → `editorial` → `publish`. One person may approve more than one stage while the team is small. Every approval is recorded with its approver. |
| D-39 | **Discovery:** reference §5.2 has no search or stock-index page. In Phase 0, stock pages are reached through editions, the sitemap and search engines. Add a `/stocks` index only if the founder asks for one. |

## Founder-approved public stock-search performance

On 16 October 2026 the founder approved **10,000 total securities** as the future
search-planning size and **250 ms p95 for a warm database search call**, across
representative queries in preview and live modes. This is not a hosted HTTP/page
SLA or authorization to populate the curated universe. The disposable PostgreSQL
17 baseline meets this target; see [SEARCH_PERFORMANCE.md](SEARCH_PERFORMANCE.md)
for measurements and limitations.

The 50,000- and 100,000-security scenarios are stress tests, not approved coverage
forecasts. The proposed screening-history index remains a separate
approval/migration. No extension, new dependency, list-all route, production
change or altered matching semantics is authorized by this performance decision.

## Open — ask the founder before the affected step

| ID | Question | Blocks |
| --- | --- | --- |
| O-1 | The verified Al Rajhi / Awaied criteria document (thresholds, ratios, numerators, denominators, treatment rules, purification) | Gate G1, and therefore launch |
| O-2 | Which US stocks, and how many, are in the launch universe? | Step 7 seed list; the D-08 price decision |
| O-3 | Who writes and reviews the Arabic disclaimers (§11), the Arabic status-reason templates, and later the Arabic AI prompt? | Launch gate |
| O-4 | Is a licensed end-of-day price feed needed (see D-08), and from which provider? | Gate G1 |
| O-5 | Domain (`suhail.sa`) and Cloudflare account ready? | Step 13 |
| O-6 | Legal advice on data residency and Saudi PDPL obligations (reference §2). Phase 0 now stores personal data (D-45), so this is needed before launch | Launch gate |
| O-7 | **Open:** supplied Arabic-first Terms/Privacy drafts installed without legal approval; placeholders were replaced with founder facts and neutral wording (D-140), while review markers and unchanged draft consent versions remain. Preserve and obtain answers to [supporting lawyer questions](LEGAL_REVIEW_QUESTIONS.md), sourced from the founder attachment; these are not consent text. | Launch gate (D-49) |
| O-8 | WhatsApp/SMS OTP provider: Meta WhatsApp Cloud API, Twilio, or a Saudi provider (Unifonic, Taqnyat), plus a sender registration | The later phone-OTP step (D-52) |
| O-9 | **Lawyer.** Does the Privacy Policy wording still hold for research drafts (the current sentence covers only "AI explanations of screening results" and says "plan later")? Anthropic as processor: data-processing terms, retention and training use under our account type, data location. P5 only: 10-K text names officers, so third-party personal data would reach the provider | P2 first real call; P4 legal drafts; P5 |
| O-10 | **Lawyer.** Is published, AI-assisted, analyst-reviewed stock research with an "analyst view" permissible in the jurisdictions we target (CMA licence position per reference §4.6; operator based in Egypt per D-140) without a licence, and what disclosure wording is required? Is research language (positive / neutral / cautious) acceptable, and under what conditions could explicit ratings or price targets ever be enabled? | Turning on `AI_RESEARCH_PUBLISHING` (D-185) |
| O-11 | **Shariah reviewer.** May research text name a stock's result per methodology (quoting stored statuses only) and use the words "compliant" or "halal" in any form (the reference bans them in AI text; the brief bans only "halal certified")? Is hiding the analyst view when the default methodology stops passing sufficient? | P2 banned list; P4 |
| O-12 | **Answered provisionally by the founder (D-221).** Any active analyst with the existing review permissions; stock page only if publication is authorised; founder records the first ten real packets on his own machine; token budgeting and read-time hiding confirmed. Suggested settings values are not defaults. | Answered provisionally |
| O-13 | **Answered provisionally by the founder (D-222), limited to the existing Arabic banned-phrase list and existing English generation prompt.** Arabic admin labels and the P4 Arabic AI-assisted disclosure were not written or approved. | Answered provisionally; untranslated copy remains pending |

## Clarifications from Step 0

| ID | Clarification |
| --- | --- |
| D-55 | **Phase 0 editions contain the Editor's Pick only** (D-02). Omit AI/scoring-only columns from `Edition`: `universe_snapshot_id`, `universe_size`, `eligible_count`, `scored_count`, `excluded_count`, `score_model_version_id`, `score_model_version_label` and `ai_model`. Omit these fields from `Pick`: `why_selected`, `total_score`, `lens_score`, `factor_breakdown`, `score_model_version_label`, `lens_key`, `lens_description` and all `research_*` fields. Keep `Pick.slot_key` and `Pick.pick_type`. Phase 1 adds the omitted fields in its own migration. |
| D-56 | **Public user accounts ship in Phase 0.** D-45 supersedes reference §2; account scope is as set out in D-45 to D-53. |
| D-57 | **Omit the entire market-data section from the stock page.** A manually entered close appears only where used: as a pick's starting price, and inside the derived `market_cap` fact in the Fundamentals table, with its source. |
| D-58 | **The licensed end-of-day price-provider decision is deferred to gate G1** (D-08, O-4), after the verified methodology establishes whether market cap is a denominator and the launch-universe size is known (O-2). |
| D-59 | **D-42 replaces the reference's `array<string>` status reasons.** `status_reasons` is structured `jsonb`, rendered per locale. |
| D-60 | **Email is nullable from Phase 0** (D-35), so later phone-only users require no schema migration. |
| D-61 | **An undisclosed business-activity unknown remains severity `review`** (D-13) until the founder decides otherwise. |
| D-62 | **Store finance and operating lease liabilities separately and exclude both from `interest_bearing_debt` until gate G1 decides their treatment** (D-44). |
| D-63 | **AI explanations are deferred until after launch** (referenced by the founder as D-54); this supersedes D-26's Phase 0 generation timing. Arabic pages show structured evidence only. |
| D-64 | **O-1 remains open:** the founder must supply the verified Al Rajhi / Awaied criteria document. It does not block Steps 1–6. |
| D-65 | **O-2 remains open:** the founder must choose the US launch stocks and universe size. It does not block Steps 1–6. |
| D-66 | **O-3 remains open:** the founder must assign Arabic disclaimer, status-reason and later AI-prompt writing/review. It does not block Steps 1–6. |
| D-67 | **O-4 remains open:** the founder must decide whether a licensed end-of-day price feed is needed and select a provider at gate G1. It does not block Steps 1–6. |
| D-68 | **O-5 remains open:** the founder must confirm the `suhail.sa` domain and Cloudflare readiness. It does not block Steps 1–6. |
| D-69 | **O-6 remains open:** the founder must obtain legal advice on data residency and Saudi PDPL obligations. It does not block Steps 1–6. |
| D-70 | **O-7 remains open:** the founder must supply Arabic-first Terms of Use and Privacy Policy text with legal review. It does not block Steps 1–6. |
| D-71 | **O-8 remains open:** the founder must select the later WhatsApp/SMS OTP provider and arrange sender registration. It does not block Steps 1–6. |
| D-72 | **Methodology approvals:** `methodology_version.approval_id` references `audit_event`, whose event type must be `approval_recorded`, alongside `approved_by` and `approved_at`. |
| D-73 | **Historical ID arrays:** Use `uuid[]` for source_ids and revision picks_added/changed/retained and other actual ID arrays, without FKs. Add GIN indexes on uuid[] columns used in RLS. Validate every referenced ID exists in application code at insert time and test that validation. Key/label arrays remain text arrays, not UUID arrays. |
| D-74 | **Source visibility/privacy:** Public sources must be referenced by a publicly readable fact, segment, period, criterion result, pick or public methodology version. Use column-level grants excluding source.notes and any other internal-only column; document the public source column allowlist. |
| D-75 | **Bilingual editor content:** AR/EN pairs for thesis, why-now, valuation context and conflict disclosure; Arabic required for editor picks and English optional. Evidence is an array of objects `{ claim_ar, claim_en, source_id, value }`. Risks are risks_ar text[] required for editor picks and risks_en text[] optional. Author identity/email remain unlocalized. |
| D-76 | **Deletion without historical mutation:** On all append-only tables and methodology_version/methodology_criterion, user-reference columns (created_by, approver, publisher, actor and similar IDs) are plain UUIDs without FKs, with a comment on each explaining D-50. Mutable tables retain user FKs with ON DELETE SET NULL. Do not weaken immutability triggers. End-user audit events user_registered/consent_recorded/user_account_deleted store user ID only, never email. |
| D-77 | **Public email privacy:** No public SELECT privilege on any email column. Specifically exclude pick.editor_author_email, edition.published_by_email, edition_revision.created_by_email and every other *_email column in public tables. Test each exclusion individually as suhail_public. |
| D-78 | **Integration tests use plain PostgreSQL 17; Supabase compatibility is verified by applying migrations to the real project plus a connection smoke test.** Integration tests run only on disposable plain PostgreSQL 17 locally in the workspace and in the CI service container, never on a Supabase project. Keep the harness's `auth.users` stub logic unchanged. |

## Founder-approved Step 3 clarifications

| ID | Decision |
| --- | --- |
| D-79 | **Zero or negative denominators create a blocking unknown**, with the exact explanation "denominator is zero or negative; ratio undefined; no value assumed". An explicit failure elsewhere still takes precedence. |
| D-80 | **Tied largest primary segments:** if any tied primary segment has a prohibited category, the business-activity result is `unknown` with severity `review` and the exact explanation "primary activity tied between segments", not `fail`. All-permissible primary ties pass. Unclassified primary segments retain D-13's review-unknown handling. This replaces the earlier tied-primary fail choice. |
| D-81 | **Every input segment must supply `confidenceTier`**, used for weakest-tier criterion evidence (Verified > Calculated > Estimated > AI Interpretation). Do not include segment confidence tiers in the hash: reference §7.4's payload field list remains exact. |
| D-82 | **Ignore and untrack `attached_assets/` while retaining all local files.** Remove currently tracked uploads from the Git index without deleting local copies or rewriting Git history. |
| D-83 | **Malformed or contradictory engine contracts throw typed `EngineInputError`, never a screening result.** Reject duplicate fact line items, segment names within a period and criterion IDs; malformed dates; non-finite numbers; non-integer or nonpositive staleness limits; and unknown enum values. Real-world data gaps yield unknowns instead. Step 8 catches this error, records it in `job_run` for that security and inserts no run. Unsupported criterion types retain §7.2's blocking-unknown evaluator fallback. |
| D-84 | **Unknown-state evidence is unavailable regardless of supplied numbers.** For segments, `inputState = unknown` makes both amount and share unavailable; the same rule applies to facts. |
| D-85 | **Never guess the primary segment.** If a missing share cannot be derived because any amount is unavailable or summed amounts are zero or negative, business activity returns `unknown` with severity `review`. |
| D-86 | **Empty evidence:** an empty numerator or denominator line-item list on a ratio criterion throws `EngineInputError` (Step 6 admin also blocks it). Non-permissible revenue with no segments returns `unknown` with severity `review` and explanation "no segment disclosure recorded", never an assumed zero. |
| D-87 | **`requiredInputs` is descriptive metadata only.** Evaluator formulas (line-item lists, segments, staleness) determine used inputs, evaluation and quality. Extra required-input metadata never changes evaluation, adequacy or confidence. Step 6 derives it from line items automatically. |
| D-88 | **Missing versus unknown quality:** retain `missing` in criterion input states, but treat it like `unknown` for adequacy and confidence (at least `adequate_with_estimates`, confidence `Low`). This intentionally reads §7.1's "unknown" as including "missing". A reported, derived or estimated fact with a null value is contradictory and throws `EngineInputError`; ingestion stores absent values as `unknown` with null, so the contradiction signals a bug. |
| D-89 | **Hash completeness overrides D-81's segment-tier exclusion and §7.4's original field allowlist.** Include each segment's `confidence_tier`: displayed criterion tiers are stored evidence, and D-23 must not skip changed evidence. Audit and include every other output-affecting input: `as_of`, resolved `staleness_limit_days`, `financial_period_end`, methodology/period labels, and criterion label, numerator/denominator definitions, source reference and sort order. Hash complete criterion evidence, unknowns and structured status reasons as well as aggregate outputs so evidence-only changes cannot be skipped. Keep canonical numeric precision and prescribed array ordering unchanged; preserve historic payload verification. Regenerate all golden hashes. The expanded hash format advances the engine version to `engine-1.0.1`; calculation rules and `calc-2026.10.1` remain unchanged. |
| D-90 | **Extend EX-A golden coverage with five evidence cases:** prohibited primary activity → fail; estimated input → pass with `adequate_with_estimates` / `Medium`; period age 551 days → `requires_review` / `Medium`; missing numerator → `requires_review` / `Low` (D-88); tied primaries including a prohibited category → `requires_review` (D-80). Retain the existing eight EX-A/EX-B cases and 100% production-engine branch coverage. |

## Founder-approved Step 6 governance

| ID | Decision |
| --- | --- |
| D-97 | **Production enablement is separate from workflow status.** Keep the stored status `approved` and set `production_enabled` separately, with `methodology_version_production_enable` audit evidence and a history entry identifying the enablement operation. This reconciles reference §7.5's final production step with D-93's required approved state; no D-93 prerequisite is relaxed and the default methodology is not changed implicitly. |
| D-98 | **Shared engine regressions and candidate tests are distinct.** Run the unchanged EX-A/EX-B golden fixtures as shared engine regressions alongside saved analyst cases against the candidate's own criteria. Example thresholds and expected outcomes never apply to unrelated methodologies. Shared goldens never satisfy candidate criterion coverage. |
| D-99 | **Impact comparisons use latest annual evidence.** Evaluate baseline and candidate against identical current facts and matching-period segments from each security's latest annual financial period, never quarterly or mixed-period evidence. Missing or unusable evidence and absent baselines are explicit; an empty universe records “no securities”. |
| D-100 | **Mandatory analyst-case criterion coverage.** Across candidate-specific cases, every candidate criterion identity needs matched, successfully executed expected/actual pass and fail outcomes, and a borderline outcome whenever its margin is non-null, including zero. Declared expectations, aggregate status and shared goldens do not count. Empty suites and unreachable outcomes remain blocking gaps, not exemptions. Persist and display uncovered criterion IDs/labels and missing outcomes even when refusing `tests_passed`. |

## Founder-required database connection boundary

| ID | Decision |
| --- | --- |
| D-91 | **Fail closed on every application/public/migration/seed connection; never use Replit Database.** The named URL must exist, be a valid PostgreSQL URL, and contain an explicit username, host and nonzero port. Outside tests, hosts must end with `.pooler.supabase.com`; usernames start with `suhail_app.`, `suhail_public.` or `postgres.` for app, public and migrations respectively. Before the first app/public business query, verify `select current_user` equals `suhail_app` / `suhail_public`; failure closes and permanently refuses that client, including concurrent calls and transactions. Only explicit test scope permits the existing loopback hosts; `DATABASE_URL_TEST` is always loopback-only (D-78). Never inherit connection identity/destination/password/database from generic `DATABASE_URL` or `PG*`. Pass explicit parsed driver options, use an explicit empty password when omitted, and use the explicit username as PostgreSQL's conventional database default when no database path is provided. Reject URI startup/connection overrides; permit only secure `sslmode=require` / `verify-full` declarations without forwarding them. Retain lazy imports/builds, TLS outside disposable tests and unprepared queries. Do not expose credentials in refusal errors. This decision does not authorize provisioning, detaching, deleting, or migrating any external database. |

D-91 connection-mode amendment (D-139): maintained application/public instructions
now use **Session 5432**, with the same distinct project-qualified roles.
Migration owner connections also use Session 5432. This replaces the earlier
runtime Transaction recommendation without relaxing any identity or TLS guard.

Test scope relaxes only the destination and disposable-server TLS requirements, never runtime role verification. Reject encoded or whitespace host syntax before URL normalization so the boundary is consistent across Node versions.

## Pre–Step Six security hardening

| ID | Decision |
| --- | --- |
| D-92 | **Fail closed on engine contract and arithmetic errors.** New screening accepts only the implemented engine/calculation versions, at least one criterion, finite nonnegative margins, and finite sums/ratios. Segment shares are fractions in `[0,1]`, never percentages. The founder-approved six-decimal rounding envelope is half a unit at the sixth decimal per disclosed share: complete totals may differ from one only by the accumulated envelope, and a share must agree with a complete positive revenue basis within its own envelope. This permits thirds stored as `0.333333`, not arbitrary contradictory shares. Unknown/missing evidence remains unavailable (D-84/D-85); nonpositive denominators remain blocking unknowns (D-79), and unsupported evaluators retain D-83's unknown fallback. These refusals do not change verification of historical hash payloads. Persisted non-null segment shares also have a `[0,1]` SQL constraint. |
| D-93 | **Enforce production methodology prerequisites in SQL, not just a future admin UI.** Demo/internal EX-A/EX-B methodologies, demo versions, and demo/synthetic/internal sources acquire a permanent `production_blocked` provenance latch; relabelling cannot clear it. Enabled parents/versions require verified non-demo HTTPS source metadata, a matching genuine methodology-document reference, same-version non-demo impact/test reports, and a same-version approval event whose actor matches the recorded approver. Cross-table statement triggers prevent enabling invalid records or removing prerequisites from enabled ones; prerequisite writes are serialized and require READ COMMITTED. **Why:** a REPEATABLE READ snapshot can remain stale after an advisory-lock wait, defeating a cross-table check. The migration refuses invalid pre-existing enabled state rather than silently demoting it. Existing content immutability and audit rules remain; all eight append-only tables additionally refuse owner-level TRUNCATE, including CASCADE. This is a metadata-integrity gate, not proof that a document was genuinely reviewed and not a new approval workflow. |
| D-94 | **Verify Supabase TLS trust and hostname for every non-test database connection.** `SUPABASE_DB_CA_CERT` is an explicit PEM CA bundle, required at connection time for app/public/migration/seed/DrizzleKit credentials. Reject absent, malformed, non-CA, not-yet-valid or expired certificates; require certificate-chain and hostname verification with the parsed URL hostname as SNI. Caller settings cannot downgrade verification. The only TLS exemption is the existing disposable loopback test scope. Imports, schema generation and builds remain credential-free/lazy. D-91's URL/role boundary remains; D-139 supersedes earlier Transaction 6543 runtime guidance with Session 5432 for both restricted runtime roles, as well as Session 5432 for migrations. The public CA configuration is not a password, private key or service-role secret; supply it separately in each intended environment and rotate before expiry. |
| D-95 | **Private-path and authorization controls must survive encoded paths and alternate imports.** Decode private roots/locales before classification; malformed escapes fail closed with private no-store/noindex/nonce-CSP headers. Strip spoofed private/nonce/CSP request headers; ordinary public routes stay cookie-free and cacheable. Consent acceptance/decline, recovery and sign-out redirect to configured `authOrigin()`, not Host/forwarded headers. Verified TOTP users entering enrollment go to localized verification with a safe next destination; enrollment remains available only when needed and authorization stays intact. Scan all App Router handlers (including root, JavaScript and route groups) and nested inline server actions for the canonical first guard. Only individually documented authentication-bootstrap handlers have full-source-content-pinned exceptions; a changed handler requires review, never a directory exemption. Public database/job import restrictions cover relative and alias paths and the actual private admin route group. |

D-93 additionally requires `workflow_status = approved` and at least one criterion
before a version qualifies for production. Approval metadata on a mutable draft
or empty version is insufficient. Content and criteria remain immutable after
finalization, with explicit production-enabled checks as defense in depth.
Criterion TRUNCATE cannot bypass finalized-rule immutability; criterion writes
participate in the same serialized production-prerequisite gate.

| ID | Decision |
| --- | --- |
| D-96 | **Founder-approved Arabic UI wording.** The founder approved all wording in the seven-group headings/labels review: sign-in and consent, account/profile, authenticator setup/verification, administration/users, audit/settings, public controls/empty state, and the developer styleguide. The founder additionally approved the three authenticator-enrollment helper texts: the access requirement, manual setup instruction, and QR-unavailable fallback. Apply the exact approved strings, recorded in `src/i18n/approved-arabic.ts`, without review markers. This initial approval does not cover unlisted help/error messages, legal-document bodies, disclaimers, screening explanations, or future-screen labels; D-101 extends approval only to its explicitly selected rows. Keep markers on the remaining unapproved copy and retain the existing Arabic tagline. The deletion confirmation token remains literal `DELETE`. “غير المؤهلة” in the editor-pick setting means ineligible under the selected screening configuration, not a standalone religious verdict. **Founder-approved terminology amendment: Editions → `الأعداد`; weekly edition → `العدد الأسبوعي`.** This refers to editorial publications, not methodology/software versions (`إصدارات`). |

| ID | Decision |
| --- | --- |
| D-101 | **Founder-authorized Phase 2 Arabic copy application.** Apply the 87 approved rows from `docs/ARABIC_REVIEW.md` with the founder's exact edits recorded in its approval section: disclaimer short/full, methodology page note, both banners, all six marked styleguide rows, A-001–A-042, all 27 F-* audit codes, I-forbidden, all six engine templates and all 19 explanation substitutions (including edited `stale_data` and `primary_tied`). Remove markers only for these approved origins. Engine output shows no reason code; blocking/review unknowns render only field plus explanation, without duplicated “no value assumed” prose. Following the founder's formatting clarification, Arabic matches the unchanged English renderer: ratio to 2 decimals, threshold as configured with no forced decimals, `%` only for percent units, Western digits, `غير معروف` / `غير محدد` for null ratio/threshold. Preserve evidence, fixed §7.1 status labels, engine decisions and English output. Keep every J-methodologies-*, J-admin-* and J-nav-screen row marked until separately reviewed; legal bodies retain both markers pending O-7. Unknown future phrases and unapproved dynamic summaries remain marked. Retain literal `DELETE`. Edition audit labels use `إنشاء مسودة عدد`, `نشر عدد`, `مراجعة عدد`, `تغيير حالة عدد`; authenticator reset uses `إعادة تعيين تطبيق المصادقة لمستخدم`. This copy approval is not professional legal/religious approval, production enablement or resolution of O-7. |

| D-102 | **Public on-demand ISR and visibility integrity.** Builds must not require database credentials or database access, consistent with D-78/D-94. The public layout returns `[]` from `generateStaticParams`, keeps `setRequestLocale`, and uses classic ISR (`revalidate = 900`, `force-static`). All public locale pages generate on their first runtime request and cache successful renders; no parent locale enumeration may reintroduce build-time rendering. Public server pages read no request cookies/headers. Database reads throw on failure: failed first renders return uncached errors, and failed revalidation retains the last good page. Runtime public reads use the restricted public database role with verified TLS; CI never connects to Supabase. Production enablement requires a public version. Production-enabled or editorial-default versions cannot be unpublished; choose another default first. Service gates and migration `0007_methodology_visibility` enforce these invariants, including direct SQL and default-pointer writes serialized with D-93's advisory lock. The migration refuses existing visibility violations without editing data. |

| D-121 | **Display dates consistently on the server and in the browser.** Calendar-only `YYYY-MM-DD` values retain their original Gregorian date in every host time zone. Timestamps (including consent acceptance, audit, generated and published times) default to `Asia/Riyadh`; an explicit market time zone passed to the shared formatter overrides that timestamp default without changing stored values, market cut-offs or calculations. All application date/number display uses `src/lib/format.ts`, Gregorian calendars and Western digits, retaining bidi isolation and caller-appropriate date/time precision. next-intl request configuration and client providers use the same Saudi time zone. Missing dates render `—` unless a screen supplies its existing contextual missing-value label. Date styles must not be mixed with component fields. |

D-22 implementation clarification: the server root document owns a stable,
same-origin `async` external-script resource with `blocking="render"`, which the
installed Next/React App Router renderer hoists and deduplicates. This replaces
the raw inline script, retaining private per-request nonces and cookie/header-free
public ISR. In the installed Next version, inline `next/script beforeInteractive`
queues execution until bootstrap: browser paint-timing checks with delayed
bootstrap demonstrate that it is pre-hydration but not necessarily pre-paint.
The external resource is independently render-blocking, with the same fixed
localStorage-only behavior and no auth or request personalization.
## Founder-specified Arabic review terminology

D-103–D-106 began as documentation-only constraints. D-107 applies them to
its explicitly approved batch; unknown future wording remains unapproved.

| ID | Decision |
| --- | --- |
| D-103 | **Draft edge-case terminology:** “Edge cases” = `الحالات الخاصة`. Reserve `حدية` for borderline. This constrains review-document drafts only; it does not authorize applying translations or changing D-101 approvals. |
| D-104 | **Draft user-facing production terminology:** use `مُعتمد للاستخدام الفعلي` / `غير مُعتمد للاستخدام الفعلي`. This constrains review-document drafts only; it does not authorize applying translations, approving rows or changing production gates. |
| D-105 | **Draft admin action terminology:** “Enable for production” = `اعتماد للاستخدام الفعلي` (including the current “Enable production” action). Documentation only, not authorization to apply translations or change workflow behavior. |
| D-106 | **Draft verifier label:** “Verified by” = `جهة التحقق`. Documentation only; no new translation approval or runtime copy application is authorized. |

| D-107 | **Founder Arabic approval, batch 2.** Approve and apply the 275 non-legal rows in the current 277-row review sheet. The four replacements are the preceding table's “Version sections”, “Back to Suhail”, “Retry” and “This page could not be loaded.” Apply all other drafts exactly except the explicit D-103–D-106 and D-108–D-111 terminology, ICU plural and LTR-isolation amendments. Preserve original drafts and exact applied values in `tests/fixtures/arabic-batch-two-approval.json`; list every row in `docs/ARABIC_APPROVAL_BATCH_TWO.md`. Keep `L-privacy-body` and `L-terms-body` pending O-7 and retain their markers. Arabic `methodologies.rules` uses correct zero/one/two/few/many/other ICU categories with Western-digit display counts; English remains unchanged. Isolate code identifiers with LRI/PDI without changing their spelling or the literal deletion input token. This supersedes D-101's deferral only for the enumerated batch and authorizes no unknown future copy, new edition copy, legal/religious approval, production enablement, database migration or governance change. |
| D-108 | **Workflow approval terminology:** use `الموافقة` / `موافَق عليه`. Reserve `اعتماد` for production only. This extends the D-103–D-106 terminology list and applies under D-107. |
| D-109 | **Finalized methodology content:** use `نهائي` / `نهائية`, replacing `مثبّت` / `تُثبّت` for finalization. This does not change version states, immutability or fixed identifier semantics. |
| D-110 | **Publishing terminology:** publish / unpublish = `نشر` / `إلغاء النشر`; public / not-public badges = `منشور` / `غير منشور`. “Public visibility” remains `الإتاحة العامة`. |
| D-111 | **Version terminology boundary:** reserve `إصدار` for methodology versions. Editorial editions must use a different term (the existing D-96 term is `الأعداد`). Do not create Step 11 edition copy in this batch. |

## Founder-approved SEC mapping checkpoint

| ID | Decision |
| --- | --- |
| D-112 | **The curated universe starts empty.** SEC test issuers are fixtures, not launch seeds or an approved universe. This supersedes O-2/D-65's expectation of a Step 7 seed list, without inventing launch tickers, universe size, methodology approval or Arabic-copy approval. |
| D-113 | **Present-component debt and lease sums.** Debt sums the specified components present in the selected annual filing. `LongTermDebt` replaces the `LongTermDebtNoncurrent` + `LongTermDebtCurrent` pair, never both. Exclude leases. Finance and operating leases separately sum present current/noncurrent components. Absent components neither make a partial sum unknown nor become assumed-zero facts. Even one valid component yields `derived` / `Calculated`. Only no present components yields null/unknown with `No XBRL value among: <tags>`. A present selected component with incompatible unit/period makes the entire sum unknown, with an explanation. Notes enumerate used component values and absent components; debt alternative exclusions are separate from actual absences. Never combine unrelated filings to complete a sum. |
| D-114 | **Future analyst protection is company + period + line_item.** A new fiscal period ingests normally. A protected-key SEC import must retain the incoming sourced SEC fact as non-current, display `SEC value changed since correction` on Facts and the securities list when changed, and provide an audited `Accept SEC value` action promoting that stored SEC fact. These are retained continuation requirements, not services or UI authorized at this checkpoint. |
| D-115 | **Mandatory stop after SEC client, genuine fixtures and pure annual mapping.** Deliver the per-fixture mapping report for founder review. Do not build persistence/import services, migrations, live imports, analyst actions, admin screens, jobs or other downstream Step 7 functionality until the founder explicitly gives the go-ahead. Completing or merging the mapping checkpoint does not authorize continuation. Do not automatically create or start a continuation task. The full later specification remains in `.local/tasks/step-seven-sourced-financial-data.md`. |
| D-116 | **Debt completeness overrides D-113 quality.** If the selected filing has neither `LongTermDebt` nor `LongTermDebtNoncurrent`, retain the present-component sum but store it as `estimated` / `Estimated`, with `No long-term debt tag found; total may be incomplete — analyst to confirm`. No components still means unknown; incompatible selected components still mean unknown. Zero is present. JPM's combined debt-and-lease tag remains excluded under D-44; debt maturity schedules are analyst-reconciliation candidates, not automatic carrying-value substitutes. |
| D-117 | **Lease totals precede component pairs.** Prefer `OperatingLeaseLiability` and `FinanceLeaseLiability`, each replacing its current/noncurrent pair without double counting. A compatible direct total is reported/Verified under D-05; fallback arithmetic remains derived/Calculated. Bump mapping to `calc-2026.10.3`, retaining engine support for historical versions. |
| D-118 | **Founder go-ahead for the remainder of Step 7.** The D-115 hold is released for implementation and disposable local verification, not live migrations, seeds or imports. Preserve D-112's empty universe and D-114's company + period + line_item correction protection. The SEC limiter stays process-local and ingestion is operated one at a time; no distributed limiter or fleet-wide guarantee is added. |
| D-119 | **Step 8 persists and replays the engine, with a fail-closed live bulk gate.** New runs use the SEC mapping's `calc-2026.10.3`, not the historical engine default. The caller supplies UTC `asOf`; the service owns no clock. D-23's comparison is against the latest security/version run; identical hashes add no run, children or run audit. Store all D-42 structured reasons and D-43 canonical evidence, including `missing` criterion states in the existing enum. Verify the stored hash and replay the embedded inputs without consulting current facts or rules. Outside local tests, bulk screening creates no job/run/audit when no non-example production-enabled version exists and returns exactly “No production methodology to screen with”. Once one exists, use the non-example editorial default plus all non-example production-enabled versions, deduplicated. Demo/example-origin versions never screen live securities, regardless of preview/live site mode. Example fixtures are allowed only in local integration tests, whose connection guard restricts tests to loopback PostgreSQL. Manual ingest/screen and workspace scripts drain the same resumable batches; Phase 0 adds no scheduler or distributed guarantee. No live migration or import is authorized. |
| D-120 | **Step 9 public stock evidence and founder-approved copy-register exception.** Stock routes use on-demand classic ISR (`900`, empty static params, no cookies/headers/build-time DB) and only explicit `dbPublic` projections/RLS. The editorial default comes from `public_settings`; absent runs are never inferred. “What we know” uses immutable criterion values and source IDs, separately from current Fundamentals. A source has no independent filed-date column: use the selected period's reported date only for its linked source, otherwise mark unavailable. No public hash-payload grant is added. The reusable register applies §10.4/§4.6 hard bans and warns for brand-metaphor terms; the founder approved exempting only exact mandatory short/full disclaimer strings (including approved bilingual/fallback text), never arbitrary negative sentences. No new Arabic forbidden-word list or translation is invented. AI generation remains deferred; the named slot renders only an existing object, accepts only passed English narrative and keeps Arabic structured-only. The explicit `db:seed:demo` command extends D-119 only for fabricated demo issuers: `demo-seed` may screen examples outside tests only when security, company, methodology and version are all demo and mode is not live. The command rejects invalid/live mode before connecting, requires the EX-A development default without changing it, and refuses slug collisions. No live real-security example screening or bulk-gate exception is introduced. Agent verification/seeding is disposable loopback only; no Supabase migration or seed is authorized. |


## Founder-approved public search protection

| ID | Decision |
| --- | --- |
| D-129 | **Public search edge policy, approved 16 October 2026.** Limit search requests to 30 per IP per 60 seconds, shared across Arabic and English, with a 60-second HTTP 429 block. Approved copy: AR `تجاوزت الحد المسموح من الطلبات، حاول مجددا لاحقا`; EN `You have exceeded the request limit. Please try again later.` One Cloudflare rate-limit rule presents both messages so locale changes do not provide separate counters. Count search-path requests, including GET/HEAD, RSC/prefetch, empty/invalid queries and redirect aliases, without cookie/header-based exemptions. Cloudflare is **not ready**: prepare disabled edge templates and disposable/local verification only. No plan purchase, domain change, production rule activation, publication or new search API is authorized. Cloudflare's required colo-scoped counters and delayed enforcement are documented limitations, not a strict global database-query quota. Keep public rendering cookie/header-free and preserve sibling ISR (D-20/D-22/D-51). Activation prerequisites and checks are in `docs/PUBLIC_SEARCH_PROTECTION.md`. |

## Founder-approved public UI labels

| ID | Decision |
| --- | --- |
| D-130 | **Founder approval of the public UI label batch.** Apply every row of `docs/PUBLIC_UI_LABEL_REVIEW.md` exactly as drafted except its explicitly listed founder amendments, recorded before runtime application. Missing inputs use `غير متوفرة`; regulatory filings `إفصاح تنظيمي`; absolute scale `بالقيمة الكاملة`; interest-bearing debt/investments `الديون بفوائد` / `الاستثمارات بفوائد`; prohibited income `الإيرادات غير المباحة`, avoiding `الدخل` reserved for net income. Use `مُعدّل` for adapted, `مُعدّل دون ترخيص` for unlicensed adapted, and `رسمي أو مُعدّل` for both existing officialOrAdapted labels. Passing-stock empty reasons use `اجتاز السهم جميع المعايير المسجلة. لم تُسجّل أسباب إضافية.` Apply all six outstanding batch-2 corrections enumerated in the amendment table, preserving identifier isolation for JSON. Reuse existing approved labels where semantically identical; unknown future labels remain approval-gated. Preserve original batch-2 drafts and record these overrides separately. This approves UI wording only, not legal text, screening templates, methodology evidence, engine decisions, production enablement, migration or deployment. |
| D-131 | **Founder approval of the supplemental public UI labels.** The founder approved all 23 supplemental rows in `docs/PUBLIC_UI_LABEL_REVIEW.md` exactly as written: four fundamental/input keys (`ebitda`, `prior_year_revenue`, `prior_year_net_income`, `business_segments`) and all nineteen activity categories. Record this approval before replacing the marked English fallbacks. The supplemental table is the exact approved wording record. This approves display labels only, not an issuer classification, screening rule, threshold, legal text, methodology, live data operation, deployment, or any other pending Arabic copy. |


## SEC launch mapping evidence follow-up

The sourced investigation in [SEC_LAUNCH_FINDINGS.md](SEC_LAUNCH_FINDINGS.md)
and [SEC_LAUNCH_MAPPING.md](SEC_LAUNCH_MAPPING.md) narrows the earlier D-124
single-concept policy: explicitly ordered, verified combined interest/dividend
and broader other-income proxies may be retained only as **estimated/Estimated**,
with their source scope and the incomplete-gross-income warning. This is not
approval of complete prohibited income, a new screening rule or a zero fallback.

Carrying-value notes can replace overlapping debt components, but cannot
establish D-116 completeness in place of `LongTermDebt` or
`LongTermDebtNoncurrent`. Additional ORCL/JNJ overlaps are supported by actual
filing tables and confined to those verified filings, not inferred universally
from concept names. Lease inclusion, incompatible selected-component rejection,
and the literal D-116 warning are unchanged.

SEC calculation provenance/current screening default is `calc-2026.10.6`;
`.1`–`.5` historical replay, `engine-1.0.2` semantics and the independent
`calc-2026.10.5` market-value derivation are unchanged. This local investigation
does not authorize Supabase access, a live launch rerun or production approval.
