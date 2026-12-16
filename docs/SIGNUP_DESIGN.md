# Sign-Up Methods Design (Google, Email OTP, Phone SMS OTP)

**Status:** Design only (pending founder review). No code, no migrations, no provider keys, and no Supabase changes are included in this document.
**Decisions:** D-225 to D-229 in [DECISIONS.md](DECISIONS.md) (extending D-35, D-45 to D-52, D-76, D-152, D-165, D-166, and D-214).
**Next migration number:** `0027` (not written yet; reserved for S1 once this design is approved).

---

## 1. Scope and Founder Decisions Already Made

1. **Sign-in methods:** Existing Google OAuth sign-in stays unchanged. Add passwordless email one-time code (OTP) and passwordless phone one-time code (SMS OTP). No passwords anywhere.
2. **Collected at sign-up:** A required display name and a verified email address or verified phone number. Birthdate is **not** collected, because nothing in the product needs it. A single "I am 18 or older" confirmation is designed behind an OFF-by-default flag and shown only if the founder asks for it later.
3. **Phone sign-in gate:** Phone (SMS) sign-in ships behind a feature flag that is **OFF by default** until an SMS provider and a monthly SMS budget are chosen.
4. **Roles and privileged MFA:** Every user who signs up through Google, email OTP, or phone OTP receives `role = user` only. Existing admin and editor promotion (`user` -> `editor` / `admin`) and mandatory AAL2 + verified TOTP MFA (D-47, D-48) are unchanged.
5. **Legal and privacy-policy text:** Deferred. Section 8 lists the exact policy statements the new data and channels require for legal review (O-6, O-7); no legal or policy prose is written here.

Public pages remain cookie-free, header-free, and ISR-cacheable (D-20, D-22, D-51). Only `/auth/*`, `/account*`, and `/admin*` (in both locales) run server-side session handling, remain `noindex`, and carry private `no-store` headers.

---

## 2. User Flows (Arabic RTL and English LTR)

One unified screen (`/auth/sign-in` for Arabic, `/en/auth/sign-in` for English) handles both sign-up and sign-in (D-46, D-165). No separate "Register" vs. "Log in" tab is needed because passwordless verification creates an account if none exists and signs in if one does.

All layouts start at `375x812` in Arabic (RTL), use logical CSS properties only (`ms-`, `me-`, `ps-`, `pe-`, `text-start`, `text-end`), and wrap email addresses, phone numbers, and OTP digits in LTR bidi isolation (`<bdi dir="ltr">`) with Western digits in IBM Plex Mono.

### 2.1 Sign-in screen entry (Step 1)

- Single centred card (D-165) containing:
  1. Screen title and existing value statement.
  2. Primary button: **Continue with Google** (unchanged OAuth redirect flow).
  3. Divider ("or") and compact method input:
     - **When phone flag is OFF (S1 default):** Single email input (`type="email"`, `inputMode="email"`, `autoComplete="email"`, `dir="ltr"`) and one primary submit button (**Send code**). No channel switcher is shown while phone is disabled.
     - **When phone flag is ON (S2):** Two-option segmented toggle (**Email** / **Phone**), defaulting to Email (or Phone if the founder prefers; see Open Question 1). Selecting Phone shows an E.164 phone input (`type="tel"`, `inputMode="tel"`, `autoComplete="tel"`, `dir="ltr"`) with a country-code selector defaulting to Saudi Arabia (`+966`) and editable for other countries.
  4. Invisible or managed bot-protection widget attached to the code-request form submission (never blocking Google OAuth, never loaded on public ISR pages).
  5. Existing consent line below the buttons ("By continuing, you agree to the Terms of Use and Privacy Policy.") with links to `/terms` and `/privacy` (D-49, D-165).

### 2.2 Code entry (Step 2 — Email OTP and Phone OTP)

- Submitting an email or phone number posts to the server-side code-request endpoint (same-origin POST, bot token verified, rate limits and SMS cap checked) and transitions the same card to the code-entry state:
  1. Neutral, non-enumerating status message confirming a code was sent if the address or number is eligible, displaying the masked or entered destination in `<bdi dir="ltr">` with a **"Use a different email / phone"** link to return to Step 1.
  2. Single 6-digit code input (`type="text"`, `inputMode="numeric"`, `pattern="[0-9]*"`, `autoComplete="one-time-code"`, `maxLength={6}`, `dir="ltr"`, tabular Western digits; accepts pasted codes with spaces/hyphens stripped and converts Eastern Arabic-Indic digits `U+0660`–`U+0669` to ASCII `0-9` on input before validation).
  3. Primary button: **Verify and continue**.
  4. Secondary action: **Resend code**, disabled during the cooldown window (proposed: 60 seconds) with a live countdown in Western digits.

### 2.3 Profile completion (Step 3 — New users or missing name only)

