# Dr.Fit Hiring Test Task Implementation Plan

This plan details the steps to fix three reported bugs (one in Go backend, two in React Native frontend) and implement the requested search and recipe detail features.

## Proposed Changes

### Go Backend

#### [MODIFY] `backend/handlers/recipes.go`
- Modify `GetRecipe` to check if `found` is `nil`. If it is, return a `404 Not Found` status with a JSON error message instead of `200 OK` with a `null` body.

---

### React Native Frontend

#### [MODIFY] `frontend/api/recipes.ts`
- Update the `Recipe` type definition:
  - Allow `image` to be `string | null`.
  - Allow `ingredients` to be `Ingredient[] | string` to support both formats present in the JSON database.

#### [NEW] `frontend/components/RecipeDetail.tsx`
- Create a new detail component that:
  - Fetches the individual recipe details from the API using `fetchRecipe(id)` (demonstrating proper hook usage and API error integration).
  - Renders a clean, high-fidelity screen displaying the title, image (handling fallback placeholders), preparation time, and formatted ingredients list (handling both array and string schemas).
  - Provides a back button to return to the recipe list.

#### [MODIFY] `frontend/components/RecipeListModal.tsx`
- Integrate a live Search Bar at the top of the list to filter recipes by name.
- Fix the list layout bugs:
  - Safeguard the image rendering against `null` or empty string images.
  - Safeguard the ingredients list against string schemas by adding conditional parsing for `recipe.ingredients`.
- Add click handlers on recipe cards to navigate to the `RecipeDetail` view by setting a `selectedRecipeId` state.
- Render either the list view or detail view depending on `selectedRecipeId`.

## Verification Plan

### Automated Tests
- Run Go backend locally and verify API endpoints using `curl`.
  - Validate that `GET /recipes/2` returns Avocado Toast correctly.
  - Validate that `GET /recipes/999` returns `404 Not Found`.
- Start Expo and run the App in local environment.

### Manual Verification
- Verify the list screen displays all recipes without crashing (specifically Avocado Toast, Salmon Salad, and Berry Smoothie).
- Verify the search input filters the list in real-time.
- Verify clicking on a recipe opens the detail screen with full prep time and correctly formatted ingredients list.
- Verify navigating back to the list works flawlessly.
