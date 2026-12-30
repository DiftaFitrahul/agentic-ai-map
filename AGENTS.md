# MapidAgenticAi

A chat agent that builds maps and web pages. Next.js, Mastra, Postgres, MapLibre.

## Commands

- `npm run check`: types, lint and tests. Run it after every change. It must pass.
- `npm run test:e2e`: browser tests. Run it when the chat or publishing flow changes.
- `npm run db:generate`, then `npm run db:migrate`: after editing a `*.table.ts` file.

## Where code goes

- `src/app`: routes only. No business logic.
- `src/features/<name>`: one folder per feature. Others import only its `index.ts` (safe in the
  browser) or `server.ts` (server only).
- `src/mastra`: agents and tools. Tools call features. They hold no SQL.
- `src/player`: the map player, a separate bundle in a sandboxed iframe. It uses only `src/shared`.
- `src/shared`: used by two or more features. Imports nothing from the folders above.

## Rules

- Validate every outside input with Zod: requests, forms, tool input, environment.
- The user id comes from the session, never from a request body or a tool input.
- Every query on user data filters by `userId` in the same statement.
- Actions that publish, delete, send or pay need `requireApproval: true`.
- The agent changes a map only through steps, never with code. A new kind of step goes through `map.schema.ts`, `applyStep`, `describeStep`, the player, `checkMap`, and a test for each.
- A saved map must stay readable forever. Add optional fields. Never rename or remove one.
- A bug fix starts with a failing test.

## Tests

Every change that adds or changes behaviour ships with its tests, in the same change. Write them
without being asked. Pick the cheapest test that would catch the bug:

- Unit (Vitest, `*.test.ts` next to the code): pure logic such as parsing, mapping and decisions.
  Move logic out of components and hooks into plain functions so it can be tested this way.
- Integration (Vitest with the test database): repos, server actions and route handlers. Every
  query on user data gets a test that another user cannot read, change or delete it.
- Browser (`npm run test:e2e`): only the few flows that must never break, such as sign in, send
  a message and delete a chat. Specs live in `tests/e2e/`; each test signs up its own user.
- A test must fail when the code it guards is removed. Check this once before calling it done.
- Tests never call a real AI model. Use `MODEL_CHAT=fake`.

## Never

- Use `any`, or silence a lint rule to make a check pass.
- Add `allow-same-origin` to anything that shows AI-written HTML.
- Edit files in `drizzle/` by hand, or change a migration that was already deployed.
- Put text from users, files or the AI into a page with `innerHTML`.
- Add a dependency without asking.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Working

- New behaviour starts with a failing test. These test rules win over any skill.
- At the start of a session, read `docs/handoff.md` if it exists.
- Before work on maps, read `docs/map-agent-plan.md`.

## Agent skills

### Issue tracker

Issues and specs live in GitHub Issues for `DiftaFitrahul/agentic-ai-map`, via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root, created when first needed. See `docs/agents/domain.md`.

## Maps

- The agent never writes JavaScript for a map. It sends steps that match `mapStepSchema`
  .
- Check every step on the server, with Zod and the MapLibre style validator, before saving it.
- Published maps point to one fixed version. Never publish "the latest"
  .
- Every map shows its data attribution.