- **Returning users** who already have a non-empty `full_name` and current policy consent skip Step 3 completely and redirect immediately to their safe `next` destination (or locale home `/`).
- **New users** (and any existing Google user whose `full_name` is empty) land on a single-card completion step (`/auth/complete-profile`) before reaching `/account` or `next`:
  1. **Name** input (required, trimmed non-empty string, `autoComplete="name"`, reasonable length bounds such as 2–100 characters). Pre-filled if Google supplied a name (in which case Google users with current consent skip this step altogether).
  2. **Optional 18+ confirmation** (rendered **only** if the founder later enables the `require_age_confirmation` flag): one unchecked checkbox ("I am 18 or older"). No birthdate field is ever rendered.
  3. Primary button: **Continue**. Submitting records `full_name`, records `terms_version` / `privacy_version` / `accepted_at` (if not already recorded via the sign-in consent cookie), records `age_confirmed_at` (only if the flag is on), writes ID-only audit events, and redirects to `next`.
- Existing users with outdated policy versions continue to use the unchanged `/auth/consent` re-consent screen (D-49).

### 2.4 Account page updates (`/account`)

- Profile definition list adds a **Phone** row (shown in `<bdi dir="ltr">`, or "Not provided" when null) alongside **Name** and **Email**.
- **Sign-in methods** replaces the hardcoded "Google" text with the user's actual linked verified methods (e.g., Google, Email code, Phone code) and provides explicit authenticated linking actions (Section 4).
- Name can be updated from `/account` using the same validation rules (optional small edit control in S1, keeping one primary action per section).

### 2.5 Flow comparison (steps to reach the app)

| Scenario | Steps | Fields typed |
| --- | --- | --- |
| Returning Google user | 1 (tap Google) | 0 |
| New Google user (Google provides name) | 1 (tap Google) | 0 |
| Returning Email OTP user | 2 (enter email -> enter 6-digit code) | 2 |
| New Email OTP user | 3 (enter email -> enter 6-digit code -> enter name) | 3 |
| Returning Phone OTP user (flag ON) | 2 (enter phone -> enter 6-digit code) | 2 |
| New Phone OTP user (flag ON) | 3 (enter phone -> enter 6-digit code -> enter name) | 3 |

---

## 3. Account Data (Prose Specification — No SQL)

All application tables remain in schema `app` with RLS enabled and no PostgREST exposure (D-15). Public pages read nothing from account tables; only `dbApp` (`suhail_app`) accesses them.

### 3.1 What stays exclusively in Supabase Auth (`auth` schema)

Supabase Auth remains the source of truth for credentials, session tokens, provider identities, and MFA factors:

- **`auth.users`:** canonical user UUID, OAuth provider metadata, verified email (`email`, `email_confirmed_at`), verified phone (`phone`, `phone_confirmed_at`), and OTP verification state managed by Supabase Auth.
- **`auth.identities`:** linked provider records (`google`, `email`, `phone`) and provider-scoped subject identifiers.
- **`auth.mfa_factors`:** TOTP factors for promoted `admin` and `editor` accounts (unchanged, D-47).
- **Never copied into `app.*`:** OAuth access/refresh tokens, raw OTP codes, OTP verification hashes, TOTP secrets, or session JWTs.

### 3.2 What is stored in `app.users` (existing table + minimal additions)

The existing `app.users` table already carries `id` (Supabase `auth.users.id`), nullable `email`, nullable `phone`, `full_name`, `role` (default `user`), `locale_pref`, `terms_version`, `privacy_version`, `accepted_at`, `last_sign_in_at`, and standard base timestamps (D-35, D-52).

Planned column usage and additions (target migration `0027` in S1):

- **`full_name` (existing, required text):** trimmed user-supplied display name (or Google-supplied name). Empty string is no longer treated as a completed profile; any authenticated user with a blank `full_name` is routed through the profile-completion step before accessing `/account`.
- **`email` (existing, nullable text):** normalized lowercase email address, written or updated **only** when Supabase Auth confirms `email_confirmed_at` is set. Remains null for phone-only users.
- **`phone` (existing, nullable text):** normalized E.164 phone number (for example `+9665XXXXXXXX`), written or updated **only** when Supabase Auth confirms `phone_confirmed_at` is set. Remains null for Google-only or email-only users.
- **`email_verified_at` (new, nullable timestamp with time zone):** mirrors the verified confirmation timestamp from Supabase Auth when `email` is populated; null if no verified email is linked.
- **`phone_verified_at` (new, nullable timestamp with time zone):** mirrors the verified confirmation timestamp from Supabase Auth when `phone` is populated; null if no verified phone is linked.
- **`age_confirmed_at` (new, nullable timestamp with time zone):** timestamp recorded only when the founder enables the optional "I am 18 or older" confirmation flag and the user confirms it. Null while that flag is off. No birthdate column is ever added.

### 3.3 New auxiliary tables (prose only, planned across S1/S2)

- **OTP rate-limit and attempt counter table (S1, migration `0027`):** stores a keyed one-way hash (HMAC-SHA256 using a server-only secret pepper) of the target scope (`email:<normalized>`, `phone:<e164>`, or `ip:<client-ip>`), the window bucket start timestamp, request count in window, last request timestamp (for resend cooldown), and failed verification count / temporary lock expiry. Stores **no raw email address, no raw phone number, and no raw IP address**, so abuse counters cannot leak PII and survive Autoscale container restarts. Rows expire and are pruned on a short rolling retention window (proposed: 7 days).
- **Auth method settings singleton table (S1/S2):** a single-row configuration table holding the `phone_signin_enabled` boolean (default `false`), `require_age_confirmation` boolean (default `false`), `sms_monthly_cap` integer (default `0`, fail-closed until configured), `sms_alert_threshold_pct` integer (default `80`), `sms_provider_name` text (nullable until chosen), and metadata recording who last changed settings and when (`updated_by`, `updated_at`). Writable only by `admin` with AAL2 inside a role-locked transaction with an atomic audit event.
- **Monthly SMS usage table (S2):** one row per UTC calendar month (`YYYY-MM`) tracking `sent_count`, `cap_snapshot`, `alert_80_sent_at` (nullable timestamp, acts as an idempotent latch so the 80% warning fires once per month), and `cap_reached_disabled_at` (nullable timestamp, recorded when hitting 100% automatically disables phone sign-in). Mirrors the atomic monthly reservation/budget pattern established in D-216/D-217.

