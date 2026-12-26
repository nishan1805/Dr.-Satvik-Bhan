# Code Rules: Single Next.js App (Website + Admin Panel + Backend)

One repo, one Next.js app, one build. Give this file to the AI at the start of a task:

> Read `docs/code-rules.md` and follow every rule exactly. If a rule conflicts with the existing code, tell me
> before you change anything. Before you say "done", run the checklist in section 12 and show me the result.

Words **MUST** / **MUST NOT** are hard rules. **SHOULD** means "do it unless you can say why not".

**Stack assumed** (change this block if your stack differs, then keep the rest consistent):
Next.js 16 (App Router) · TypeScript `strict` · pnpm, one package, no workspaces/Turbo · Supabase (PostgreSQL) · Zod · Tailwind CSS.

**Current phase:** the admin panel and its API only. Public website pages start after the admin is complete.
Module designs (flows, ER diagrams, fields) are in [`docs/modules/`](modules/README.md).

---

## 1. Goal: easy to read, easy to change

1. A new developer MUST be able to understand any file without asking the author.
2. Prefer the boring, obvious solution over the clever one.
3. Do the task that was asked. No extra features, no "while I am here" rewrites, no abstraction for a single use.
4. Do not break working behaviour. API response shape, ordering and error messages stay the same unless the task says otherwise.

## 2. Project structure

```
project-root/
├─ src/
│  ├─ app/
│  │  ├─ (website)/                 Public pages, SEO, SSR/ISR. No login-only pages.
│  │  │  ├─ page.tsx
│  │  │  └─ <feature>/…             Additional public routes.
│  │  ├─ (admin)/                   Behind the auth guard. Never indexed.
│  │  │  ├─ layout.tsx              Admin shell + noindex metadata.
│  │  │  ├─ login/page.tsx
│  │  │  └─ dashboard/page.tsx
│  │  ├─ api/v1/<module>/route.ts       Thin handler: auth → validate → service → respond.
│  │  ├─ api/v1/<module>/[id]/route.ts
│  │  ├─ layout.tsx                 Root layout (html/body + global CSS).
│  │  ├─ loading.tsx                Single loading boundary for the whole app.
│  │  ├─ error.tsx                  Single client error boundary for the whole app.
│  │  ├─ globals.css                Tailwind import + design tokens.
│  │  ├─ not-found.tsx
│  │  ├─ sitemap.ts
│  │  └─ robots.ts
│  ├─ proxy.ts                      Auth guard, deny by default (Next 16 convention, section 9.4).
│  ├─ modules/<module>/
│  │  ├─ <module>.service.ts        Business rules.
│  │  └─ <module>.repository.ts     The ONLY place that talks to Supabase for this module.
│  ├─ lib/                          supabase, env, errors, response helpers, with-handler, api-client, utils.
│  ├─ schemas/index.ts              All Zod schemas + inferred types (API, forms, pagination).
│  ├─ types/index.ts                API response envelope types (ApiSuccess, ApiError…).
│  ├─ components/                   Shared React components: overlay/, form/, data/, layout/ (section 9.3).
│  ├─ constants/                    paths.ts, enum.ts, regex.ts; index.ts holds the rest.
│  ├─ messages/index.ts             All user-facing copy, grouped by domain (generic, site, admin…).
│  └─ features/<feature>/
│     ├─ components/                Feature-only components.
│     ├─ hooks/                     use-<feature>.ts (client state, queries, mutations).
│     └─ actions.ts                 Server Actions for this feature (if used). Thin, like a route.
│
├─ supabase/
│  ├─ migrations/                   Committed schema changes.
│  ├─ seed.sql
│  └─ config.toml
├─ docs/                            This file and decision records.
├─ scripts/                         One-off scripts (import, backfill). Never imported by src/.
├─ .env.example                     Every variable the app needs, with fake values. Real .env* files are git-ignored.
├─ package.json                     One package: scripts and pinned dependencies.
├─ pnpm-lock.yaml
├─ tsconfig.json
├─ next.config.ts
├─ postcss.config.mjs
├─ eslint.config.mjs
└─ .prettierrc.mjs
```

