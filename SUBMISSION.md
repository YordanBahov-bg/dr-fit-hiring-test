# Submission — Dr.Fit Hiring Test

**Branch:** `fix/recipe-issues-and-search` · **PR:** #17 (draft) → upstream `main`
**Recording:** ⚠️ **Lost — please read.** My Loom for Mac crashed silently partway
through and all of the recordings were gone by the time I noticed; I have no usable
full-session capture to share. I know the recording is a core requirement and I'm not
trying to skip it — it genuinely failed on me. In its place, the evidence of *how* I
worked is: a commit history split one-per-issue with detailed messages, this summary and
the `docs/` proposals documenting my investigation and decisions, and the verification
notes below. **I'm glad to do a live screen-share walkthrough, or re-record the
investigate→fix→verify flow against this branch, whenever suits you.**

All three reported issues are fixed and the requested feature is built. Each bug was
**reproduced before fixing and verified after** (Go tests + iOS simulator). One commit per
concern. Beyond the task I also wrote architecture / production / design-system analysis
under [`docs/`](docs/) — see [§7](#7-anything-else-bonus).

`backend/data/recipes.json` was treated as read-only, as instructed.

---

## 1. What I found & changed (one commit each)

| Commit | Issue | Root cause | Fix — where & why |
|--------|-------|-----------|-------------------|
| `73e5040` | **#3 API** | `GET /recipes/:id` returned **HTTP 200 + body `null`** for a missing id (`handlers/recipes.go` — `c.JSON(found)` with a nil pointer). A client checking only `res.ok` couldn't tell "not found" from a hit. | **Backend** → `404 {"error":"recipe not found"}`. The frontend's `res.ok` check is *correct* REST usage; fixing only the client would leave the contract broken for every consumer. |
| `c87c7ee` | **#1 list crash** | `ingredients` is a structured array for most records but a **free-text string** for ids 2/5/8, so `recipe.ingredients.map()` threw `map is not a function`. | **Backend normalization** → `Recipe.UnmarshalJSON` always yields `[]Ingredient` (arrays pass through; a string is split on commas into name-only items), so every client gets one shape. Frontend hides the `— weight unit` suffix when an item has no weight. |
| `cf5a55c` | **#2 broken images** | ids 3/7 have `image: null`, id 9 has `image: ""`; both were passed straight to `<Image uri>` → blank box + `source.uri should not be an empty string`. | **Frontend** → typed `image: string \| null` and applied the same null-guard the existing (previously unused) `RecipeBadge` component demonstrates → a "No image" placeholder. |
| `a2d6c75` | **Feature** | — | Live search-by-title + empty state; tap → detail screen (title/image/prep/ingredients) loaded via `fetchRecipe(id)` so it has loading + not-found states (built on the #3 fix). Extracted `RecipeImage` + `IngredientList` so list & detail share one implementation. State-based navigation, no nav library. |

## 2. How I reproduced each issue

- **#1** — Launched the app on the iOS sim → red box `recipe.ingredients.map is not a function` at `RecipeListModal.tsx:58`. **Not actually "random":** the `ScrollView` renders every card up front and id 2 ("Avocado Toast") is the 2nd, so it crashed on load whenever the fetch succeeded. The "random" feel comes from there being no error boundary + the localhost-vs-LAN backend URL (a failed fetch shows a clean error screen instead).
- **#2** — Scrolled to Berry Smoothie (id 9, `""`) and Salmon Salad (id 3, `null`) → blank grey image area.
- **#3** — `curl -i /recipes/999` → `HTTP 200`, body `null`; `/recipes/abc` → `400`.

## 3. How I verified

- **Backend:** `go test ./...` green (found / not-found / invalid-id / ingredient-normalization). Live `curl`: `/recipes/999 → 404`, `/recipes/1 → 200`, `/recipes/abc → 400`; recipe 2 ingredients now returned as a structured array.
- **Frontend:** iOS simulator + Maestro — list renders all 10 (incl. the three string-ingredient records and the null/empty-image records), live search filter, no-results empty state, tap → detail → back. `tsc --noEmit` clean.

## 4. Edge cases / stress tests covered

Empty search (full list) · no results (empty-state message) · special characters (client-side filter, no backend round-trip) · all three string-ingredient records (2/5/8) render · both `null` (3/7) and `""` (9) images show the placeholder · non-existent recipe (`fetchRecipe` throws on the 404).

## 5. Frontend vs backend — where I chose to fix, and why

- **#3 → backend:** REST correctness; one fix serves all clients.
- **#1 → backend normalization:** a single, predictable `Ingredient[]` contract for every client. **Honest tradeoff:** it's lossy for the 3 free-text records (no real weight/unit); a frontend-tolerant union type was the simpler alternative — happy to discuss the call.
- **#2 → frontend:** it's a presentation concern, and the repo already contained the right guard pattern (`RecipeBadge`) — I reused it rather than inventing one.

## 6. Honest assessment

- **Most of my elapsed time went to the environment, not the bugs.** The frontend wouldn't bundle: `node_modules` kept installing as a pnpm symlink layout Metro can't resolve, and `babel-preset-expo` resolved to the wrong major (56 vs SDK-54's `~54.0.10`), causing a Hermes crash. Resolved locally with a hoisted `.npmrc`. These are **not** committed — the repo stays on its npm setup, and `package.json`/`package-lock.json` were restored to their original state, so the diff is only real source changes.
- **#1's fix location** is a defensible-either-way call (see §5).
- The **detail screen could be more polished** and the **missing-image placeholder** could be nicer than a grey box — both are specced in [`docs/frontend/DESIGN_SYSTEM.md`](docs/frontend/DESIGN_SYSTEM.md) and [`docs/ARCHITECTURE_AND_IMPROVEMENTS.md`](docs/ARCHITECTURE_AND_IMPROVEMENTS.md) §5.2.
- **Not done (would do next):** runtime response validation (zod) so the TS types can't silently drift from the API again — this is the exact class of bug behind #1/#2; a stable ingredient key instead of array index; an Error Boundary; Android hardware-back wiring. The non-existent-recipe detail state is coded but not reachable from the UI (all listed recipes exist).

## 7. Anything else (bonus)

Deeper analysis I produced while working — all under [`docs/`](docs/):

- [`docs/ARCHITECTURE_AND_IMPROVEMENTS.md`](docs/ARCHITECTURE_AND_IMPROVEMENTS.md) — full architecture review, prioritized problems, and an improvement roadmap (with explicit "don't over-engineer this" call-outs).
- [`docs/production/`](docs/production/) — production-readiness baseline + **three deployment architectures** (serverless/BaaS, self-managed Docker+Postgres+LB, cloud-native regional on AWS), each with diagrams, CI/CD, scaling, security, observability, and order-of-magnitude cost.
- [`docs/frontend/DESIGN_SYSTEM.md`](docs/frontend/DESIGN_SYSTEM.md) — a tokens + semantic-components design system (engine decision: **Shopify Restyle**, chosen to avoid the build fragility above), with an incremental migration path.

> AI tooling (Claude Code) was used throughout, as encouraged. Because the recording was
> lost (see top), the commit history + this summary + `docs/` are the record of how I
> investigated, where things went wrong (the dependency saga), and how I steered the work —
> and I'm happy to demonstrate any of it live.