---

## 4. Account Linking

**Core invariant:** Never merge accounts silently on an unverified match. Never reveal whether another account exists during sign-in or linking.

### 4.1 Linking matrix

| Existing account | User attempts | Result |
| --- | --- | --- |
| Google (`a@example.com`, verified) | Email OTP (`a@example.com`) | **Linked to same account** only after OTP verification succeeds and Google's email was marked verified. Both prove verified control of the exact same email. |
| Email OTP (`a@example.com`, verified) | Google (`a@example.com`, verified by Google) | **Linked to same account** only when Google asserts `email_verified = true` for the exact normalized email. If Google returns an unverified email, refuse automatic linking. |
| Google or Email (`a@example.com`) | Phone OTP (`+9665...`) while **signed out** | **Separate account.** An email address and a phone number have no shared verified identifier, so the system must not guess or merge. |
| Phone-only (`+9665...`) | Google or Email OTP while **signed out** | **Separate account.** Same rule: no shared verified identifier. |
| Signed-in user (any method) | Links a new Email, Phone, or Google identity from `/account` | **Explicit authenticated link:** requires verifying the new channel (OTP verification or OAuth callback while already signed in), then attaches the identity to the current `auth.users.id`, syncs the verified contact column on `app.users`, and writes an `auth_identity_linked` audit event. |
| Signed-in user | Tries to link an email or phone already attached to a **different** `auth.users.id` | **Refused without merging.** Return a generic error ("This sign-in method could not be linked to your account.") without confirming another account owns it. Never auto-merge two existing accounts. |

### 4.2 Privileges and MFA under linking

- Linking or signing in with an additional method never modifies `app.users.role`.
- If a promoted `admin` or `editor` links a second sign-in method, entering `/admin` still requires AAL2 + verified TOTP (D-47). Email or SMS OTP is never a substitute for TOTP MFA on privileged routes.
- When syncing `app.users` on sign-in, `registerIdentity` must never overwrite an existing non-empty `full_name` with an empty string from a provider that omits name.

---

## 5. Abuse and Cost Controls

### 5.1 Rate limits (proposed starting values for founder confirmation)

All limits are enforced server-side against the database-backed hashed-key counter table (so they hold across Autoscale instances) before calling any email or SMS provider:

| Scope | Email OTP (proposed) | Phone SMS OTP (proposed) |
| --- | --- | --- |
| Resend cooldown per destination | 60 seconds | 60 seconds |
| Max requests per destination per hour | 5 | 3 |
| Max requests per destination per 24 hours | 15 | 6 |
| Max requests per IP per 15 minutes | 10 | 5 |
| Max requests per IP per 24 hours | 40 | 15 |

Rate-limit rejections return HTTP `429` with a generic retry message. Per-destination limits must not be distinguishable from generic throttling in a way that confirms whether an account already exists.

### 5.2 Bot protection on the code-request step

- Every email or phone code request requires a valid server-verified bot-challenge token before any rate-limit budget is spent on a provider call.
- **Recommended mechanism:** Cloudflare Turnstile (managed/invisible mode), aligning with the planned Cloudflare edge layer (D-129).
- **Isolation:** Turnstile scripts and `connect-src`/`frame-src` CSP allowances are scoped **strictly** to private `/auth/*` routes so public ISR pages remain script-free and cookie-free.
- **Fail-closed:** Missing, expired, replayed, or unverifiable bot tokens are rejected before calling the email or SMS provider. In CI/tests, a test-only verifier accepts a deterministic test token and never calls Cloudflare's network endpoint.

### 5.3 Monthly SMS budget cap and 80% alert

- Before every SMS dispatch, the server executes an atomic database transaction against the current UTC month's SMS usage row and the auth method settings singleton:
  1. Confirm `phone_signin_enabled = true` and `sms_monthly_cap > 0`. If false or zero, refuse immediately without calling the SMS provider.
  2. Atomically increment `sent_count` only if `sent_count < sms_monthly_cap`.
  3. **At 80% threshold** (`sent_count * 100 >= sms_monthly_cap * 80` and `alert_80_sent_at IS NULL`): stamp `alert_80_sent_at`, write an `sms_budget_threshold_reached` audit event (level: `warning_80`), and dispatch a single founder/admin alert (email or configured alert channel).
  4. **At 100% cap** (`sent_count >= sms_monthly_cap`): stamp `cap_reached_disabled_at`, automatically flip `phone_signin_enabled = false`, write an `sms_budget_threshold_reached` audit event (level: `cap_100_disabled`), and send a founder/admin notification.