### 2.1 Backend (`src/app/api/v1`)

Route Handlers only — no pages, no React. Each handler follows the same thin
shape: authenticate → check permission → validate with the Zod schema from `src/schemas` →
call **one** service → return the standard envelope. Business rules live in
`src/modules/<module>/*.service.ts`; queries live in
`src/modules/<module>/*.repository.ts`.

### 2.2 Frontend (`src/app` route groups)

`(website)` and `(admin)` are URL-transparent route groups — they share layouts
and metadata, they do not appear in the URL. `/` is public; `/login` and
`/dashboard` are admin. Feature logic lives in `src/features/<feature>`;
app-wide components that are used in more than one feature live in
`src/components`.

### 2.3 Layering and import direction (MUST NOT be broken)

```
Backend:   route.ts → service → repository → src/lib/supabase
Frontend:  page.tsx → feature component → use-*.ts hook → src/lib/api-client
Server reads: page.tsx (Server Component) → service
```

1. A client component MUST NOT import `src/lib/supabase`, `readServerEnv()` or anything server-only.
2. A service MUST NOT import Supabase directly. It receives already-validated plain values.
3. A service MAY call another module's **service**, never another module's repository.
4. A route group MUST NOT import from the other route group. Move shared code into `src/components`, `src/lib` or `src/schemas` first.
5. Import across folders with the `@/` alias (`@/lib/errors`), never long `../../../` chains.
6. Zod schemas and their inferred types live in `src/schemas`; API response envelope types live in `src/types`. Never redeclare an API type in a component.

## 3. Size limits

| Thing              | Limit                                                |
| ------------------ | ---------------------------------------------------- |
| File               | ~500 lines. Over 500 → split by responsibility.      |
| Function           | 40–50 lines. Over 50 → split into small named steps. |
| React component    | ~200 lines. Over → split into panels + hook.         |
| Function arguments | 4 or fewer. More → pass one object.                  |
| Nesting depth      | 3 levels. Use early returns (guard clauses).         |
| `route.ts` handler | ~25 lines. If longer, logic belongs in a service.    |

The checklist in section 12 is stricter (file 300, function 40, component 150); follow it.

### 3.1 Keep it simple and flat

1. **Fill a file before starting another.** Related code stays together until the file reaches the size limit; then split by responsibility. Do not create a file for one small helper, type or component.
2. A separate file is also right when another module or feature reuses the code, when Next.js needs it (`page`, `layout`, `route`, `loading`), or when server code and client code must not mix.
3. A module's backend is two files: `<module>.service.ts` and `<module>.repository.ts`. Filters, row mapping and export rows live in the service.
4. A feature's hooks live together in `hooks/use-<feature>.ts`; its components are grouped by screen area (table, drawer, dialogs), not one file each. Hooks every list screen needs (filters, actions, debounce) are in `src/lib/use-list.ts`.
5. Small pure helpers used across modules live in `src/lib/utils.ts` (for example `toCsv`). Search there before writing one.
6. **No needless nesting.** Declare functions at the top level of the file. A function inside another is only for event handlers and callbacks that need the surrounding values.
7. **Write the plainest code that works.** Clear names and a few obvious steps beat a clever one-liner or a new layer.
8. **Watch time complexity.** No loop inside a loop over data that grows; use a `Map` or `Set` for lookups. Let the database filter, sort, count and paginate. Run independent requests together (`Promise.all`).

## 4. Layers (each calls only the one below)

**Backend:** `route.ts` → `service` → `repository` → `src/lib/supabase`. Helpers in `lib` are pure.
**Frontend:** `page.tsx` → `feature component` → `hook` → `src/lib/api-client`. Helpers in `utils` are pure.

