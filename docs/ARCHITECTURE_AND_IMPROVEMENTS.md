# Dr.Fit — Architecture, Findings & Improvement Plan

> Working/handoff document. Captures current state, how to run, the architecture,
> known problems, and a prioritized improvement roadmap so work can resume from
> any point. **Not a committed deliverable** unless explicitly added to a commit.
>
> Last updated: 2026-05-25 · Branch: `fix/recipe-issues-and-search`

## Table of contents
1. [Status snapshot](#1-status-snapshot)
2. [How to run (and environment gotchas)](#2-how-to-run-and-environment-gotchas)
3. [Architecture](#3-architecture)
4. [Problems (prioritized)](#4-problems-prioritized)
5. [Improvement roadmap](#5-improvement-roadmap)
6. [Resume checklist / next actions](#6-resume-checklist--next-actions)
7. [Reference: verification artifacts](#7-reference-verification-artifacts)

---

## 1. Status snapshot

**Three reported bugs fixed + feature added.** Each reproduced before fixing and verified after (Go tests + iOS simulator via Maestro). One commit per concern on branch `fix/recipe-issues-and-search`:

| Commit | Scope | Summary |
|--------|-------|---------|
| `73e5040` | Issue #3 (backend) | `GET /recipes/:id` returned `200 + null` for a missing id → now `404 {"error":"recipe not found"}`. Handler tests added. |
| `c87c7ee` | Issue #1 (backend + FE render) | ids 2/5/8 store `ingredients` as a free-text string → `ingredients.map()` crashed the list. `Recipe.UnmarshalJSON` now always yields `[]Ingredient` (string split on commas → name-only). List hides `— weight unit` when no weight. |
| `cf5a55c` | Issue #2 (frontend) | ids 3/7 `image:null`, id 9 `image:""` rendered a blank box. Typed `image: string\|null` + a "No image" placeholder guard. |
| `a2d6c75` | Feature (frontend) | Live search-by-title + empty state; tap → `RecipeDetailScreen` (fetches via `fetchRecipe`, loading/error/back); extracted `RecipeImage` + `IngredientList`; state-based navigation. |

**Submission:** fork `yuriylevyt/dr-fit-hiring-test` pushed; **DRAFT** PR #17 → upstream `main`
(https://github.com/YordanBahov-bg/dr-fit-hiring-test/pull/17).
Remaining for the human: add the recording link to the PR body, then mark **Ready for review**.

**Verification status:** `go test ./...` green; frontend `tsc --noEmit` clean; sim confirmed list renders all 10 recipes, search filters live, no-results empty state, tap→detail→back.

**Constraint:** `backend/data/recipes.json` is READ-ONLY (treat as a production DB you can't edit).

---

## 2. How to run (and environment gotchas)

### Run
```bash
# Backend — terminal 1
cd backend && go run main.go          # http://localhost:8080

# Frontend — terminal 2
cd frontend && npx expo start --ios   # boots Metro + opens app on iOS sim
```
On the iOS simulator, `localhost:8080` reaches the host, so the hardcoded API base works as-is.

### ⚠️ Environment traps (these cost the most time — read before reinstalling deps)
1. **pnpm symlink layout breaks Metro.** The frontend `node_modules` kept installing as a pnpm `.pnpm` symlinked store, which Expo's Metro resolver can't follow → `Unable to resolve ./Libraries/Alert/Alert` / `warnOnce`. Expo CLI auto-runs `pnpm install` on dep-tree changes (pnpm is on PATH), re-creating the broken layout.
2. **`babel-preset-expo` is missing from `package.json`.** It's only reachable transitively. A naive `npm install babel-preset-expo` pulls `latest` (56.x), incompatible with SDK 54 → Hermes redbox `[runtime not ready]: private properties are not supported`. It must be pinned to `~54.0.10`.

**Current local workaround (uncommitted):** `frontend/.npmrc` with `node-linker=hoisted` + `shamefully-hoist=true`, then `pnpm install`. This flattens `node_modules` so Metro resolves, and survives Expo's auto-installs.

**Local-only artifacts NOT in git (intentionally):** `frontend/.npmrc`, `frontend/pnpm-lock.yaml`, `.debug-shots/`. `package.json`/`package-lock.json` were restored to their committed state. See [§5.1](#51-environment--package-manager-priority) for the permanent fix.

Toolchain seen working: Go 1.26, Node 24, Expo SDK 54 / RN 0.81 / React 19, Maestro at `~/.maestro/bin/maestro`. Sim: iPhone 17 Pro Max, UDID `078CE3DF-6F77-4A45-B27D-816015D37560`.

---

## 3. Architecture

### Backend (Go + Fiber)
```
backend/
  main.go              # bootstrap: Fiber + CORS, LoadRecipes, 2 routes, Listen(:8080)
  handlers/recipes.go  # routing-adjacent + I/O + domain lookup; owns `var recipes` (package global)
  handlers/recipes_test.go
  models/recipe.go     # Recipe + Ingredient structs; Recipe.UnmarshalJSON normalizes ingredients
  data/recipes.json    # READ-ONLY fixture (10 records, deliberately inconsistent)
```
- Data flow: JSON file → `LoadRecipes` → `json.Unmarshal` (triggers `Recipe.UnmarshalJSON`) → package-level `handlers.recipes` slice → handlers read it directly.
- State: entirely in memory, loaded once at startup, never updated. ID lookup is an O(n) scan (fine at n=10).
- Endpoints: `GET /recipes` (all), `GET /recipes/:id` (by int id; 404 if missing, 400 if non-int).

### Frontend (React Native / Expo)
```
App (SafeAreaView)
 └─ RecipeListModal            # owns ALL state: recipes, loading, error, query, selectedId
     ├─ RecipeImage            # presentational; null/"" image guard → "No image"
     ├─ IngredientList         # presentational; hides "— weight unit" when no weight
     └─ RecipeDetailScreen     # own fetch lifecycle via fetchRecipe(id)
          ├─ RecipeImage
          └─ IngredientList
 RecipeBadge                   # DEAD CODE (imported nowhere; was the "planted" guard pattern)
api/recipes.ts                 # fetchRecipes/fetchRecipe; res.json() cast (NOT validated); API_BASE hardcoded
```
- "Navigation": `selectedId !== null` short-circuits render to the detail screen; Back = `setSelectedId(null)`. No stack/history; Android hardware back is not wired.
- Data fetching: manual `useEffect` + loading/error/data triples in both screens.

---

## 4. Problems (prioritized)

### High
- **Env/install is broken for a fresh clone** — `babel-preset-expo` not in `package.json`; `package-lock.json` coexists with a pnpm layout; Expo re-runs pnpm → unresolvable `node_modules`. (`frontend/package.json`, `frontend/babel.config.js`)
- **No runtime validation of API responses** — `res.json()` cast to `Recipe` (`api/recipes.ts:21,26`). This is the exact type-lie class that caused the original bugs.
- **Hardcoded `API_BASE`** (`api/recipes.ts:1`) — no dev/staging/prod switching.
- **Android hardware back does nothing** — `selectedId` not connected to `BackHandler` (`RecipeListModal.tsx`).
- **No CI / quality gates** (no `.github/workflows`).

### Medium
- **Backend global mutable state + no DI** (`handlers/recipes.go:13`) → handlers only testable by mutating a global; `recipes_test.go` reads a relative disk path. Normalization living in `UnmarshalJSON` couples decoding to domain.
- **No Error Boundary** → a render throw white-screens the app.
- **Detail screen looks unpolished** (see [§5.2](#52-detail-screen-redesign-frontend-ui)); **missing-image placeholder looks broken**, not intentional.
- `IngredientList` uses `key={idx}` (`IngredientList.tsx:11`); `ScrollView` (not `FlatList`) renders all cards + images eagerly (only matters as the list grows); cards expose one run-on `accessibilityText` (a11y).

### Low / explicitly NOT worth doing at this size (avoid over-engineering)
All three review agents flagged these as gold-plating for a 2-endpoint demo: a full service layer (a repository interface is enough), monorepo/workspace tooling, NativeWind, full `zap`/structured logging, and adopting `expo-router` now (defer — native-dep churn given the env fragility).

---

## 5. Improvement roadmap

Effort key: **S** ≈ <1h · **M** ≈ a few hours · **L** ≈ a day+. "Risk" = chance of breaking the (fragile) build.

### 5.1 Environment & package manager (PRIORITY — unblocks everyone)
| Action | Effort | Risk | Notes |
|--------|--------|------|-------|
| Add `babel-preset-expo: "~54.0.10"` to `devDependencies` | S | low | Do this regardless of PM choice. |
| **Decide package manager** | S | — | ⚠️ Open decision, see below. |
| Add a CI workflow (`go test` + `tsc --noEmit` + jest on PRs) | M | none | GitHub Actions; risk-free. |
| Pre-commit hooks (lefthook): `go vet`, `tsc --noEmit` | S | low | |
| `EXPO_PUBLIC_API_URL` env instead of hardcoded base; add `.env.example` | S | low | README already warns about this. |
| `Makefile` (`make dev` runs both servers), `.nvmrc` | S | none | DX nicety. |

**⚠️ pnpm vs npm — open decision (confidence ~60, your call).**
- You asked to *switch to pnpm*. The dev-experience review leaned **npm** (lower friction; README already says `npm install`; a fresh clone "just works").
- **If pnpm:** commit `frontend/.npmrc` (`node-linker=hoisted`, `shamefully-hoist=true`), commit `pnpm-lock.yaml`, add `"packageManager": "pnpm@9"`, delete `package-lock.json`. The `.npmrc` is load-bearing — must be committed.
- **If npm:** delete `pnpm-lock.yaml` + `.npmrc`, fresh `npm install`, commit `package-lock.json`, add `"packageManager": "npm@10"`, gitignore `pnpm-lock.yaml`.
- My lean: **pnpm-done-right** since you asked, but **npm is the safer default** for a repo other people clone.

### 5.2 Detail screen redesign (frontend UI — you flagged "looks terrible")
Critique of `.debug-shots/13-detail.png`: orphaned plain-blue "‹ Back" floating ~60pt down; edge-to-edge image with no treatment; cramped title; "Ingredients:" header (13pt) smaller than "Prep:" (14pt); tiny 13pt rows; large empty white below; full-screen spinner while Back hangs there.

**Proposed spec (Effort S, no new deps):**
- Full-bleed hero `RecipeImage height≈280`, container `paddingTop: 0`.
- **Overlaid pill back button** inside the image: `position:'absolute', top:52, left:16`, `rgba(0,0,0,0.35)`, `borderRadius:20`, `paddingH:12 paddingV:6`, chevron + "Recipes".
- **Body card** overlapping the image: `marginTop:-24`, `borderTopLeftRadius/RightRadius:24`, white, `paddingTop:20 paddingH:20`.
- Title `fontSize:26 weight:700 lineHeight:32`; metadata row = clock glyph + "25 min" (`14/#666`); "Ingredients" header `16/600`; rows `15/lineHeight:22`, name-left / quantity-right (`#999`).
- **Loading skeleton** (Animated opacity pulse, no deps) instead of a bare spinner.

### 5.3 Missing-image UX (you flagged this)
Replace the grey "No image" box with a **deterministic initials-on-color placeholder** (e.g. "GC" for "Grilled Chicken"; background seeded from `title.charCodeAt(0)`), `fontSize:32 weight:700 #fff`. Zero deps, looks intentional. Blurhash only if the API later provides a field.

### 5.4 Robustness (high value, low risk — all JS-only)
| Action | Effort | Notes |
|--------|--------|-------|
| **zod** schemas in `api/recipes.ts`; `RecipeSchema.parse(await res.json())` | S | Kills the type-lie bug class. Normalize `image: ""` → `null` in the schema. |
| Error Boundary around the app/list | S | Prevents white-screen on render throws. |
| Wire `BackHandler` to `selectedId` (Android back) | S | |
| **TanStack Query** to replace manual fetch triples | M | JS-only → low Metro/Hermes risk. Dedupes list+detail cache, retry, stale-while-revalidate. Use `npm install`, not pnpm, to avoid the symlink issue. |

### 5.5 Feature-slice architecture (you asked)
- **Frontend: yes.**
  ```
  src/
    features/recipes/{api, components, screens, types}
    components/   # shared (Skeleton, etc.)
    constants/    # colors.ts, spacing.ts  (kill magic numbers like #007aff, 16, 60)
  ```
- **Backend: no full vertical slices** — at 1 entity / 2 endpoints they add nothing. The right "manageable" move is a light **`RecipeRepository` interface**:
  ```go
  type RecipeRepository interface {
      FindAll() ([]models.Recipe, error)
      FindByID(id int) (*models.Recipe, error)
  }
  ```
  `JSONRecipeRepository` holds the slice as a struct field; inject the interface into handlers. Eliminates the global, the DI gap, and the test-path fragility in one move. (A service layer on top would be gold-plating.)

### 5.6 TDD enforcement (you asked)
- **Backend:** introduce the repository interface → fast unit tests with an in-memory fake (no global mutation, no disk path); convert the three `GetRecipe` tests to one **table-driven** test; add a dedicated table test for `parseIngredients`; `go test -cover` threshold in CI.
- **Frontend:** add `jest-expo` + `@testing-library/react-native` (JS-only, low risk). First targets, in order: `RecipeImage` guard (null/""/valid), `RecipeListModal` filter (`useMemo` subset), `IngredientList` weight rendering (`weight:0` → name only).
- **Gate:** CI runs both suites + typecheck on every PR; pre-commit hooks for fast feedback.

### 5.7 Contract drift prevention (medium effort, kills a bug class)
Generate TS types from the Go API so they can't drift: swaggo annotations → `openapi.yaml` → `npx openapi-typescript` → import into `api/recipes.ts`. (Or hand-maintain `openapi.yaml` + lint in CI for ~80% of the benefit.) Worth it for a shipping product; arguably overkill for the demo — defer.

---

## 6. Resume checklist / next actions

Suggested sequence (each independent enough to stop/resume between):
- [ ] **(1) Env + PM + CI** — add `babel-preset-expo` dep; make the pnpm/npm decision and apply it; add GitHub Actions CI; `EXPO_PUBLIC_API_URL`. *Unblocks fresh clones.*
- [ ] **(2) Detail redesign + initials placeholder** ([§5.2](#52-detail-screen-redesign-frontend-ui), [§5.3](#53-missing-image-ux-you-flagged-this)). *Visible polish.*
- [ ] **(3) Robustness** — zod, Error Boundary, Android BackHandler ([§5.4](#54-robustness-high-value-low-risk--all-js-only)).
- [ ] **(4) TDD** — backend repository + table tests; frontend jest harness ([§5.6](#56-tdd-enforcement-you-asked)).
- [ ] **(5) Feature-slice move** ([§5.5](#55-feature-slice-architecture-you-asked)).
- [ ] Defer: TanStack Query, OpenAPI codegen, expo-router.
- [ ] **PR #17**: add recording link → mark Ready for review.

**Blocking decision before touching deps:** pnpm vs npm ([§5.1](#51-environment--package-manager-priority)).

---

## 7. Reference: verification artifacts

Screenshots from the last session (untracked, in `.debug-shots/`):
- `02-issue1-repro.png` — Issue #1 crash redbox (`recipe.ingredients.map is not a function`).
- `04-issue1-fixed.png` — list rendering after the fix (incl. normalized string ingredients).
- `11-search-filter.png` — search "salad" → Salmon Salad + "No image" placeholder (null image).
- `12-search-noresults.png` — "No recipes match …" empty state.
- `13-detail.png` — detail screen (the redesign target).
- `14-back-to-list.png` — back navigation.

Backend contract proof (curl): `/recipes/1 → 200`, `/recipes/999 → 404 {"error":"recipe not found"}`, `/recipes/abc → 400`.
