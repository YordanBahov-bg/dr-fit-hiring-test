const API_BASE = 'http://localhost:8080';

export type Ingredient = {
  name: string;
  weight?: number;
  unit?: string;
};

export type Recipe = {
  id: number;
  title: string;
  image: string | null;
  prep_time: number;
  ingredients: Ingredient[];
};

type ApiRecipe = {
  id: number;
  title: string;
  image: string | null;
  prep_time: number;
  ingredients: unknown;
};

function normalizeIngredients(ingredients: unknown): Ingredient[] {
  if (Array.isArray(ingredients)) {
    return ingredients
      .map((item) => {
        if (!item || typeof item !== 'object') return null;
        const ing = item as Record<string, unknown>;
        const name = typeof ing.name === 'string' ? ing.name : null;
        if (!name) return null;

        const weight = typeof ing.weight === 'number' ? ing.weight : undefined;
        const unit = typeof ing.unit === 'string' ? ing.unit : undefined;
        return { name, weight, unit } satisfies Ingredient;
      })
      .filter((x): x is Ingredient => x !== null);
  }

  if (typeof ingredients === 'string') {
    return ingredients
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
      .map((name) => ({ name }));
  }

  return [];
}

function normalizeRecipe(raw: ApiRecipe): Recipe {
  return {
    id: raw.id,
    title: raw.title,
    image: raw.image ?? null,
    prep_time: raw.prep_time,
    ingredients: normalizeIngredients(raw.ingredients),
  };
}

export async function fetchRecipes(): Promise<Recipe[]> {
  const res = await fetch(`${API_BASE}/recipes`);
  if (!res.ok) throw new Error(`Failed to fetch recipes: ${res.status}`);
  const data = (await res.json()) as unknown;
  if (!Array.isArray(data)) return [];
  return data.map((r) => normalizeRecipe(r as ApiRecipe));
}

export async function fetchRecipe(id: number): Promise<Recipe> {
  const res = await fetch(`${API_BASE}/recipes/${id}`);
  if (!res.ok) throw new Error(`Failed to fetch recipe: ${res.status}`);
  const data = (await res.json()) as ApiRecipe;
  return normalizeRecipe(data);
}
