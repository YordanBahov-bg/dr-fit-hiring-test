# Bug Report — Recipe App

**Commit fix:** [`9fd7bba`](https://github.com/.../commit/9fd7bba3e082b933da5d6f01c5ac9d66ab3beae3)

---

## Issue #3 — "Something's off with the API"

**Error encountered:** When requesting `GET /recipes/:id` with a non-existent ID, the server returned an incorrect response. The frontend had no way to distinguish between a valid recipe and a missing one.

**Root cause:** The `GetRecipe` handler did not properly handle the case where a recipe ID was not found. It fell through without returning any error response, leaving the caller hanging or getting an unexpected status.

**Fix:** Added explicit handling for the not-found case in `backend/handlers/recipes.go` — returns a proper `404` status with a JSON error body `{"error": "not found"}`.

---

## Issue #2 — "Some recipes look weird"

**Error encountered:** `recipe.ingredients.map is not a function (it is undefined)` — the app crashed when trying to render ingredient lists for certain recipes.

**Root cause:** The `recipes.json` file contains two inconsistent ingredient formats:
- **Array format:** `[{ "name": "...", "weight": ..., "unit": "..." }, ...]` (used by most recipes)
- **String format:** `"2 slices sourdough, 1 avocado, lemon juice, salt, chili flakes"` (used by recipes #2, #5, #8)

When the backend unmarshalled the string format into a `Recipe` struct with `Ingredients interface{}`, it was left as a raw string. The frontend received `ingredients` in an unexpected shape and failed trying to call `.map()` on it.

**Fix:** Added a `Normalize()` function in `backend/models/recipe.go` that handles both formats:
- Array ingredients are parsed into `[]NormalizedIngredient`
- String ingredients are split by comma and each part becomes an ingredient entry with just a `name`
- The frontend always receives a uniform `[]NormalizedIngredient` array

---

## Issue #1 — "The recipe list is broken"

**Error encountered:** The app crashed randomly — sometimes immediately on open, sometimes when scrolling.

**Root cause:** The backend's `NormalizedRecipe.Image` is `*string` (nullable), and several recipes have `null` images (recipes #3, #7) or empty-string images that get normalized to `null` (recipe #9). On the frontend:
1. The `Recipe` type defined `image: string` (non-nullable), mismatching the actual API response
2. React Native's `<Image source={{ uri: null }}>` crashes when `uri` is `null`
3. The `imagePlaceholder` style was referenced in the code but never declared in `StyleSheet`

**Fix:**
- Updated `frontend/api/recipes.ts`: Changed `image: string` to `image: string | null`
- Updated `frontend/components/RecipeListModal.tsx`: Added a null guard — renders a light gray placeholder `View` instead of the `<Image>` when `recipe.image` is `null`
- Added `imagePlaceholder` style declaration to the `StyleSheet`