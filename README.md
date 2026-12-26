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

## Admin sign-in setup

1. Copy `.env.example` to `.env` and fill in the project URL, the publishable key and the secret
   key (one `KEY=value` per line).
2. Apply `supabase/migrations` with `pnpm exec supabase db push --db-url "<SUPABASE_DB_URL>"`.
3. In the Supabase dashboard under Authentication:
   - turn off new user sign-ups;
   - set the minimum password length to 8, and the required characters to "lowercase, uppercase
     letters, digits and symbols";
   - keep "Secure password change" off (the app already asks for the current password);
   - set the Site URL to the address of this app;
   - paste `supabase/templates/recovery.html` into the "Reset password" email template.
4. Create the first admin with `pnpm admin:create`.
5. Run `pnpm dev` and open `/login`.