1. **Route handlers are thin:** authenticate, check permission, validate input with the Zod schema from `src/schemas`, call one service, return the result. No business logic, no Supabase.
2. **Services own business rules.** A service MUST NOT read `Request`/`Response`/cookies. It receives plain, already-validated values.
3. **Repositories own data access, and nothing else.** A function does one query or provider call and returns data or `null` (for example `getCourse(courseId)` returns the course or `null`), so every service can reuse it. Search for an existing one before writing a new query. A repository has no business decisions, `AppError` or user messages; it throws only when the database or provider fails. The service decides what a result means. Services MUST NOT import `src/lib/supabase` directly.
4. **Pages are thin:** fetch or compose, render. Logic lives in hooks (client) or services (server).
5. When moving code, keep the old import path working (re-export) until every caller is updated.

## 5. Naming

1. Names say **what**, not how: `overdueInvoices`, not `list2` or `data`.
2. Functions are verbs (`createInvoice`, `isExpired`); values are nouns. Booleans read as a question (`isActive`, `hasAccess`, `canEdit`).
3. No abbreviations except universal ones (`id`, `url`, `qty`). No single-letter names except loop indices.
4. Use the domain's own words. Same concept = same word everywhere (do not mix `user` / `account` / `member`).
5. **Files and folders:** `kebab-case` always. Suffix tells the role:
   `invoice.service.ts`, `invoice.repository.ts`, `use-invoice-form.ts`, `invoice-table.tsx`. Schemas, constants, messages and API types are grouped in `src/schemas/index.ts`, `src/constants/`, `src/messages/index.ts` and `src/types/index.ts`.
6. **Code:** components `PascalCase`, functions/variables `camelCase`, constants `UPPER_SNAKE_CASE`, types/interfaces `PascalCase` (no `I` prefix).
7. Zod schemas end in `Schema` (`createInvoiceSchema`); their types drop it (`CreateInvoiceInput`).
8. Default exports only where Next.js requires them (`page`, `layout`, `route`, `loading`, `error`, `not-found`, `sitemap`, `robots`). Everything else is a named export.

## 6. No repetition, no magic

1. Same logic in two places → extract once, reuse. Search for an existing helper **before** writing a new one.
2. **Constants** (numbers, statuses, roles, limits, file types, route paths, query keys) live in `src/constants`, grouped by domain. No magic numbers or strings inline.
   - `paths.ts`: every URL path (API endpoints, page routes and the public route list).
   - `enum.ts`: fixed sets of values (roles, error codes, HTTP statuses) as `as const` objects, not TS `enum`.
   - `regex.ts`: every regular expression, and the small text helpers built on them (phone format, search pattern).
   - `index.ts`: everything else (limits, cookie and header names).
3. **User-facing messages** live in `src/messages/index.ts`, grouped by domain. No sentence typed inline in logic or JSX (short static labels in JSX may stay inline until i18n is added). Split a shared file into separate `*.constants.ts` / `*.messages.ts` only when it approaches the 300-line limit (section 3).
4. Prefer a lookup table over a long `if / else` or `switch`:
   ```ts
   const HANDLERS = { a: handleA, b: handleB } as const;
   HANDLERS[kind](row);
   ```
5. Zod schemas and their inferred types live in `src/schemas`; response envelope types live in `src/types`. Never redeclare an API type in a component.
6. No dead code, no commented-out code, no unused imports/variables/exports. Delete them (git remembers).

## 7. Comments, errors, safety

