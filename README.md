# Change & X Fit Sales CRM

A private sales CRM for one user. It manages two separate academies: Change Fitness Academy
(CrossFit) and X Fit (calisthenics). Read `CLAUDE.md`, `DESIGN.md`, `docs/DOMAIN.md` and
`docs/PHASES.md` for the rules and the plan.

## First time on a new computer

```
npm install
npx playwright install chromium
```

## Run it

```
npm run dev
```

Then open http://localhost:3000.

## Scripts

| Script                 | What it does                                           |
| ---------------------- | ------------------------------------------------------ |
| `npm run dev`          | Local app on http://localhost:3000                     |
| `npm run build`        | Production build                                       |
| `npm run lint`         | ESLint, zero warnings allowed                          |
| `npm run typecheck`    | TypeScript check                                       |
| `npm run format`       | Prettier, fixes the files                              |
| `npm run format:check` | Prettier, only checks                                  |
| `npm run test`         | Unit and component tests (Vitest), once                |
| `npm run test:watch`   | Vitest, keeps running                                  |
| `npm run test:coverage`| Tests with a coverage report                           |
| `npm run test:e2e`     | Browser tests (Playwright), phone and desktop          |
| `npm run check`        | format:check + lint + typecheck + test (before commit) |

## Folders

```
src/app/            pages (Next.js App Router)
src/components/ui/  small reusable parts
src/components/     screen parts
src/features/<x>/   one folder per feature
src/lib/            shared rules: phone, ids, money, dates
supabase/migrations SQL migrations (later phase)
tests/e2e/          Playwright tests
```

## Secrets

Copy `.env.example` to `.env.local` and fill it in. `.env.local` is never committed.

## Login (Phase 4)

- One owner signs in with email and password. Nobody else can use the CRM.
- Supabase settings go in `.env.local` (see `.env.example`).
- The owner is the user listed in the `app_owner` table. Without that row, every private page
  sends the user back to the login page with "This account is not allowed".
- To run the signed-in browser tests, set `E2E_EMAIL` and `E2E_PASSWORD` in your terminal first.
  Without them those tests are skipped.

## Database (Phase 3)

- SQL files are in `supabase/migrations`. Never edit one that was already applied: add a new one.
- Rule tests: `supabase/tests/database-rules.sql`. Run the whole file in the Supabase SQL editor.
  It rolls everything back at the end.
