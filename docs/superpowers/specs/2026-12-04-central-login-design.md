# Central Identity Login Design

## Intent

Make stock-system login easier by removing the fiscal-year prompt and reuse the shared identity authentication already provided by ronaldo-service Core.

## Goals

- Authenticate staff through ronaldo-service's `POST /api/v1/identity/authenticate` API.
- Keep stock-system roles sourced from its own warehouse database.
- Keep each project's login session independent; the identity API verifies credentials only.
- Set the session fiscal year to the current Thai fiscal year without asking at login.
- Keep service credentials server-side and reject the fake provider in production.

## Non-goals

- Change `ronaldo-service/core` or its identity API.
- Share or reuse a session, cookie, access token, or logout state between stock-system and another project.
- Change stock-system role rules or permissions.
- Add a post-login fiscal-year switch or change report-year filters.
- Add dependencies.

## Constraints

- `ronaldo-service` selects its identity implementation using its own `IDENTITY_PROVIDER`; CENTRAL is selected when it is `central`.
- The identity API requires an independent service bearer secret and must be called server-to-server over HTTPS, except for isolated loopback development.
- The identity API returns identity only; stock-system continues to resolve `admin`/`user` from its own `user` table.
- Stock-system creates, validates, and clears only its own `stock_session` cookie, encrypted with `STOCK_SESSION_SECRET`; no identity API credential or other project's token becomes a browser session.
- The default fiscal year is calculated by the existing `currentFiscalYear()` helper using `Asia/Bangkok` and the October year boundary.

## Approaches

1. Keep authenticating directly against the CENTRAL database from stock-system. Rejected because it duplicates shared authentication and keeps password verification coupled to the staff database.
2. Import the Core identity implementation into the Next.js application. Rejected because Core is part of the NestJS service and is not a standalone stock-system library.
3. Call the existing Core identity HTTP API from stock-system's server-side login code. Selected because the API is explicitly designed for trusted backend callers and already enforces a separate service credential.

## Design

The login server action sends the username and password to the configured identity endpoint with a server-only bearer secret and `cache: no-store`. The API only verifies identity and returns identity data; it does not issue a project session or access token. Stock-system then creates its own existing encrypted `stock_session` cookie using `STOCK_SESSION_SECRET`. Its logout clears only that cookie and does not alter any other project's session. Invalid credentials continue to produce a generic login error; service/configuration failures produce the existing generic unavailable message. A successful response supplies the staff ID, display name, and department ID. The stock database continues to determine the warehouse role. Production accepts only an identity response labeled `central`; isolated development and tests may use `fake`.

The login page contains only username, password, and submit controls. On successful sign-in, the server calculates the current fiscal year and stores it in the existing encrypted session. Other fiscal-year filters remain unchanged.

The stock-system server environment uses `RONALDO_IDENTITY_API_URL` for the full endpoint URL and `RONALDO_IDENTITY_API_SECRET` for the shared service secret; the same secret value is configured as `IDENTITY_API_SECRET` in ronaldo-service.
