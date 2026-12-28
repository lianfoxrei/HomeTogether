# AGENTS.md — HomeTogether

## 0. Mandatory task tracking & session handoff workflow

- **Before starting any task:** Always read `docs/tasks.md` (and `docs/handoff.md` when resuming a session) to understand what is already completed, what is in progress, and what comes next.
- **Token-saving Graphify-first rule (STRICTLY MANDATORY):** Before ANY codebase search or file lookup, ALWAYS read `graphify-out/GRAPH_REPORT.md` or query `graphify-out/graph.json` FIRST to get exact file paths, controllers, services, and edges. Never scan/grep whole directories blindly when the graph answers it. Refresh the graph after major structural changes.
- **Mandatory Caveman + Ponytail mode:** Always respond in **Caveman (full)** style (ultra-compressed, zero fluff, keep exact technical terms/paths/errors, user's language) AND code in **Ponytail (full)** style (smallest complete diff, zero bloat/over-engineering, end with 1-line skipped/risk note) unless user says `"stop caveman"` / `"stop ponytail"` / `"normal mode"`.
- **While working:** Mark the active item as `[/]` in `docs/tasks.md` if it spans multiple turns.
- **Immediately after completing and verifying a task:** Update its checkbox in `docs/tasks.md` to `[x]`, refresh the "Việc đang làm" / "Bước tiếp theo" summary if needed, and update `docs/handoff.md` when completing a major milestone. Never mark a task `[x]` before verifying build/runtime/tests.

## 1. Project context

HomeTogether is a family-life platform with three primary domains:

- **Family:** membership, shared finance, calendar and tasks.
- **Memories:** personal and shared memories with explicit visibility rules.
- **Genealogy:** family trees, Family-to-Genealogy links, governance and voting.

The database of record is MySQL 8.0.16+ with InnoDB and `utf8mb4`.

## 2. Domain boundaries

- A `User` account is not the same thing as a person represented in a genealogy.
- `OWNER Family`, `ADMIN Family`, `OWNER Genealogy`, genealogy representative `ADMIN`, `EDITOR` and `VIEWER` are distinct concepts.
- Never infer genealogy permissions solely from Family role names.
- Family data and Genealogy data are separate scopes. Linking a Family to a Genealogy must not transfer ownership of Family data.
- A user may belong to multiple Families and multiple Genealogies.
- A Family has one representative in each linked Genealogy and contributes at most one vote to a voting session.
- `genealogies.owner_user_id` represents the current Genealogy owner. The creator remains separately recorded in `created_by`.

## 3. Authorization requirements

- Enforce authorization in backend services for every read and write operation.
- Never rely on frontend button visibility as an authorization boundary.
- Check resource scope on every request to prevent cross-Family and cross-Genealogy access.
- `PRIVATE` memories are visible only to their creator.
- `FAMILY` memories are visible to the applicable Family members; Family administrators must not automatically gain edit/delete rights over another user's memory.
- `GENEALOGY` memories follow Genealogy membership and governance rules.
- `CUSTOM` memories are visible only to explicitly granted users and the creator.
- Media downloads must be authorized before issuing a short-lived signed URL.
- Pending Family-link requests do not grant Genealogy membership or editing rights.

## 4. Genealogy rules

- Only an eligible parent/family head may create a shared Genealogy, according to the verified Family representative policy.
- An `EDITOR` must be at least 18 years old and belong to a Family actively linked to that Genealogy.
- A `VIEWER` is under 18 and read-only.
- Re-evaluate age-derived access when date of birth changes and when a member reaches 18.
- A Genealogy representative is selected per Family–Genealogy link; do not assume the Family creator is the representative.
- The Genealogy owner has no extra ballot. If they are also the representative of a linked Family, they cast only that Family's ballot.
- Store the electorate snapshot when a vote opens. Do not calculate the denominator from current links when closing a vote.
- A Family can cast no more than one ballot per vote.
- Do not allow the owner to override a computed vote result.
- Relationship graph validation must prevent self-relations and ancestry cycles.
- Store parent-to-child edges directionally. Store spouse pairs once in canonical ID order. Derive sibling relationships instead of storing duplicate sibling edges.
- Merging genealogy persons must preserve relationships, notes and provenance, and must create a merge history.

## 5. Finance rules

- Store money in `decimal`, never floating-point types.
- A transaction is either `INCOME` or `EXPENSE`.
- Contributors describe how a transaction was funded/paid; contributor amounts are not additional income or expense.
- Savings-goal progress does not automatically create a finance transaction.
- Exclude cancelled and soft-deleted transactions from totals and budget calculations.
- Validate that a transaction category belongs to the same Family or is an eligible system category.

## 6. Data integrity and transactions

- Use database transactions for workflows that modify multiple related tables.
- Lock the parent/scope row when enforcing single active ownership, representative assignment, active link uniqueness or vote-opening invariants.
- Do not cascade-delete audit history or business records.
- Prefer soft deletion where restoration or historical integrity is required.
- Validate cross-table constraints in the service layer when MySQL cannot express them with a foreign key or `check`.
- Avoid hard deletes for users, Families, Genealogies, persons, memories and finance transactions unless a reviewed retention workflow explicitly requires them.
- Audit sensitive governance actions with actor, scope, target, before/after values, outcome and timestamp.
- Never write passwords, access tokens, refresh tokens or reset tokens into logs.

## 7. Database conventions

- Use `bigint unsigned` identifiers consistently.
- Use `datetime(3)` in UTC for event timestamps.
- Use `decimal(15,2)` for currency values.
- Use explicit foreign-key and index names.
- Use `utf8mb4`.
- Use lowercase SQL keywords and identifiers in migration files.
- Do not add a polymorphic foreign key. For polymorphic references such as audit targets and trash items, validate the referenced entity in application code.
- Keep schema changes backward-compatible where practical; migrations must not silently discard user data.
- Review indexes against real query patterns and avoid redundant indexes.

## 8. Backend implementation expectations

- Keep controllers thin; put business rules in application/service layers.
- Use request/response DTOs; do not expose persistence entities directly.
- Validate inputs at API boundaries and enforce invariants again in services.
- Use explicit domain exceptions and consistent API error responses.
- Avoid N+1 queries; use pagination for large lists.
- Do not return private media storage keys or permanent public URLs.
- Add tests for authorization boundaries, Family isolation, Genealogy isolation, voting thresholds, age-based roles, soft-delete restoration and relationship-cycle prevention.

## 9. Confirmed product-policy decisions (Finalized 2026-12-17)

The following 10 policy decisions have been **officially confirmed** by the product owner and recorded in `docs/SRS.md` (Phần XIII), `docs/rbac-matrix.md`, and migration `database/migrations/001_policy_decisions_1_to_10.sql`. Do not silently alter them:

1. **Family OWNER & ADMIN cap:** Each Family has **at most 1 `OWNER` and 1 `ADMIN`** (one person may hold both via `family_members.is_admin`). `ADMIN` may invite/approve members and **transfer** `ADMIN` to another active member in the Family, but may **not** appoint an additional `ADMIN`.
2. **Genealogy representative:** Do not default father or mother; the **Family creator / designated person** (`families.default_representative_user_id`) is the default representative. Changing representative requires **mutual consent** of both current and proposed representatives (`genealogy_representative_change_requests`).
3. **Genealogy `EDITOR` scope:** `EDITOR` may **only add and edit** (persons, notes, relationships, events). **No delete permission**, including soft delete.
4. **Family disconnect during open vote:** Uncast ballot is **not counted**; an already-cast ballot **remains in the snapshot**; electorate row is marked `DISCONNECTED` and logged to `audit_logs`.
5. **Early close of branch vote:** A branch vote closes early **only** when the result is **irreversible** (>50% or 100% of total snapshot, as applicable); otherwise wait until deadline.
6. **Vote auto-finalization:** Vote results **auto-finalize** upon closing (`auto_finalized = true`); no `OWNER` acknowledgement click is required.
7. **Genealogy succession:** **90-day** inactivity threshold; send reminder emails at days **75, 85, and 90**. After 90 days, transfer ownership to the **longest-serving `ADMIN`** or open an `OWNER_SUCCESSION` vote among connected Families.
8. **Trash retention & restore:** Trash items are retained for **30 days** before permanent deletion. Creator, `ADMIN`, or `OWNER` may restore within their proper data scope.
9. **Family ↔ Genealogy cardinality (N-N):** No hard maximum on Genealogies per Family; one Family may link to **multiple Genealogies** (paternal, maternal, adoptive, etc.). Each link carries a `relationship_label` and requires consent approval.
10. **Electorate snapshot immutability:** Membership changes during an open vote do **not** invalidate the snapshot; the electorate list is fixed at vote-opening time.

## 10. Documentation discipline

- Keep `db-schema.md` aligned with the actual SQL migrations.
- Keep the ERD aligned with foreign keys and association tables.
- Document business rules separately from implementation details.
- Do not put local run/test instructions in project documentation unless explicitly requested.
- **User-facing UI copy discipline:** HomeTogether is for everyday family members of all ages. Never display internal technical explanations, token/session TTL policy details (such as "default 3 days, remember me 7 days"), database column types, or developer jargon inside end-user UI labels or helper text. Keep labels concise, warm, and intuitive (e.g., simply "Duy trì đăng nhập" / "Keep me signed in").
- **4-Language i18n Integrity (STRICTLY MANDATORY):** Every new `t('...')` key added anywhere in `frontend/src/` MUST be added simultaneously to all 4 locale files (`vi`, `en`, `ja`, `zh-CN`) in the exact target language (never leave raw keys or Vietnamese/English fallback leaks). Always run `npm run check:i18n` in `frontend/` before completing any UI edit.

## 11. Authenticated App UI — Liquid Glass Design Standard (Mandatory)

All screens after sign-in (`/app/*`) must follow a **refined, readable Liquid Glass** design language consistent with the Landing Page, tuned for comfortable daily productivity:

- **Subtle ambient canvas:** Soft gradient / diffused light depth background (no visual clutter or distracting animations behind tables/numbers). Respect `prefers-reduced-motion`.
- **Frosted glass surfaces:** Sidebar, Topbar, KPI/stat cards, Modals/Drawers, and Dropdowns use `backdrop-filter: blur(...)` with a crisp `1px` luminous hairline border, layered soft shadows, and a clean fallback when `backdrop-filter` is unsupported. Keep blur intensity balanced for smooth performance and high text contrast. *(Never place unlayered `position: relative` on a glass class used inside Tailwind v4 `absolute` dropdowns.)*
- **Domain-specific clarity:**
  - **Family Finance:** Clean tables, budget charts, savings goals, filters, and forms; always align monetary/numeric values with `tabular-nums`.
  - **Memories:** Airy photo/milestone/timeline cards with smooth hover micro-interactions and a prominent glass lightbox viewer.
  - **Genealogy:** Crisp tree nodes/branches; person detail inspector and transparent voting panel open as Liquid Glass drawers/modals.
- **System consistency:** Separate Light and Dark Mode glass color tokens with strong text/number contrast; full 4-language support (`vi`, `en`, `ja`, `zh-CN`); compact corner toast notifications; polished loading and empty states; responsive across desktop, tablet, and mobile.


## 7. Authentication and session security

- Support email/password authentication and Google OAuth 2.0 / OpenID Connect through `auth_identities`.
- Identify a Google account by the verified ID token `sub` claim, never by email alone.
- The backend must validate the Google ID token signature, issuer, audience, expiry and nonce. Never trust identity/profile fields supplied directly by the frontend.
- `users.password_hash` may be NULL only for OAuth-only accounts. Password login must reject accounts without a valid password hash; never store plaintext passwords.
- Store only a hash of application refresh tokens in `user_sessions`. Do not store Google access/refresh tokens in these tables.
- Create the session and successful `login_history` event atomically. Record failed/blocked attempts without creating a session.
- Revoke sessions by setting `user_sessions.revoked_at`; preserve `login_history` after logout or revocation.
- Record IP, device type/name, browser, operating system and user-agent as security metadata. Treat client-derived device names as descriptive metadata, not trusted hardware identity.
- IP geolocation is approximate. Request browser/device GPS permission only when the user explicitly opts in; never make GPS permission a condition of signing in.
- Restrict access to login history and location metadata to the account owner and explicitly authorized operational roles. Define retention and deletion/anonymization policies for IP and location data.
- Keep Google OAuth client secrets in environment configuration or a secret manager, never in SQL, source control or client-side code.