- Subsequent phone code requests fail closed with a clear temporary-unavailability message while directing the user to Google or Email sign-in. Re-enabling phone sign-in requires an explicit admin action (AAL2) raising the cap or waiting for the next UTC month and re-enabling the flag.

### 5.4 Non-enumeration guarantee

- Submitting any syntactically valid email address or phone number on Step 1 returns the **exact same HTTP `200` status and identical UI copy** whether the account already exists, is brand new, or has previously been deleted.
- Failed verification on Step 2 returns the same generic invalid/expired code error regardless of whether a challenge existed for that destination.
- Internal logs and audit events never print raw email addresses, phone numbers, or OTP codes.

---

## 6. Code Security and Audit Events

### 6.1 OTP security parameters

- **Format:** 6 numeric ASCII digits (`000000`–`999999`), generated with a cryptographically secure random generator (managed by Supabase Auth OTP generation or equivalent CSPRNG).
- **Expiry:** 10 minutes for email OTP; 5 minutes for SMS OTP (configured to match Supabase Auth OTP expiry settings; exact values confirmable by founder).
- **Attempt limits:** Maximum **5** failed verification attempts per issued code. On the 5th failure, the active code is immediately invalidated and the user must request a new code (subject to rate limits).
- **Single use:** A code is invalidated immediately upon successful verification. Requesting a new code invalidates any previously unconsumed code for the same destination.
- **No plaintext logging or storage:** OTP values never appear in application logs, error payloads, URLs, or `app.*` database tables.

### 6.2 Audit events added to `audit()` / `audit_event_type`

Existing user/auth values in `src/db/schema/accounts.ts`:
`user_registered`, `user_role_change`, `user_mfa_reset`, `user_account_deleted`, `consent_recorded`.

Proposed new `audit_event_type` enum values (added in migrations `0027` / `0028`), preserving D-76's strict rule that end-user audit rows store `user_id` or non-PII metadata only and **never** raw email, phone number, IP address, or OTP code:

| New `audit_event_type` | Actor | `entity_name` / `entity_id` | Non-PII `details` recorded |
| --- | --- | --- | --- |
| `auth_otp_requested` | `null` | `auth_otp` / channel (`email` or `sms`) | `channel`, `outcome` (`dispatched`, `throttled`, `bot_blocked`, `flag_disabled`, `cap_blocked`), `destination_hash_prefix` (optional 8-char HMAC prefix for abuse correlation only, never raw contact) |
| `auth_otp_verified` | `null` | `users` / `<user_id>` | `channel` (`email` or `sms`), `is_new_user` boolean |
| `auth_otp_failed` | `null` | `auth_otp` / channel (`email` or `sms`) | `channel`, `reason` (`invalid`, `expired`, `max_attempts`) |
| `auth_identity_linked` | `null` | `users` / `<user_id>` | `channel` (`google`, `email`, `phone`) |
| `auth_method_setting_change` | admin (AAL2) | `auth_settings` / `singleton` | Complete before/after snapshot of `phone_signin_enabled`, `sms_monthly_cap`, `sms_alert_threshold_pct`, `require_age_confirmation` |
| `sms_budget_threshold_reached` | `null` | `sms_usage` / `YYYY-MM` | `level` (`warning_80` or `cap_100_disabled`), `sent_count`, `sms_monthly_cap` |

---

## 7. SMS Provider Options for Saudi Numbers

Suhail integrates SMS through Supabase Auth's **Send SMS Hook** (a signed HTTPS endpoint on our app, as outlined in D-52) behind a narrow `SmsOtpProvider` interface so the provider can be swapped without changing auth flows.

> **Important:** Per design rules, all provider claims that have not been directly verified against current vendor contracts or live Saudi CITC/CST portals are marked **`UNVERIFIED`**. No pricing, SLA, or regulatory timeline is invented here.

| Option | Category | Potential advantages | Key constraints and unknowns |
| --- | --- | --- | --- |
| **Unifonic** | Local / regional (Saudi-focused) | Widely used for Saudi transactional SMS and CITC/CST sender registration (`UNVERIFIED`: current onboarding workflow, contract minimums, and pricing). | Requires formal sender ID registration and business entity documents (`UNVERIFIED`: whether a Cairo-based operator with pending company registration per D-140 can register a Saudi sender ID before Saudi/Egyptian CR completion). |
| **Taqnyat** | Local (Saudi) | Saudi-based provider oriented around local telecom routing and CST compliance (`UNVERIFIED`: API details, delivery rates, and pricing). | Same Saudi sender ID and commercial registration questions (`UNVERIFIED`: whether a non-Saudi entity or pre-registration founder can onboard). |
| **Twilio** | Global | Mature REST API, straightforward Supabase Send SMS Hook compatibility, global coverage beyond `+966` (`UNVERIFIED`: current per-SMS Saudi pricing and Saudi alphanumeric sender ID pre-registration requirements). | Saudi carriers filter unregistered international A2P SMS heavily (`UNVERIFIED`: current Saudi CST sender ID pre-registration lead time, documentation, and deliverability without local registration). |
| **Bird (MessageBird) / AWS SNS** | Global | Global routing and programmatic APIs (`UNVERIFIED`: Saudi sender registration workflow, pricing, and delivery reliability to STC/Mobily/Zain). | Same Saudi CST sender ID registration and filtering requirements (`UNVERIFIED`). |

