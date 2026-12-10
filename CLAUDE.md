# LamViec360 Talent / Jobseeker Web: CLAUDE.md

**Stack:** Next.js 16 (App Router), React 19, plain JavaScript (JSX), Tailwind v4, pnpm. Runs on port 3001.

**Backend:** `../lamviec360_backend`, jobseeker app on 8001, base path `/api/v1/jobseeker`.

**Docs:** specs in `../docs/specifications/` (FSD-001, FSD-002); bug backlog in `../docs/architecture/CODEBASE_ANALYSIS.md`.

## Commands
- `pnpm dev` / `pnpm start`: port 3001
- `pnpm build`
- `pnpm lint`: ESLint 9 flat config
- Tests are plain node assert scripts in `tests/*.mjs`, run with `node tests/<file>.mjs`. There is no `test` script.

## Structure
- `app/` route groups:
  - `(auth)`: login, register, forgot/reset-password, verify-email, oauth-callback
  - `(main)`: public pages (jobs, job-detail/[slug], companies, resources, offer-guide, pricing, solutions)
  - `(seeker)`: logged-in area wrapped by `components/seeker/SeekerShell.jsx` (dashboard, onboarding, resume, apply/[jobId], applications, interviews, saved-jobs, messages, notifications, settings, support, ai-interview-prep)
- Each route has a server `page.jsx`, which sets `metadata`, and renders a `*Client.jsx` (`"use client"`) that holds all the logic.
- Home page: `app/page.jsx` → `HomeClient.jsx` → sections in `app/_home/*`. Home copy comes from `components/editorial/copy.js` (`EDITORIAL_COPY.vi` / `.en`), not from `locales/`.
- `components/ds/*` is the design system: Button, Card, Badge, Input, Select, PhoneInput, Toast/`useToast`, Tooltip…
  - Skeleton, ErrorState, OtpInput and Stepper are not exported from `index.js`; import their files directly.
- `components/container/*` holds the Header, Footer and PageContainer.

## Data and API
- All requests go through `apiRequest(endpoint, {method, body, params, authType})` in `lib/api/client.js`. It:
  - adds the Bearer token;
  - sends JSON or FormData;
  - parses `detail`/`message` into errors that carry `.status` and `.data`;
  - on a 401, runs a single shared `/auth/refresh` and retries once.
- Endpoint wrappers: `lib/api/seekerApi.js` (profile, resumes, document vault, applications, saved jobs, interviews, notifications, preferences, messages), `seekerAuth.js`, `publicApi.js`, `supportApi.js`, `eventsApi.js`.
- `lib/api/companyApi.js` and `companyAuth.js` are dead code.
- State: `lib/seekerStore.js` is a localStorage-backed store. It broadcasts changes as a `window` event named `lv360-store`; components cache locally first, then refresh from the API.
- Storage: `lib/storage/index.js` (`AppStorage`) with keys in `config/storage.config.js`, scoped as `lv360_<stage>_<key>`.
- Environment: `config/index.js` resolves the API base URL from `NEXT_PUBLIC_ENVIRONMENT` (local | develop | uat | staging | production), with `NEXT_PUBLIC_API_URL` as an override. `next.config.mjs` rewrites `/uploads/*` to the backend.
- Master data: `lib/masterData.js` / `useMasterData()`. Upload limits: `config/uploadConfig.js`.
- i18n: `utils/lang.js` provides `useLang()`, `t(lang, "English key")` and `tr(lang, vi, en)`, backed by `locales/en.json` and `locales/vn.json`. Vietnamese is the primary language.

## Adding a feature: follow `app/(seeker)/saved-jobs/`
1. Add `page.jsx` (metadata) and `<Name>Client.jsx`.
2. Put API functions in `lib/api/seekerApi.js`.
3. If the data needs a local cache, add store functions in `lib/seekerStore.js` and listen for the `lv360-store` event.
4. Handle loading with Skeleton, errors with ErrorState, and messages with Toast; label all text through `t()`.

## Gotchas
- **There is no route guard.** `SeekerShell` renders whether or not the user is logged in; only the API's 401 response enforces auth.
- `lib/api/client.js` ~line 180 references `STORAGE_CONFIG.keys.SEEKER_AUTH`, which is undefined. As a result, the session-expiry redirect throws instead of redirecting.
- Demo/offline login fallbacks exist: `seekerStore.loginWithOAuth` on network error, `SocialAuthButtons.jsx`, and `oauth-callback`. Do not add more.
- `logout()` leaves the refresh token in storage.
- `API_TIMEOUT` is configured but never applied.
- Large files to edit with care: `lib/seekerStore.js` (~2k lines), `ResumeClient.jsx`, `ApplyClient.jsx`.
- `lib/api/client.js`, the storage helpers, the `config` files, `components/ds` and `utils/lang.js` were copy-pasted into `../lamviec360_company_web`. A fix in one app usually needs the same fix in the other.