1. Comments explain **why**, never **what**. If a comment restates the code, delete it and rename instead.
2. Every exported function has a one-line TSDoc saying its purpose. Add a line for any non-obvious rule or trap.
3. Keep existing comments that explain a subtle rule.
4. **Validate at the boundary** with the Zod schema from `src/schemas`: route handlers (body, query, params), Server Actions, and forms (same schema on both sides). Trust validated data inside.
5. **One error mechanism.** Services throw `AppError(code, message, status)` from `src/lib/errors.ts`. A single `withHandler` wrapper (`src/lib/with-handler.ts`) converts it into the standard response. Never swallow an exception (`catch {}` with nothing in it).
6. **One response shape** for the whole API (types defined in `src/types/index.ts`):
   ```ts
   { ok: true, message: string, data: T }
   { ok: false, message: string, error: { code: string, fields?: Record<string, string> } }
   ```
   Lists add `meta: { page, pageSize, total }`.
   - Every success and failure carries a `message` written by the backend. Build responses only with `ok()` and `fail()`.
   - The screen shows that `message`; it does not write its own sentence for an API result. Alert headings and button labels stay in the frontend.
   - `error.fields` messages go under the matching form fields (`applyFieldErrors`).
7. **Permission is checked in every route handler and every Server Action.** Hiding a button in the admin UI is not security. Admin pages are additionally guarded by `src/proxy.ts` and marked `noindex` in `(admin)/layout.tsx`.
8. **Secrets:** read only through `src/lib/env.ts`. `readServerEnv()` owns server secrets; `readPublicEnv()` owns `NEXT_PUBLIC_*` values. Only `NEXT_PUBLIC_` variables may reach the browser, and they MUST NOT hold secrets. Never put secrets, tokens or personal data in code, logs or commits.
   - Keep only variables that the code or a documented command uses, in `.env`, `.env.example` and `src/lib/env.ts`. Remove one when its last use goes. `.env.example` holds fake values only.
9. Never build a query by string concatenation of user input. No raw SQL strings in app code.
10. Never return a database row as-is. Map it to the type from `src/schemas` so internal fields (password hash, internal notes) cannot leak.
11. Never log passwords, tokens, full request bodies or personal data.
12. **A new password needs 8 to 72 characters with an uppercase letter, a lowercase letter, a number and a special character.** The rules live in `PASSWORD_RULES` and apply to reset, change and `admin:create`, not to sign-in. The Supabase dashboard setting MUST match.
13. **Changing or resetting a password ends every session, including the current one.** The user signs in again with the new password.
14. **A password travels only over HTTPS, in the body of a `POST` request.** Never put it in a URL, a query string or a log. Do not add a second layer of encryption in the browser unless the client or a security audit requires it.

## 8. Backend rules (`src/app/api/v1`, `src/modules`, `src/lib/supabase`)

1. Use the Supabase query builder (`.select()`, `.insert()`, `.update()`, `.eq()`, `.in()`). **No raw SQL.** If a multi-step write must be atomic, put it in a PostgreSQL function created in a `supabase/migrations` file and call it through a typed `.rpc()` with validated arguments; say why in a comment.
2. **No query inside a loop** (N+1). Fetch with `.in("id", ids)`, index results in a `Map`, then loop.
3. Always use `.select()` with only the columns needed for list endpoints.
4. Multi-step writes that must succeed together use a database function from a migration (section 8.1), not multiple client queries.
5. **New data is always on top.** Every list shown to a user (tables, dropdown options, activity notes) is ordered newest first in the query, with a tie-breaker: `created_at desc, id desc` (or the record's own received time). Do not add a "Move to top" action or a `sort_order` column unless the user asks for one. The one exception is a sequence inside a single record (a course's syllabus modules, preview lectures, FAQs and features), which keeps the order the admin gives it.
6. Every list endpoint is paginated. Use `paginationSchema` and the constants in `src/constants/index.ts` for the default and maximum page size.
7. Schema changes only through a committed file in `supabase/migrations`. Never edit the hosted database by hand. Renaming/dropping a column needs approval first (section 11).
8. Heavy or slow work (emails, exports, imports, image processing) goes to a background job/queue, not the request.
9. Read request-scoped state (current user, headers) in the route handler and pass it down as a plain argument.
10. API is versioned (`/api/v1/...`). Breaking a response shape means a new version, not an edit.
11. Uploads: check type and size against constants, store outside the repo, never trust the client file name.
12. Expensive public endpoints SHOULD be rate limited (login, OTP, contact form).

