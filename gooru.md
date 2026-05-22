# Dr.Fit Hiring Test — Submission Notes (gooru)

**Author:** Sergey Petrenko  
**Email:** sergey.petrenko7733@gmail.com  
**Fork:** https://github.com/YordanBahov-bg/dr-fit-hiring-test  
**Branch:** `hiring-test-fixes`  
**Session recording:** https://drive.google.com/file/d/1-QFnvc-tcAKtVGk4NwDB8cg9BpsqWXvX/view?usp=sharing

> **Note on communication:** My spoken/written English is not strong, but I work comfortably with AI tools for technical communication and day-to-day collaboration.

---

## Що зробили (підсумок)

### Issue #1 — Recipe list crashes on scroll

- **Repro:** Scroll to Avocado Toast (#2), Thai Peanut Noodles (#5), or Turkey Wrap (#8) → red screen `recipe.ingredients.map is not a function`.
- **Cause:** In `recipes.json`, recipes **2, 5, 8** store `ingredients` as a **string**, not an array. List UI called `.map()` on a string.
- **Fix:** `getIngredientLines()` + `IngredientsView`; `FlatList` with stable `keyExtractor`.

### Issue #2 — Some recipes look weird

- **Repro:** Recipes **3, 7** (`image: null`), **9** (`image: ""`); string ingredients rendered as broken layout or crash.
- **Fix:** `RecipeImage` with placeholders (“No photo in recipe” vs “Image could not load”); unified **bullet list** for all ingredients (arrays split into `name — weight unit`, strings split by comma).

### Issue #3 — API for missing recipe id

- **Repro:** `curl http://localhost:8080/recipes/999` → **HTTP 200** with body `null`.
- **Fix (backend):** Return **404** + `{"error":"recipe not found"}`.
- **Fix (frontend):** `RecipeNotFoundError` in `fetchRecipe` for detail screen.

### Feature — Search + detail

- Live search by recipe title (`TextInput` + `useMemo` filter).
- Tap recipe → detail screen (title, image, prep time, full ingredients).
- Android emulator uses `10.0.2.2:8080` for host backend.

---

## Додаткові покращення (bonus / власні нотатки)

| Topic | What we did |
|-------|-------------|
| Scroll position | List stays mounted under detail overlay — Back returns to same scroll position |
| Back button | Styled as app button (not blue link) |
| Card height | Max 2 ingredient lines in list + `minHeight` — cards same size |
| Image UX | Distinguish missing data vs failed network load |
| `RecipeBadge.tsx` | Existing repo pattern for null images; we used same idea in `RecipeImage` (badge still unused) |

---

## Commits on `hiring-test-fixes`

```
fix(backend): return 404 when recipe id is not found
fix(frontend): handle string ingredients and missing images
feat(frontend): live search and recipe detail screen
fix(frontend): unify ingredients, image labels, scroll position, back button style
fix(frontend): uniform recipe card height in list view
```

---

## Testing checklist (done / to re-check before merge)

- [x] Full list scroll — no crash
- [x] Recipes 2, 5, 8 — ingredients visible
- [x] Recipes 3, 7, 9 — image placeholder
- [x] Search: empty, match, no results
- [x] Detail → Back — scroll position preserved
- [x] `GET /recipes/999` → 404

---

## Що б зробив з більшим часом

- Tighten backend `Recipe.Ingredients` type (avoid `interface{}`)
- Use or remove unused `RecipeBadge.tsx`
- Unit tests for `getIngredientLines` / API 404
- Optional: parse string ingredients into structured rows on backend (still without editing JSON file)

---

## Push & PR (SladkieSestry)

1. **Fork once** (browser, account SladkieSestry):  
   https://github.com/YordanBahov-bg/dr-fit-hiring-test → **Fork**  
   → creates `https://github.com/SladkieSestry/dr-fit-hiring-test`

2. **Push** (PowerShell):
   ```powershell
   cd "c:\work ambar and other\dr.FIT"
   .\scripts\push-and-open-pr.ps1
   ```

3. **Open PR** (after push):  
   https://github.com/YordanBahov-bg/dr-fit-hiring-test/compare/main...SladkieSestry:hiring-test-fixes?expand=1  

4. Paste body from **`PR_DESCRIPTION.md`**.

`origin` is already set to `SladkieSestry/dr-fit-hiring-test` (not YordanBahov-bg).
