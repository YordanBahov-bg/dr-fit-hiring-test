# Pull Request — Dr.Fit Hiring Test

## Summary

This PR fixes all three reported bugs and implements the requested search + recipe detail feature. `backend/data/recipes.json` was **not** modified.

**Recording (full session):** https://drive.google.com/file/d/1-QFnvc-tcAKtVGk4NwDB8cg9BpsqWXvX/view?usp=sharing  

**Contact:** sergey.petrenko7733@gmail.com (GitHub: gooru / YordanBahov-bg)

> I am not fully fluent in English, but I use AI tools daily for technical communication and collaboration.

---

## Issue #1 — Recipe list crashes (especially when scrolling)

**Root cause:** Recipes **2, 5, and 8** in the seed data store `ingredients` as a **string**, not an array. The list UI called `recipe.ingredients.map(...)`, which throws when those cards render (often noticed while scrolling — feels “random”).

**Fix:**
- `getIngredientLines()` normalizes array vs string payloads
- `IngredientsView` renders a consistent bullet list
- `FlatList` with stable `keyExtractor` by recipe id

**Repro (before):** Open list → scroll to Avocado Toast / Thai Peanut Noodles / Turkey Wrap → crash.

---

## Issue #2 — Some recipes look inconsistent

**Root cause:** Same string-vs-array ingredients issue; recipes **3 & 7** have `image: null`, recipe **9** has `image: ""`. Raw `<Image uri={...} />` and `.map()` caused broken UI.

**Fix:**
- `RecipeImage` — placeholder when data has no URL; separate message when URL fails to load
- All ingredients shown as **bullet lines** (structured: `• name — weight unit`; text: split by comma)

**Repro (before):** Recipes 2/5/8 crash or look wrong; 3/7/9 images broken.

---

## Issue #3 — `GET /recipes/<missing-id>` behaves strangely

**Root cause:** Handler returned **HTTP 200** with JSON body **`null`** when id was not found.

**Fix:**
- **Backend:** `404` + `{"error":"recipe not found"}`
- **Frontend:** `fetchRecipe` treats `404` / null as `RecipeNotFoundError` (detail screen shows a clear message)

**Repro (before):** `curl -i http://localhost:8080/recipes/999` → `200 null`

**Verify (after):** `curl -i http://localhost:8080/recipes/999` → `404`

---

## Feature — Search + detail screen

- Live search filter on recipe **title** (case-insensitive)
- Tap a recipe → detail screen with **title, image, prep time, ingredients**
- Empty search / no-results states
- Android emulator: API base `http://10.0.2.2:8080` (host machine)

---

## Bonus improvements (not explicitly required)

- **Scroll position:** List remains mounted under a detail overlay — Back returns to the same scroll offset (not top of list)
- **Back button:** Styled to match the app (not a blue hyperlink)
- **Uniform list cards:** Max 2 ingredient preview lines + fixed min height so cards do not vary in size
- Reused the **placeholder image** idea from existing `RecipeBadge.tsx` in new `RecipeImage` component

---

## Commits

1. `fix(backend): return 404 when recipe id is not found`
2. `fix(frontend): handle string ingredients and missing images`
3. `feat(frontend): live search and recipe detail screen`
4. `fix(frontend): unify ingredients, image labels, scroll position, back button style`
5. `fix(frontend): uniform recipe card height in list view`

---

## Testing done

- [x] Full list scroll without crash
- [x] Recipes 2, 5, 8 — ingredients display correctly
- [x] Recipes 3, 7, 9 — image placeholders (data has no URL)
- [x] Search: empty query, matching query, no results
- [x] Detail navigation + Back preserves scroll
- [x] `GET /recipes/999` → 404; `GET /recipes/1` → 200

---

## Honest notes / would do next

- Backend model still uses `interface{}` for `ingredients` — acceptable for this test, would tighten types in production
- `RecipeBadge.tsx` remains unused; could wire it up or remove
- Did not add automated tests (time-boxed); would add unit tests for ingredient normalization and API 404
- Physical device testing may need LAN IP instead of `10.0.2.2` (documented in README)

Thank you for reviewing.
