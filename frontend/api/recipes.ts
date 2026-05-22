const API_BASE = 'http://localhost:8080';

export type Ingredient = {
  name: string;
  weight: number;
  unit: string;
};

export type Recipe = {
  id: number;
  title: string;
  image: string | null;
  prep_time: number;
  ingredients: Ingredient[] | string;
};

export function isIngredientList(
  ingredients: Recipe['ingredients']
): ingredients is Ingredient[] {
  return Array.isArray(ingredients);
}

/** Normalize API ingredients (array or comma-separated string) into display lines. */
export function getIngredientLines(ingredients: Recipe['ingredients']): string[] {
  if (isIngredientList(ingredients)) {
    return ingredients
      .filter((ing) => ing.name?.trim())
      .map((ing) => `${ing.name} — ${ing.weight} ${ing.unit}`);
  }
  const text = typeof ingredients === 'string' ? ingredients.trim() : '';
  if (!text) return [];
  return text.split(',').map((part) => part.trim()).filter(Boolean);
}

export async function fetchRecipes(): Promise<Recipe[]> {
  const res = await fetch(`${API_BASE}/recipes`);
  if (!res.ok) throw new Error(`Failed to fetch recipes: ${res.status}`);
  return res.json();
}

export class RecipeNotFoundError extends Error {
  constructor(readonly id: number) {
    super(`Recipe ${id} not found`);
    this.name = 'RecipeNotFoundError';
  }
}

export async function fetchRecipe(id: number): Promise<Recipe> {
  const res = await fetch(`${API_BASE}/recipes/${id}`);
  if (res.status === 404) {
    throw new RecipeNotFoundError(id);
  }
  if (!res.ok) throw new Error(`Failed to fetch recipe: ${res.status}`);
  return res.json();
}
