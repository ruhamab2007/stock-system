# Central Identity Login Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Authenticate stock-system staff through the shared identity API and default the session to the current fiscal year without a login-year prompt.

**Architecture:** Add a server-only identity API client in stock-system and use its identity response to build the warehouse account. Keep role lookup in the stock database and create an independent stock-system session with its existing encrypted cookie; compute the fiscal year inside the server action.

**Tech Stack:** Next.js 16.4.6 App Router, TypeScript, Node.js built-in test runner, existing `mysql2` role lookup.

**Spec:** `docs/superpowers/specs/2026-12-04-central-login-design.md`

## Global Constraints

- Change stock-system only; do not edit `ronaldo-service/core`.
- Treat the shared service as identity verification only; never share sessions, cookies, access tokens, or logout state between projects.
- Preserve stock-system's own `stock_session` cookie and `STOCK_SESSION_SECRET`.
- Keep warehouse roles in the stock-system database.
- Keep `RONALDO_IDENTITY_API_URL` and `RONALDO_IDENTITY_API_SECRET` server-side; never send them to the browser or logs.
- Use `currentFiscalYear()` for the server-computed session year.
- Add no dependencies.

## Review Focus

- HTTP 401 from identity API must mean invalid credentials, with no identity session created; pin this in the identity-client test.
- Network, timeout, malformed response, and non-401 service failures must not fall back to direct staff-database password checks; pin failure behavior in the identity-client tests.
- Missing service configuration or an insecure non-loopback/non-isolated URL must fail closed before sending credentials; pin this in the identity-client tests.
- A `fake` provider response must be rejected in production but remain usable in isolated development/tests; test both environments.
- Successful identity verification must create only stock-system's own session; logout must clear only `stock_session` and must not send logout or token-revocation requests to another project.
- The October boundary must use Bangkok time when selecting the default year; pin dates on both sides of the boundary.
- A submitted or absent `year` field must not influence the new session year; verify the rendered form has no year input and the action calls the server-side year helper.

---

### Task 1: Integrate the shared identity API

**Files:**
- Create: `lib/warehouse-account/identity.ts`
- Create: `lib/warehouse-account/identity.test.mjs`
- Modify: `lib/warehouse-account/account.ts`

**Interfaces:**
- Produces `authenticateStaff(username: string, password: string, fetchImpl?: typeof fetch): Promise<{ staffId: string; displayName: string; departmentId: string } | null>`.
- `null` means the API returned 401; missing configuration, transport failures, malformed responses, and other non-2xx statuses throw a generic server error.
- Production accepts only `provider: "central"`; non-production may accept `"fake"`.
- `verifyWarehouseAccount(login, password)` keeps its existing signature and combines the API identity with the role from the stock database.
- `startWarehouseSession` and `endWarehouseSession` remain stock-system-owned; the identity response contains no session or access token to store.

- [ ] **Step 1: Add identity-client tests** for central success mapping, 401 returning `null`, fake provider acceptance only outside production, malformed/non-401 response rejection, transport failure rejection, and invalid or missing service configuration.
- [ ] **Step 2: Run the focused Node test** with `node --experimental-strip-types --test lib/warehouse-account/identity.test.mjs`.
- [ ] **Step 3: Implement the server-only API client** using `RONALDO_IDENTITY_API_URL`, `RONALDO_IDENTITY_API_SECRET`, POST JSON, bearer authorization, `cache: "no-store"`, and a bounded request timeout.
- [ ] **Step 4: Update `verifyWarehouseAccount`** to use the returned staff identity and retain `getWarehouseRole()` against the stock database; remove only its direct staff-password query. Do not persist the API bearer secret or any cross-project session/token.
- [ ] **Step 5: Rerun the focused test** and verify all identity-client cases pass.

### Task 2: Default the login fiscal year and update sign-in documentation

**Files:**
- Create: `lib/warehouse-account/fiscal-year.test.mjs`
- Modify: `app/login/page.tsx`
- Modify: `app/login/login-form.tsx`
- Modify: `app/login/actions.ts`
- Modify: `lib/warehouse-account/fiscal-year.ts`
- Modify: `CONTEXT.md`
- Modify: `tickets/Done-10-sign-in.md`

**Interfaces:**
- `LoginState` retains only `error` and `login`.
- The form has no `year` prop or year field.
- `signIn` obtains the session year from `currentFiscalYear()` on the server and still calls `startWarehouseSession(account, year)`.

- [ ] **Step 1: Add focused fiscal-year tests** for dates before and on/after the October boundary in `Asia/Bangkok`; run them with `node --experimental-strip-types --test lib/warehouse-account/fiscal-year.test.mjs`.
- [ ] **Step 2: Remove the year input and year-related form state** from the login page, form, and action; compute the year in the server action and remove the now-unused `parseFiscalYear` helper. Continue creating and clearing only stock-system's existing encrypted session cookie.
- [ ] **Step 3: Update the current system context and ST-10 sign-in ticket** to describe central identity API authentication, automatic current-year session selection, and the remaining staff-database configuration used by other stock features.
- [ ] **Step 4: Run focused tests, `npm run lint`, and `npm run build`** from the stock-system project root; all must pass.
