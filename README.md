# UPSC Coaching Center

One Next.js app that serves the public website, the admin panel and the backend
API from a single repo and a single deployment.

- `/` — public site (SEO, ISR)
- `/login`, `/dashboard` — admin (noindex, guarded by `src/proxy.ts`)
- `/api/v1/*` — backend Route Handlers
- `src/modules`, `src/lib`, `src/schemas`, `src/types` — shared layers

Read `docs/code-rules.md` before making any change, and `stack.md` for the
technology choices and versions.

## Commands

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm build
pnpm lint
pnpm typecheck
pnpm test
```
