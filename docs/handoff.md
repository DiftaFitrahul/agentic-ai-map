# Handoff: Rexma (agentic-ai-map)

Written 2026-12-29 21:58 WIB. Every claim below was true at that moment, but things may have moved on. Check git state, branches and GitHub issues before acting on any of it.

## The project in one line

A Next.js + Mastra + Postgres chat assistant that builds interactive Maps and Pages. The user is learning by building, following `docs/guides/days-1-to-3-guide.md` and `docs/guides/days-4-to-5-guide.md` (Days 1–5 are done). The guides call the app "Atelier"; in this repo it's named Rexma (rexma_agentic). That difference is intentional, so don't flag it. Long-term goal: an agentic WebGIS builder plus PDF Reports of spatial Analyses.

## Read first

- `AGENTS.md`: project rules (tests first, `npm run check` must pass, never `allow-same-origin`, no `innerHTML` for user/file/AI text, ask before adding a dependency). Its map rules matter for the next work: a new kind of step goes through `map.schema.ts`, `applyStep`, `describeStep`, the player, `checkMap`, with a test for each; saved maps stay readable forever (only add optional fields); published maps point to one fixed version; every map shows its data attribution.
- `GLOSSARY.md`: the domain language, agreed in a grilling session today. Use these terms exactly (Map, Map Update, Map Version, Step, Sketch, Dataset, User Dataset, Rexma Dataset, External Dataset, Finding, Analysis, Report, Subscription…).
- `docs/adr/0001-model-written-data-is-a-sketch.md`: the one decision recorded so far.
- `docs/agents/issue-tracker.md` and `docs/agents/domain.md`: issues go to GitHub Issues on `DiftaFitrahul/agentic-ai-map` via `gh` (it is installed and logged in).

## Current state

- **Branch:** `main-with-skills`. Recent commits: `398dfbf` (finish day 5), `9f65991` (null-layout fix), `1789e03` (skills).
- **Uncommitted:** the `AGENTS.md` edits (Agent skills and Maps sections, new rules), plus new `GLOSSARY.md`, `docs/adr/`, `docs/agents/` and this `docs/handoff.md`.
- **GitHub:** no open issues.
- `AGENTS.md` says to read `docs/map-agent-plan.md` before map work, but that file doesn't exist.
- The user commits themselves; don't commit unless they ask.
- **Last known test status:** `npm run check` passed (72 tests) and `npm run test:e2e` passed (17 tests), before the skills commit.

## What was done this session (it's already in commits; listed for context)

- Reviewed Days 3–5 against the guides and fixed what didn't match, adding tests along the way.
- Fixed the bug where a Map Update with `layout: null` was saved but not played live. Mastra drops `null`s on the server, but the browser received the raw input. The fix is `parseMapRequest` in the maps feature schema, which mirrors Mastra's rule. See commit `9f65991`.
- Moved the e2e specs into `tests/e2e/` (where Playwright now looks), and fixed flaky sign-up tests caused by Better Auth's limit of 3 sign-ups per 10 s per IP. The helpers fake a different IP for each sign-up.

## Open / next

- **Spec not written yet:** "every Map visibly labels its Sketches", which comes from ADR 0001. Note that the `AGENTS.md` rule "a saved map must stay readable forever" applies: a Sketch marker on a source must be an optional field, and maps saved before it existed must read as Sketches. The user said "not now", so don't publish anything until they ask. Proposed test seams: (1) `handleChat` integration tests with the fake model, checking that saved sources are always Sketches even if the model claims otherwise; (2) the map player browser spec, checking for a "Sketch" notice and a "Sketch" tag in popups. The repo has no `ready-for-agent` label yet; creating one needs the user's OK.
- **Gaps between code and glossary:** there are no Datasets (so everything on a Map is a Sketch, and nothing says so), no Subscription (one Daily Limit for everyone), and no Analysis or Report yet.
- **Known leftovers:**
  - There are two `signUp` helpers: `tests/e2e/sign-up.ts` ends on the welcome page, `tests/e2e/helpers.ts` ends inside a chat. Merging them is worth doing.
  - `package.json` has `^27.6.0` for `@maplibre/maplibre-gl-style-spec`. It should match MapLibre's own version exactly, but pinning it is a dependency change, so ask first.
  - The unused-variable lint warnings left are in `.github/modernize/...` only.

## Environment gotchas

- **Local Postgres runs in Docker via Colima.** After a reboot, run `colima start && docker compose up -d --wait`, or every test fails with ECONNREFUSED on port 5432. Tests use the local `rexma_agentic_test` database.
- **The dev database is a cloud Neon database** (`DATABASE_URL` in `.env.local`; never copy its value anywhere). `npm run dev` writes real data there. `.env.local` also sets a real OpenAI model and `DAILY_MESSAGE_LIMIT = 20`. Use `MODEL_CHAT=fake npm run dev` for free, predictable runs.
- **Env lines are written `KEY = value` with spaces,** so `source .env` in a shell fails. Use `node --env-file=.env.local`.
- **This Next.js version has `cacheComponents` on.** Hooks that read the URL (`usePathname` and friends) must sit inside `<Suspense>`, or `next build` fails. Read `node_modules/next/dist/docs/` before writing Next code.
- **The fake model** lives in `src/shared/ai/fake-brain.ts` (scripts chosen by regex). It has scripts for maps, a broken map, null/empty-layout fills, and pages/publishing.

## Suggested skills

- `tdd`: for any new behaviour; `AGENTS.md` requires a failing test first.
- `to-spec`: when the user asks for the Sketch-label spec (or another feature).
- `to-tickets`: to split a spec into GitHub issues.
- `domain-modeling` or `grill-with-docs`: when new terms come up (Datasets, Analyses and Reports aren't built yet).
- `mastra`: before changing tools, agents or approvals.
- `maplibre-source-wiring` / `maplibre-cartography`: for player or map-styling work.
- `supabase-postgres-best-practices`: before any `*.table.ts` or migration change.
