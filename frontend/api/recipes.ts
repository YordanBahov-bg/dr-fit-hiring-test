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
  ingredients: Ingredient[];
};

function normalizeRecipe(raw: any): Recipe {
  return {
    ...raw,
    image: raw.image?.trim() || null,
    ingredients: Array.isArray(raw.ingredients)
      ? raw.ingredients
      : typeof raw.ingredients === 'string'
      ? raw.ingredients.split(',').map((name) => ({ name: name.trim(), weight: 0, unit: '' }))
      : [],
  };
}

export async function fetchRecipes(): Promise<Recipe[]> {
  const res = await fetch(`${API_BASE}/recipes`);
  if (!res.ok) throw new Error(`Failed to fetch recipes: ${res.status}`);
  const data = await res.json();
  return Array.isArray(data) ? data.map(normalizeRecipe) : [];
}

export async function fetchRecipe(id: number): Promise<Recipe | null> {
  const res = await fetch(`${API_BASE}/recipes/${id}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Failed to fetch recipe: ${res.status}`);
  const data = await res.json();
  return data ? normalizeRecipe(data) : null;
}