## 9. Frontend rules (`src/app`, `src/components`, `src/features`)

1. TypeScript `strict`. No `any`; use `unknown` and narrow it. No `@ts-ignore` without a comment saying why.
2. **Render on the server as much as possible.** Server Components by default. A page reads its data in a Server Component by calling the service directly, not its own API. Add `"use client"` only to the smallest component that needs state, effects, event handlers or browser APIs. Do not put `"use client"` on a page or layout.
3. Components are small (~150 lines). Logic lives in `use-*.ts`, not in JSX.
   - Simple UI state used by one component (what is open, what is ticked) stays in that component. Do not create a hook only to move `useState` out of it.
   - Create a hook when the logic is reused, when it has a query of its own or real rules, or when the component would pass 150 lines.
   - A one-line call through an existing mutation hook (`run(() => apiPatch(…))`) may stay in the component.
4. **All server calls from the browser go through `src/lib/api-client`.** A component never calls `fetch` directly. Client-side data uses one query library (TanStack Query) with query keys from constants.
5. Reuse the shared components in `src/components`. Do not restyle the same thing twice; add a variant instead.
6. Forms: React Hook Form + the Zod schema from `src/schemas`. Show field errors next to the field and the server error message above the form.
7. **One root `loading.tsx` and one root `error.tsx` in `src/app` cover every route**, plus an empty-state component for lists. Never leave a blank screen. Add a nested `loading.tsx` / `error.tsx` only when a view needs a distinct skeleton or error UI.
8. **Responsive, mobile-first.** It MUST work at 375 px, 768 px and 1280 px with no horizontal page scroll.
   - Touch targets at least 44 px high on phones; form fields 16 px text (stops iOS zoom).
   - Tables keep their columns on small screens and scroll sideways, with a visible hint. Do not turn rows into cards.
   - Use `dvh`, safe-area padding and container queries where they fit.
   - Respect `prefers-reduced-motion`.
9. **Accessible by default:** real `button` / `a` / `label` elements, visible focus, text contrast, `alt` text, keyboard-usable dialogs and menus.
10. Use `next/image` for images and `next/font/local` for fonts. Set `width`/`height` to avoid layout shift. **Poppins is the only font** (files in `src/app/fonts`, weights 400, 500, 600 and 700, used through `font-sans`). Do not add another font or load one from Google Fonts.
11. Styling: Tailwind classes plus design tokens from `src/app/globals.css`. No inline `style={{}}` for static styles, no hard-coded colours or spacing outside tokens.
12. No dead exports. Remove what nothing imports.
13. **Buttons always show a pointer cursor** (`cursor: pointer`) when enabled. `globals.css` sets this once; do not override it.
14. **Password fields use `PasswordInput`,** which shows and hides the value with eye icons, never with words.
15. **A button that calls the server shows its progress** (for example "Logging out…") and stays disabled until the call ends.
16. **Log out asks for confirmation** with `ConfirmDialog`.

### 9.1 Website (`src/app/(website)`) only

1. Every public page exports `generateMetadata` (title, description, Open Graph). Titles and descriptions come from messages data, not inline strings.
2. Prefer static generation / ISR for content pages. Next 16 requires `revalidate` to be a literal at build time; keep the value documented where it is set. Do not make a page dynamic by accident (reading cookies/headers).
3. Provide `sitemap.ts`, `robots.ts` and a proper `not-found.tsx` in `src/app`.
4. Keep the client JS small: lazy-load heavy widgets with `next/dynamic`; no large libraries for small jobs.

### 9.2 Admin panel (`src/app/(admin)`) only

