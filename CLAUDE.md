# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

matricula.tech (formerly Atlas Educação): a login-gated web app positioned as the technology hub for people who work with school enrollment in Brazil. The product name is always written lowercase, like the domain. The repository, the Vercel project, the feed User-Agent and internal identifiers (`atlas.json`, `atlas-data.ts`, `askAtlas`) still carry the old name; do not rename them as part of unrelated work. The functions come out of one institution profile ("a leitura da escola"): Descubra (the day's reading, the market and the news on one page), Assistente, Lugar, Ações, Marketing and Ferramentas. `/` is a public landing page; everything else needs a session. All UI copy, docs, code comments and commit messages are in Brazilian Portuguese; keep new text in Portuguese.

Stack: Next.js 16 (App Router, Cache Components) + TypeScript + Tailwind v4, Supabase (Postgres, Auth, one Edge Function), and a small Python pipeline that loads indicator data.

## Commands

```bash
npm run dev              # needs .env.local (copy .env.example)
npm run lint
npm run typecheck        # next typegen + tsc; PageProps/LayoutProps come from typegen
npm test                 # vitest, all tests
npx vitest run tests/feed.test.ts -t "parseFeed"   # one file / one test
npm run build

cd pipeline
.venv/Scripts/python -m pytest -q                              # pipeline tests
.venv/Scripts/python -m pytest tests/test_pipeline.py::test_literal_escapes_quotes
.venv/Scripts/python -m atlas_pipeline seed --out ../supabase/seed.sql   # regenerate the seed
.venv/Scripts/python -m atlas_pipeline escolas --year 2025 --matriculas <Tabela_Matricula.csv> --catalogo <pasta com os CSV do Catálogo>
.venv/Scripts/python -m atlas_pipeline ibge --until 2025                   # nascimentos e IPCA de educação
```

There is no local Supabase (no Docker/CLI on this machine). Development runs against the hosted project `xgqtripnkdiszetqghau`, which already has the migration, the seed, the `ingest-feed` function and the cron job applied. Schema changes go through the Supabase MCP connector with that project id; keep `supabase/migrations/` and `supabase/setup/` in step with what you apply.

`next dev` started in the background on Windows leaves an orphan `node ... start-server.js` after the task is stopped. Check the port and stop that PID before starting another.

## Next.js: read the bundled docs first

This Next.js version differs from older ones (see `AGENTS.md`). Before writing Next code, read the relevant guide in `node_modules/next/dist/docs/`. Things that already bit this project:

- `cacheComponents` and `partialPrefetching` are on. Anything that reads cookies, `params` or `searchParams` must render inside `<Suspense>`. Pages are sync shells that pass the `searchParams` promise to an async child.
- Middleware is `src/proxy.ts` (not `middleware.ts`).
- `createClient()` in `src/lib/supabase/server.ts` calls `await io()` after `cookies()`. Supabase Auth reads `Date.now()`, and with Partial Prefetching cookies resolve during prefetch prerenders too, so without `io()` every page errors with "unstable value Date.now() while prerendering". Do not remove it.
- Client components that call `usePathname()` are wrapped in `<Suspense>` with a `*View` fallback that renders the same nav with no active item.

## Architecture

### Auth and data access

- `src/proxy.ts` → `src/lib/supabase/proxy.ts` refreshes the session and does the optimistic redirect to `/entrar`. It is not the security boundary.
- `getCurrentUser()` (`src/lib/auth.ts`) verifies the token with `getClaims()` and redirects when there is no session. Every function in `src/lib/data/*` and every Server Action calls it first.
- The database is the real boundary: every table has RLS, nothing is readable by `anon`, reference and feed tables are read-only for `authenticated`, and `saved_stories` is owner-only.
- The app only ever uses the publishable key. There is no service-role key in the Next app.
- Display name lives in `user_metadata.full_name`. It is user-editable, so never use it for authorization.

### The school reading (`src/lib/escola/`)

The product logic came from the Grok-built prototype (it was the TanStack app on `main` before this rewrite) and was ported as is. Treat the rules and the Portuguese copy in these files as the owner's domain decisions: fix bugs, do not rewrite the reasoning.

- `account.ts` (profile shape, option lists, plans), `lugar.ts`, `acoes.ts`, `marketing.ts`, `ferramentas.ts`, `memory.ts`, `fontes.ts`, `agent.prompt.ts` are pure. `territorio.ts` and `lugar.ts` import `src/data/territorio.json` (1.1 MB, 5,571 municipalities, Censo Escolar 2025) and are marked `server-only`; never import them from a client component. Vitest aliases `server-only` to a stub.
- `getSchool()` in `src/lib/data/school.ts` builds the whole reading (place, actions, marketing plan, tools) once per request from the profile and the agent memory. The four views in `src/components/escola/views.tsx` only render it. `requireSchool()` redirects to `/instituicao` when there is no profile.
- `atlas-data.ts` is a static copy of the national figures used by the rules and by the analyst's dossier. The database is loaded from `data/curated/atlas.json`. `tests/escola.test.ts` fails if the two diverge, so a number change must be made in both.
- The assistant is described in its own section below. The reply must end with `Fontes:` and `Seguir:` lines, parsed by `splitReply`. Threads are rows in `chat_threads` with a jsonb `messages` array (text only: thinking and tool blocks are never stored or replayed).
- User-owned tables (`institution_profiles`, `plan_intents`, `agent_memory`, `chat_threads`, `saved_stories`) are owner-only by RLS, keyed by `auth.uid()`.
- Plans only record an intent (`plan_intents`, status `aguardando_provedor`). There is no payment provider.

### Lugar: competitors, incoming cohorts, tuition (`/lugar/*`)

`/lugar` has four tabs (`lugar-tabs.tsx`): the owner's age-vs-enrollment reading, plus three readings added on top of new data. The rules are pure modules in `src/lib/escola/`; the views are in `src/components/escola/lugar-views.tsx`.

- **Data files are generated, never edited by hand.** `pipeline/atlas_pipeline/escolas.py` builds `src/data/escolas/<UF>.json` (one row per school with enrollment, 178,766 schools, 18 MB) and `src/data/territorio.json` from the INEP enrollment table; `ibge.py` builds `src/data/nascimentos.json` and `src/data/ipca-educacao.json` from the IBGE API. The module docstrings say where each input comes from. The sum of the schools equals the municipal file, which equals the national total (46,018,380); `tests/lugar.test.ts` checks it.
- `escolas.ts` reads the per-state files from disk with `fs` and caches them in memory (importing 18 MB of JSON would make `tsc` infer 180k tuples). They reach the Vercel functions through `outputFileTracingIncludes` in `next.config.ts`; a new route that needs them is covered by the `/*` key.
- Coordinates come from the INEP Catálogo de Escolas, exported by hand one region at a time (the portal caps exports at 100k rows). About 81% of schools have one. A school without coordinates is invisible to any radius, and the UI says how many are in that situation.
- `concorrencia.ts`: with the profile linked to a census school that has coordinates, the reading is a radius around it (other municipalities of the same state included); otherwise it is the whole municipality. Only the stages of the profile's teaching level count. Higher education is not in the school census.
- The link is `institution_profiles.inep_code` (optional, set by `linkSchool`). It is read separately from the profile (`getSchoolCode`) so the owner's `Profile` shape is untouched; a code from another city than the profile's is ignored.
- `chegada.ts` turns births (IBGE Registro Civil, by mother's municipality) into entry cohorts: born in year N, enters preschool in N+4, 1st grade in N+6. `reajuste.ts` reads the IPCA education items for the surveyed area of the profile's state (16 areas; elsewhere Brazil).
- Colours shared by server and client components live in a plain module (`CORES_REDE` in `concorrencia.ts`): a constant exported from a `"use client"` file arrives undefined in a server component.

### Assistant (`src/lib/assistente/`, `/api/assistente`)

The assistant calls Claude through the official `@anthropic-ai/sdk` (Messages API, beta namespace for server-side refusal fallbacks). Read the `claude-api` skill before changing request shapes: this API changes often.

- `askAtlas()` in `ask.ts` does everything that needs the request (session, thread, budget check, context) and returns a `run(emit, signal)` that streams. The route sends NDJSON events (`status`, `delta`, `reset`, `done`, `error`); `chat-screen.tsx` reads them. `run` executes after the response has started, so it must only use the Supabase client it was given, never `cookies()` or the `src/lib/data/*` getters.
- One question is a manual tool loop of at most `MAX_STEPS` model calls. Tools are in `tools.ts`: `consultar_dados_escola` (the `school_data_query` SQL function, SECURITY INVOKER, whitelisted dimensions), `consultar_municipio` (with births per year), `consultar_indicador`, `buscar_noticias`, `guardar_memoria` (which replaced the old second "learn" call), `consultar_escolas` (schools of a city or of a radius around an INEP code) and `consultar_reajuste` (IPCA education). Tool order is fixed and the list is the same for every user, because tools open the cached prefix.
- The system prompt is three blocks, most stable first: owner prompt + dossier (cached, shared by all accounts), the school reading (cached), then memory, data summary, news and today's date (not cached). Do not put anything volatile in the first two.
- Model and effort come from `ANTHROPIC_MODEL` (default `claude-opus-5-5`) and `ANTHROPIC_EFFORT` (default `medium`). Thinking is adaptive; do not send `budget_tokens`, `temperature` or a forced `tool_choice`: current models reject them.
- Spend control lives in the database (`ai_limits`, `ai_usage`, functions `ai_usage_begin/finish/summary`). `begin` checks the limits and reserves a cost before any model call; `finish` replaces it with the real cost from `pricing.ts`. Both require `AI_USAGE_SECRET`, whose SHA-256 is in `ai_limits.server_secret_hash`: the app only has the publishable key, so without the secret any signed-in user could write usage rows. Never print or log that secret, and never grant API roles direct access to those two tables.
- Voice input is browser speech recognition (`use-dictation.ts`); Claude's API takes no audio.
- In `chat-screen.tsx` the stop and send buttons have distinct `key`s on purpose: without them React reuses the element and clicking stop resubmits the form.

### Integrations (`src/lib/integracoes/`, `/api/v1/[dataset]`)

Institutions push their own data through a REST ingestion API; the assistant then answers from it.

- `POST /api/v1/{turmas|matriculas|interessados|cobrancas}` with `Authorization: Bearer <key>`. The route validates with the zod contract in `schema.ts` (field names are Portuguese on purpose: they are the public API), then calls the `ingest_records` SQL function with the publishable key. That function is `SECURITY DEFINER` and callable by `anon` by design: the API key (stored only as a SHA-256 hash in `integration_keys`) is the authentication, and it always writes to the key owner's account. `/api/v1` is a public path in the proxy.
- Privacy rule: the canonical tables (`school_classes`, `school_enrollments`, `school_leads`, `school_invoices`) have no name, document or contact columns, and zod strips unknown fields. Do not add identifying columns or a raw payload column without the owner asking.
- `school_data_summary()` (SECURITY INVOKER, so RLS scopes it to the caller) returns every aggregate the app and the assistant use. `/dados` renders it; `dataBrief()` in `summary.ts` turns it into text for the system prompt, with `DATA_RULES`. The model receives aggregates, in the summary or through the `school_data_query` function; individual rows are never sent.
- The owner also asked for OAuth connectors to specific systems. None exist yet (`integrations.kind` already allows `oauth`): each needs app credentials at the provider, which the owner has not supplied.
- There is no rate limiting on the ingestion route yet.

### Market data

Nothing numeric is hardcoded in the Mercado UI. The flow is:

`data/curated/atlas.json` → `pipeline` (validates, emits idempotent upsert SQL) → `supabase/seed.sql` → tables `indicators` + `observations` → `src/lib/data/market.ts` → pure helpers in `src/lib/market/*` → section components in `src/components/market/sections/*`.

- An observation is one value per (indicator, territory, year, dimension). `dimension` is free text (`total`, `publica`, `ead`, `anos_iniciais`…).
- Series have gaps (higher-ed has 2015, 2018, 2020, 2022–2025). Use `previous()` for "the prior point", never `year - 1`, and expect `valueOf()` to return `undefined`.
- Page headlines are computed from data in `src/lib/market/headlines.ts`. If a number changes in the database, the sentence changes with it.
- `status` (`oficial`, `aproximado`, `estimativa`, `reconstrucao`) is surfaced in chart footnotes via `statusNote()`.
- `supabase/seed.sql` is generated. To change a number, edit `atlas.json` and regenerate; CI diffs the two.

### Feed

- `supabase/functions/ingest-feed/` is a Deno Edge Function, excluded from the Next build and from ESLint. It is called by pg_cron every 20 minutes (`supabase/setup/schedule_ingest.sql`), authenticated by a Vault secret checked through `public.verify_ingest_secret()`; it is deployed with JWT verification off.
- `feed.ts` in that folder is pure logic with no Deno or Node APIs, so `tests/feed.test.ts` imports it directly. Keep it that way. `index.ts` holds the Deno and database code.
- Articles from different sources become one story when the Jaccard similarity of their title tokens is ≥ 0.42, against stories from the last 72 hours.
- Feed quirks already handled and tested: Agência Brasil puts the photo in `<imagem-destaque>` and a 1×1 tracking pixel in the description; G1 mixes CDATA and plain text in `<description>` and carries the real summary in `<atom:subtitle>`.

### UI

- `/descubra` is the home screen after sign-in (`HOME_PATH`). It merged the old Hoje, Feed and Mercado pages at the owner's request: `/hoje`, `/feed` and `/mercado` redirect to it (`next.config.ts`), and the market drill-downs stay at `/mercado/*`. Do not split it back into separate nav items.
- The Brazil map (`src/components/market/brazil-map.tsx`) draws `src/data/brasil-ufs.json`, generated from the IBGE mesh API by `scripts/build-brasil-map.mjs`. Its numbers are `ufTotals()` (all 27 states, Censo Escolar 2025), prepared by the pure helpers in `src/lib/market/uf-map.ts`. Colour is one hue, light to dark, in quantile classes; the state `<select>` and the table view are the keyboard and screen-reader path, so keep them.
- The desktop sidebar must fit the viewport without scrolling (owner's request): nav items shrink on short screens and the conversation list shows only what fits (the rest wraps into a clipped column; the full list is `/conversas`). It collapses to an icon rail: the state is `data-sidebar="rail"` on `<html>`, restored before first paint by the inline script in the root layout, and styled with the `rail:` variant (always as `lg:rail:`, so the mobile drawer is never affected).  The command palette (`src/components/shell/command-palette.tsx`, Ctrl K, ⌘K or `/`) replaces the old search field; `/busca` still shows full results.
- The app header uses `backdrop-blur`, which makes it the containing block for `position: fixed` descendants. Full-screen layers opened from the header (palette, mobile drawer) must render through `createPortal(..., document.body)`.
- Blocks use the `card` utility (border plus a faint shadow); add `card-link` only when the whole card is a link. Motion is limited to responses to user actions (`pop-in`) and one entrance sequence on the landing (`rise`).
- Design tokens are in `src/app/globals.css` (`@theme`). The green sidebar is the brand element; chart series colors are a validated colorblind-safe set and are assigned per entity in `src/lib/market/presentation.ts`, not per position.
- Deltas use neutral ink, not red/green: enrollment going up or down is not good or bad by itself.
- Every chart sits in `ChartCard`, which requires a `table` with the same data (the Gráfico/Tabela toggle).
- Do not apply `tabular-nums`: in Schibsted Grotesk it also widens commas and periods.
- Story images are plain `<img>` through `StoryImage`, which hides failed or tiny images.