### Saudi sender registration checklist (all items `UNVERIFIED` until confirmed with chosen provider)

1. **CST (formerly CITC) Sender ID registration:** Sending transactional OTP SMS to Saudi numbers (`+966`) generally requires an approved alphanumeric sender ID (e.g., `Suhail`) registered for transactional/OTP traffic; unregistered senders risk carrier blocking (`UNVERIFIED`).
2. **Business entity / CR requirement:** Registration typically requires Commercial Registration (CR) or equivalent legal entity documentation matching the sender name (`UNVERIFIED` — directly intersects with D-140's note that company registration is currently pending).
3. **Data residency and sub-processor terms:** Where the SMS provider stores message logs and phone numbers, and for how long (`UNVERIFIED` — needed for O-6/O-7 Privacy Policy disclosure).
4. **Relationship to D-52 (WhatsApp):** D-52 previously anticipated WhatsApp Business as the preferred phone OTP channel with SMS fallback. The founder's current decision specifies SMS OTP first behind an OFF flag; whether WhatsApp remains a future second channel or is replaced by SMS is recorded in Open Question 3.

---

## 8. Legal and Privacy-Policy Requirements (Deferred — No Policy Text Written)

Legal and privacy-policy prose is **not** written in this design. Before S1 (email OTP + name) and before S2 (phone OTP flag turned ON), the following policy statements must be reviewed by the lawyer under O-6 and O-7 (`docs/LEGAL_REVIEW_QUESTIONS.md`) and version-bumped in `src/lib/auth/policies.ts` (triggering D-49 re-consent):

1. **Expanded personal data inventory:**
   - Required display name (`full_name`) collected directly at sign-up (previously sourced only from Google).
   - Verified email address collected directly for email OTP sign-in.
   - Verified mobile phone number (E.164) collected for SMS OTP sign-in (before S2 flag is enabled).
   - Optional 18+ confirmation timestamp (`age_confirmed_at`), if and only if the founder later enables that confirmation (confirming that birthdate is not collected).
2. **New sub-processors and cross-border transfers:**
   - Transactional email provider used to deliver email OTP codes (vendor name, processing region, retention of delivery logs).
   - SMS provider chosen under O-8 (vendor name, processing region, telecom relay path, retention of message/phone logs).
   - Bot-protection provider on `/auth/*` (e.g., Cloudflare Turnstile: IP address and browser telemetry processed solely for abuse prevention).
3. **Purposes and legal bases (Saudi PDPL):**
   - Authentication and account access (email/phone OTP).
   - Fraud, bot, and cost-abuse prevention (keyed-hash rate limiting, bot challenge, monthly SMS cap).
4. **Retention and post-deletion handling:**
   - Confirmation that deleting an account deletes name, email, phone, consent metadata, and `auth.users`, while retaining ID-only `audit_event` records (D-50, D-76) and short-lived non-reversible keyed-hash rate-limit buckets until automatic TTL expiry.
   - Provider-side delivery log retention period for email and SMS providers.
5. **Minimum age (18+):**
   - Lawyer confirmation (LEGAL_REVIEW_QUESTIONS #7) on whether the Terms statement alone suffices or whether the optional "I am 18 or older" confirmation flag should be enabled at sign-up.
6. **Account separation / non-merging:**
   - Clear disclosure that signing in with a phone number while signed out does not automatically merge with an existing email/Google account unless explicitly linked from Account settings.

---

## 9. Account Deletion and Data Export for New Fields

### 9.1 Self-service account deletion (extending D-50 and D-76)

The existing `app.delete_own_account(uuid)` flow (`drizzle/0004_account_security.sql`) already locks the role, refuses deletion for `admin`/`editor` until demoted, deletes `auth.users`, deletes `app.users`, and inserts an ID-only `user_account_deleted` audit event.

With the new fields:
- Deleting `auth.users` removes all linked `auth.identities` (Google, email, phone), any pending OTP state, and active sessions.
- Deleting `app.users` permanently removes `full_name`, `email`, `phone`, `email_verified_at`, `phone_verified_at`, `age_confirmed_at`, `locale_pref`, and consent versions, and cascades user-owned `stock_requests` (D-152).
- Append-only `audit_event` rows remain immutable with `user_id` only and zero email, phone, name, or IP PII (D-76).
- Rate-limit rows store only short-TTL keyed hashes (no user ID and no raw email/phone) and expire automatically; no raw contact data remains in `app.*`.

### 9.2 Data export for the new fields

To support PDPL data-subject access/export requests (currently targeted at 30 days in `docs/LEGAL_REVIEW_QUESTIONS.md`, or an optional future self-service JSON download on `/account`):

- **Included in an account export:** `user_id`, `full_name`, verified `email`, verified `phone`, `email_verified_at`, `phone_verified_at`, linked sign-in method types (`google`, `email`, `phone`), `locale_pref`, `terms_version`, `privacy_version`, `accepted_at`, `age_confirmed_at` (if recorded), `last_sign_in_at`, `created_at`, and the user's own `stock_requests`.
- **Excluded from export:** OTP codes or hashes, internal keyed-hash rate-limit buckets, bot-challenge tokens, system audit internals, and any other user's data.

---

## 10. Arabic Wording Inventory

Every new UI string required by S1, S2, and S3 is listed below with its English fallback. **No Arabic text is written here**; every row is marked `PENDING HUMAN-AUTHORED ARABIC` and must enter the human Arabic review workflow (`pnpm ar-review:list`) before any Arabic UI copy is approved.

### 10.1 Sign-in and sign-up screens (S1 & S2)

| Key | English fallback | Arabic status |
| --- | --- | --- |
| `auth.divider.or` | Or | PENDING HUMAN-AUTHORED ARABIC |
| `auth.method.email` | Email | PENDING HUMAN-AUTHORED ARABIC |
| `auth.method.phone` | Phone | PENDING HUMAN-AUTHORED ARABIC |
| `auth.email.label` | Email address | PENDING HUMAN-AUTHORED ARABIC |
| `auth.email.placeholder` | name@example.com | PENDING HUMAN-AUTHORED ARABIC |
| `auth.phone.label` | Mobile number | PENDING HUMAN-AUTHORED ARABIC |
| `auth.phone.countryLabel` | Country code | PENDING HUMAN-AUTHORED ARABIC |
| `auth.otp.send` | Send code | PENDING HUMAN-AUTHORED ARABIC |
| `auth.otp.sending` | Sending code... | PENDING HUMAN-AUTHORED ARABIC |
| `auth.otp.sentNotice` | If this address or number can receive a code, we sent a 6-digit code to {destination}. | PENDING HUMAN-AUTHORED ARABIC |
| `auth.otp.codeLabel` | 6-digit code | PENDING HUMAN-AUTHORED ARABIC |
| `auth.otp.verify` | Verify and continue | PENDING HUMAN-AUTHORED ARABIC |
| `auth.otp.verifying` | Verifying... | PENDING HUMAN-AUTHORED ARABIC |
| `auth.otp.resend` | Resend code | PENDING HUMAN-AUTHORED ARABIC |
| `auth.otp.resendCountdown` | Resend code in {seconds}s | PENDING HUMAN-AUTHORED ARABIC |
| `auth.otp.changeDestination` | Use a different email or phone | PENDING HUMAN-AUTHORED ARABIC |
| `auth.otp.invalidOrExpired` | That code is invalid or expired. Try again or request a new code. | PENDING HUMAN-AUTHORED ARABIC |
| `auth.otp.tooManyRequests` | Too many code requests. Wait a moment and try again. | PENDING HUMAN-AUTHORED ARABIC |
| `auth.otp.botCheckFailed` | Verification check could not be completed. Please try again. | PENDING HUMAN-AUTHORED ARABIC |
| `auth.phone.unavailable` | Phone sign-in is temporarily unavailable. Continue with Google or email instead. | PENDING HUMAN-AUTHORED ARABIC |

### 10.2 Profile completion screen (S1)

| Key | English fallback | Arabic status |
| --- | --- | --- |
| `auth.profile.title` | Complete your account | PENDING HUMAN-AUTHORED ARABIC |
| `auth.profile.subtitle` | Add your name to finish setting up your account. | PENDING HUMAN-AUTHORED ARABIC |
| `auth.profile.nameLabel` | Your name | PENDING HUMAN-AUTHORED ARABIC |
| `auth.profile.nameRequired` | Enter your name to continue. | PENDING HUMAN-AUTHORED ARABIC |
| `auth.profile.ageConfirm` | I am 18 or older | PENDING HUMAN-AUTHORED ARABIC |
| `auth.profile.ageRequired` | Confirm that you are 18 or older to continue. | PENDING HUMAN-AUTHORED ARABIC |
| `auth.profile.submit` | Continue | PENDING HUMAN-AUTHORED ARABIC |

### 10.3 Account screen additions (S1 & S2)

| Key | English fallback | Arabic status |
| --- | --- | --- |
| `account.phone` | Phone | PENDING HUMAN-AUTHORED ARABIC |
| `account.methods.title` | Sign-in methods | PENDING HUMAN-AUTHORED ARABIC |
| `account.methods.emailCode` | Email code | PENDING HUMAN-AUTHORED ARABIC |
| `account.methods.phoneCode` | Phone code (SMS) | PENDING HUMAN-AUTHORED ARABIC |
| `account.methods.linkEmail` | Link email | PENDING HUMAN-AUTHORED ARABIC |
| `account.methods.linkPhone` | Link phone | PENDING HUMAN-AUTHORED ARABIC |
| `account.methods.linkGoogle` | Link Google | PENDING HUMAN-AUTHORED ARABIC |
| `account.methods.linkFailed` | This sign-in method could not be linked to your account. | PENDING HUMAN-AUTHORED ARABIC |
| `account.methods.linked` | Sign-in method linked. | PENDING HUMAN-AUTHORED ARABIC |

### 10.4 Admin abuse and SMS budget dashboard (S3)

| Key | English fallback | Arabic status |
| --- | --- | --- |
| `admin.auth.title` | Sign-in methods and abuse | PENDING HUMAN-AUTHORED ARABIC |
| `admin.auth.phoneFlag` | Phone sign-in (SMS) | PENDING HUMAN-AUTHORED ARABIC |
| `admin.auth.ageFlag` | Require 18+ confirmation at sign-up | PENDING HUMAN-AUTHORED ARABIC |
| `admin.auth.smsBudget` | Monthly SMS cap | PENDING HUMAN-AUTHORED ARABIC |
| `admin.auth.smsUsage` | SMS sent this month | PENDING HUMAN-AUTHORED ARABIC |
| `admin.auth.alertThreshold` | Alert threshold (80%) | PENDING HUMAN-AUTHORED ARABIC |
| `admin.auth.rateLimitHits` | Rate-limited requests | PENDING HUMAN-AUTHORED ARABIC |
| `admin.auth.botBlocks` | Bot-blocked requests | PENDING HUMAN-AUTHORED ARABIC |
| `admin.auth.capDisabledBanner` | Phone sign-in was automatically disabled because the monthly SMS cap was reached. | PENDING HUMAN-AUTHORED ARABIC |

---

## 11. Value-and-Experience Test (D-214)

Applied to every field and step in this design (checked against `375x812`, Arabic RTL first, one main action per screen, no new navigation items, existing tokens/components):

| Step / Field | Value added (who gains & what friction is removed) | Cost to user in effort | D-214 assessment |
| --- | --- | --- | --- |
| **Unified `/auth/sign-in` card** | Users without a Google account (or who prefer not to link Google) can sign up and sign in on one screen without guessing "Sign up" vs. "Log in". | Zero extra navigation; same single-card surface (D-165). | **Pass** — one primary action per state, no new nav item. |
| **Email input + Send code** | Removes Google-only barrier and avoids password creation/reset friction. | Type email once; 1 tap. | **Pass** — fewer steps than password + verification. |
| **Phone input + country code (behind OFF flag)** | Lets mobile-first Saudi users sign in with `+966` SMS when enabled; completely hidden while flag is OFF so it adds zero clutter in S1. | Type local mobile digits (country preselected to `+966`); 1 tap. | **Pass** — zero cost while OFF; minimal friction when ON. |
| **Bot protection (Turnstile)** | Protects users and Suhail from SMS/email flooding and keeps the SMS budget available for real users. | Invisible in most sessions; occasional 1-tap challenge when flagged. | **Pass** — minimal user cost, essential cost/abuse guard. |
| **6-digit OTP input (`one-time-code`)** | Proves channel ownership without passwords; mobile OS autofill populates the 6 digits in 1 tap. | 1 tap with OS autofill or 6 digits typed; auto-normalizes Arabic-Indic digits. | **Pass** — standard phone-first pattern. |
| **Required Name step (new users only)** | Gives the account a human name for `/account` and future communications without asking for unnecessary profile fields. | 1 text field, asked once on first sign-up only (skipped for returning users and Google users with a name). | **Pass** — minimal, one-time cost. |
| **No birthdate field; optional gated 18+ checkbox** | Avoids collecting sensitive personal data (birthdate) that no product feature uses; checkbox is hidden unless legally requested later. | Zero while OFF; 1 tap if ever enabled. | **Pass** — strictly simpler than birthdate pickers. |
| **Consent line below buttons (D-165)** | Preserves legal notice without adding an extra pre-sign-in interstitial for first-time users. | Zero extra clicks. | **Pass** — reuses existing D-165 layout. |
| **Account screen: Phone row + explicit linking** | Lets users see every verified way they can sign in and safely add a second method without risking silent account merges. | Secondary action inside existing `/account` page; no new top-level route. | **Pass** — detail stays on `/account`, never clutters public UI. |

---

## 12. Test Plan

### 12.1 Fake providers and hard CI/test refusal

- Both channels sit behind narrow server-only provider interfaces (`EmailOtpProvider`, `SmsOtpProvider`).
- **Hard fail-closed guard:** Real email and real SMS provider implementations MUST inspect the runtime environment at construction and before every network call and **throw immediately** if `NODE_ENV === "test"`, `CI === "true"`, `VITEST === "true"`, or `PLAYWRIGHT_TEST === "1"` is set, or if required credentials / feature flags are absent. Real providers can never accidentally send an email or SMS from unit tests, database tests, or CI.
- **Fake provider for CI and local tests:** A deterministic `FakeOtpProvider` records dispatched messages in memory (or a test-only local sink for Playwright) so tests can assert exact destination normalization, rate-limit cutoffs, SMS budget increments, 80% alert dispatch, 100% auto-disable, and full code-entry verification without any external network calls.

### 12.2 Verification layers

- **Unit tests (`pnpm test`):**
  - Email normalization and E.164 phone parsing (including `+966` local input variants and Eastern Arabic-Indic digit normalization `U+0660`–`U+0669` -> `0-9`).
  - OTP attempt limit (5 tries), expiry (10m email / 5m SMS), single-use invalidation, and resend cooldown.
  - Non-enumeration: identical response shape and status for existing, new, and deleted identifiers.
  - Account-linking matrix (verified email match links; unverified Google email refuses; signed-out phone creates separate account; cross-account conflict fails generically).
  - Rate-limit windows (per email, per phone, per IP) and HMAC-hashed key generation (asserting raw email/phone/IP never appear in stored rows or audit payloads).
  - SMS budget cap state machine: 79% no alert, 80% single idempotent alert, 100% auto-disable flag + audit event, subsequent request blocked.
  - Real-provider refusal under `NODE_ENV=test` / `CI=true`.
- **Database integration tests on disposable PostgreSQL (`pnpm test:db`):**
  - Migration `0027` (S1) and `0028` (S2) apply cleanly; RLS blocks `suhail_public` from all new tables.
  - Atomic concurrent SMS budget increments cannot exceed `sms_monthly_cap`.
  - `app.delete_own_account(uuid)` deletes `full_name`, `email`, `phone`, `email_verified_at`, `phone_verified_at`, `age_confirmed_at`, and `auth.users`, while leaving ID-only `audit_event` rows intact.
  - Admin setting updates require `admin` role + AAL2 and write `auth_method_setting_change` in the same transaction.
- **Browser E2E tests (`playwright` at `375x812` and desktop, both `ar` RTL and `en` LTR):**
  - Email OTP sign-up (new user -> code via fake provider -> required Name -> `/account`), returning email OTP sign-in (skips Name), wrong/expired code retry, resend cooldown.
  - Phone UI completely absent when `phone_signin_enabled = false`; visible and functional with fake SMS provider when enabled in test fixture; graceful unavailable message when monthly cap is reached.
  - No horizontal overflow at `360px` / `375px` / `390px` in Arabic RTL; `<bdi dir="ltr">` isolation on email, phone, and OTP code; public pages remain cookie-free.
- **Merge bar for every implementation PR:** `pnpm typecheck && pnpm lint && pnpm lint:logical && pnpm test && pnpm test:db` plus targeted Playwright account E2E tests.

---

## 13. Phasing Proposal (One PR per Phase)

| Phase | PR scope | Migration | External providers | Flags / gates |
| --- | --- | --- | --- | --- |
| **S0 (this PR)** | `docs/SIGNUP_DESIGN.md` and `D-225`–`D-229` in `docs/DECISIONS.md` | None | None | Design only |
| **S1** | Email OTP sign-in/sign-up, required Name step, optional gated 18+ confirmation (OFF), verified-only account linking, email/IP rate limits, bot protection on `/auth/*`, fake email provider + CI refusal guard, `/account` methods display, `audit_event_type` additions | `0027` | Fake in CI; real transactional email provider configured separately via env | `require_age_confirmation = false` by default; `phone_signin_enabled = false` |
| **S2** | Phone SMS OTP behind OFF-by-default flag, Saudi/E.164 phone input, Supabase Send SMS Hook / `SmsOtpProvider` adapter, atomic monthly SMS cap + 80% alert + 100% auto-disable, fake SMS provider + CI refusal guard | `0028` (if SMS usage/hook tables are deferred from `0027`) | Fake in CI; real SMS provider enabled only after O-8 provider + budget + legal review | `phone_signin_enabled = false` by default; `sms_monthly_cap = 0` |
| **S3** | Admin abuse & delivery dashboard under `/admin` (AAL2-gated): read-only OTP/throttle/bot/SMS-usage metrics and AAL2 controls for phone flag, monthly SMS cap, and optional 18+ confirmation flag (zero user PII displayed) | None (or read-only index migration if needed) | None | Requires `admin` + AAL2 |

---

## 14. Open Questions for the Founder

1. **Default tab when phone sign-in is eventually turned ON (S2):** When both Email and Phone are enabled on `/auth/sign-in`, should Email or Phone be selected first by default (or Phone in Arabic and Email in English)?
2. **Email OTP delivery provider (S1):** Which transactional email provider should deliver email OTP codes (for example, Supabase's built-in SMTP only for dev vs. a dedicated SMTP/API provider such as Postmark, Resend, or AWS SES for production), and in which region?
3. **SMS vs. WhatsApp (O-8 / D-52):** D-52 earlier noted WhatsApp Business as the preferred phone OTP channel with SMS fallback, whereas this phase specifies SMS OTP behind a flag. Should WhatsApp be dropped for now, or kept as a future channel behind the same `SmsOtpProvider` / Send SMS Hook boundary?
4. **SMS provider & Saudi sender registration (O-8):** Which SMS provider (local Saudi such as Unifonic/Taqnyat vs. global such as Twilio) should we evaluate first, and what is the status of the legal entity / CR required for Saudi CST sender ID registration (D-140)?
5. **Initial monthly SMS cap & alert destination (S2):** What starting monthly SMS message cap (and approximate SAR/USD budget) do you want before flipping `phone_signin_enabled` on, and where should the 80% warning and 100% auto-disable alerts be sent?
6. **Starting rate-limit and expiry numbers:** Do the proposed starting defaults (60s resend cooldown; 5/hr & 15/day per email; 3/hr & 6/day per phone; 10/15m per IP for email and 5/15m per IP for phone; 10-minute email OTP expiry; 5-minute SMS OTP expiry; 5 max attempts) match your expectations?
7. **Self-service data export vs. manual PDPL request:** Should S1/S2 include a self-service "Download my account data (JSON)" button on `/account`, or keep data export handled via the 30-day PDPL request process for now?
8. **Optional 18+ confirmation:** Confirm that `require_age_confirmation` should remain OFF in S1 until the lawyer answers `docs/LEGAL_REVIEW_QUESTIONS.md` #7.
9. **Name editing on `/account`:** Should signed-in users be able to edit their `full_name` on `/account` in S1, or keep `/account` display-only until needed?