1. Every admin page lives under `(admin)`, inherits `robots: { index: false, follow: false }` from its layout, and is guarded by `src/proxy.ts`.
2. Role/permission checks use the shared role constants in `src/constants/enum.ts`. The sidebar hides what a role cannot open **and** the API still rejects it (section 7.7).
3. List pages use one shared data-table pattern: server-side pagination, sorting, search, filters kept in the URL query string. Default 10 rows; the options are 10, 25 and 50. The first column after the checkbox is `S.No.`, which continues across pages.
4. Destructive actions (delete, bulk update) ask for confirmation and say exactly what will be affected.
5. After a successful mutation, show a toast and refresh only the affected data (invalidate that query key).

### 9.3 Shared components: build once, reuse

| Folder                | Components                                                                                                                                                                                                                              |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components/overlay`  | modal, confirm-dialog, drawer, dropdown-menu, popover, toast                                                                                                                                                                            |
| `components/form`     | form-field, text-input, password-input, textarea (with counter), select, search-select, option-list, picker-trigger, multi-select, date-picker, time-picker, day-picker, toggle, checkbox, segmented-control, image-upload, file-upload |
| `components/data`     | data-table, pagination, status-tabs, search-input, table-skeleton, card-grid-skeleton, bulk-action-bar, status-badge, empty-state, sortable-grid                                                                                        |
| `components/layout`   | sidebar, topbar, breadcrumb, page-header, stat-card, stepper                                                                                                                                                                            |
| `components/feedback` | alert, form-error, skeleton                                                                                                                                                                                                             |
| `components`          | button (exists)                                                                                                                                                                                                                         |

1. Features MUST use these. They MUST NOT build their own popup, dropdown, picker or table.
2. Search this list and the folder before creating a component. Add a variant instead of copying one.
3. Shared components do not fetch data, import from `src/features` or hold business text; they receive props.
4. Form controls work with React Hook Form (`value`, `onChange`, `error`, `disabled`).
5. Modals and drawers trap focus, close on Esc and return focus. Menus and pickers work with the keyboard.
6. Pickers exchange plain strings: date `YYYY-MM-DD`, time `HH:mm`. Display format and `Asia/Kolkata` conversion live in one helper, `src/lib/date.ts`.
7. A third-party UI library is imported only inside `src/components`, so it can be replaced in one place.
8. Build the components a module needs before building that module's screens.
9. **A dropdown whose options come from the API uses `SearchSelect`** and never loads the whole list:
   - it shows the first 10 options (`DROPDOWN_PAGE_SIZE`), requested only when it is opened;
   - it has a search box; searching runs on the server (debounced by `SEARCH_DEBOUNCE_MS`) and returns at most 10 matches, never a filter over an already loaded list;
   - the API validates the query with `optionsQuerySchema` (which rejects a larger `pageSize`), orders the rows and returns `meta.total`, so the list can say there is more;
   - the chosen option stays shown even when it is not among the 10;
   - a searched column that can grow large has an index that suits the search (for "contains" text search, a trigram index).

   Short fixed lists (statuses, channels, date ranges, page sizes) use `Select` (`variant="filter"` above a list).

10. **No native `<select>`, `type="date"` or `type="time"`.** Use `Select`, `SearchSelect`, `DatePicker` and `TimePicker`. Every dropdown opens through `usePopover`, so a modal or drawer cannot cut it off.
11. **Loading is shown with `Skeleton`,** shaped like what is coming (list rows, drawer fields, dropdown options), never a bare "Loading…".

### 9.4 Route protection: deny by default

1. Every page and API route is protected unless it is on the public list in `src/constants/paths.ts`.
2. Public now: `/login`, `/forgot-password`, `/reset-password`, their auth API routes, the `/` placeholder, `/robots.txt`, `/sitemap.xml` and `/api/v1/health` (see item 6). Website routes are added to the list when the website starts.
3. `src/proxy.ts` matches all routes except static assets and verifies the Supabase session. A cookie merely existing is not enough.
4. Every admin route handler and Server Action also calls one shared `requireAdmin()` (session, active admin, role). The proxy alone is not security.
5. Signed out: a page redirects to `/login?next=…`; an API returns 401 in the standard envelope. `next` MUST be a path on this site.
6. Service-to-service routes (`/api/v1/health`) keep `requireInternalAccess`.
7. Each new route is tested signed out before it is called done.

## 10. Testing and tooling

1. **Lint and format** with the repo's pinned versions (ESLint + Prettier configured at the root). Format only the files you changed.
2. **Type check** must pass: `pnpm typecheck` (`tsc --noEmit`).
3. Unit-test services and pure helpers (Vitest). Test the business rule, not the framework.
4. Every bug fix gets a test that fails before the fix and passes after.
5. Critical user flows (login, create/edit in admin, main public journey) SHOULD have a Playwright test.
6. Run the full suite with `pnpm test`; for one area use `pnpm exec vitest run <path>`. There is no Turborepo filter in this repo.
7. Commits are small and focused, with a clear message (`feat(api): add invoice export`). Nothing is committed or pushed unless asked.
8. Dependencies are pinned in the single root `package.json` and installed with pnpm.

## 11. How the AI should work

1. **Read first.** Open the files you will change and search for existing helpers, constants, messages and components before writing code.
2. **Put code in the right place.** Before creating a file, say which folder under `src/` and which layer it belongs to (sections 2 and 4).
3. **Small steps.** One responsibility per change; verify after each step.
4. **Refactoring = no behaviour change.** Prove it by comparing old and new output on the same input.
5. **Ask first** about anything destructive or ambiguous: deleting data, renaming or dropping a database column, changing a public API shape, changing auth/permission rules, moving code between the website and admin groups, or adding a new major dependency.
6. **Do not touch** files marked out-of-scope for the task, and do not edit generated files (`.next/`, `src/lib/database.types.ts`, lockfile by hand).
7. **Report honestly:** what changed, what was verified, what was skipped and why.

## 12. Done checklist (the AI MUST run this and report it)

- [ ] New/changed files are in the correct folder and layer; no client component imports `src/lib/supabase`; no cross-route-group import (section 2.3).
- [ ] Every new/changed file ≤ 300 lines, every function ≤ 40 lines, every component ≤ ~150 lines.
- [ ] No duplicated logic; existing helpers/components were searched for first.
- [ ] No file split before the size limit needs it; no needless nested functions; no nested loop over growing data (section 3.1).
- [ ] No magic numbers/strings; constants and messages are grouped in the single shared files, not duplicated per module.
- [ ] Schema-derived types come from `src/schemas`, envelope types from `src/types`; no `any`; Zod validation at every boundary.
- [ ] Permission check present in every route handler / Server Action; admin routes guarded by `src/proxy.ts`.
- [ ] Every new route is protected or on the public list, and was tried signed out (section 9.4).
- [ ] Popups, dropdowns, pickers and tables come from `src/components`; no one-off copies (section 9.3).
- [ ] Dropdowns filled from the API load 10 options first and search on the server (section 9.3, rule 9).
- [ ] Dropdowns, date and time inputs are the shared pickers, and lists and drawers show skeletons while loading (section 9.3, rules 10 and 11).
- [ ] No raw SQL, no query in a loop, lists are ordered newest first and paginated (section 8, rule 5).
- [ ] No secret or personal data in code/logs; env read through `src/lib/env.ts` only.
- [ ] Passwords and other typed secrets are sent only in a `POST` body, never in a URL or log (section 7.14).
- [ ] No unused env variable; `.env.example` lists each used one with a fake value.
- [ ] Buttons that call the server show progress; log out and destructive actions ask for confirmation.
- [ ] Frontend: Server Component by default; single root loading/error exist and nested ones only where justified.
- [ ] Frontend UI checked at 375 / 768 / 1280 px, keyboard focus visible.
- [ ] No dead code, unused imports/exports, or commented-out code left.
- [ ] `pnpm lint`, `pnpm typecheck` and `pnpm test` pass for the changed code (paste the result).
- [ ] Old behaviour verified unchanged (same output for same input) for anything refactored.
- [ ] Nothing committed or pushed unless I asked.
