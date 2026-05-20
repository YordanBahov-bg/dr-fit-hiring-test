import { Platform } from 'react-native';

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

type ApiIngredient = Ingredient;

type ApiRecipe = Omit<Recipe, 'ingredients'> & {
  ingredients: ApiIngredient[] | string | null;
};

const API_BASE =
  process.env.EXPO_PUBLIC_API_BASE_URL ??
  (Platform.OS === 'android' ? 'http://10.0.2.2:8080' : 'http://localhost:8080');

function normalizeIngredients(ingredients: ApiRecipe['ingredients']): Ingredient[] {
  if (Array.isArray(ingredients)) {
    return ingredients.filter(
      (ingredient): ingredient is Ingredient =>
        typeof ingredient?.name === 'string' &&
        typeof ingredient?.weight === 'number' &&
        typeof ingredient?.unit === 'string',
    );
  }

  if (typeof ingredients === 'string') {
    return ingredients
      .split(',')
      .map((name) => name.trim())
      .filter(Boolean)
      .map((name) => ({ name, weight: 0, unit: '' }));
  }

  return [];
}

function normalizeRecipe(recipe: ApiRecipe): Recipe {
  return {
    ...recipe,
    image: recipe.image?.trim() || null,
    ingredients: normalizeIngredients(recipe.ingredients),
  };
}

export async function fetchRecipes(): Promise<Recipe[]> {
  const res = await fetch(`${API_BASE}/recipes`);
  if (!res.ok) throw new Error(`Failed to fetch recipes: ${res.status}`);
  const data = (await res.json()) as ApiRecipe[];
  return data.map(normalizeRecipe);
}

export async function fetchRecipe(id: number): Promise<Recipe> {
  const res = await fetch(`${API_BASE}/recipes/${id}`);
  if (!res.ok) throw new Error(`Failed to fetch recipe: ${res.status}`);
  const data = (await res.json()) as ApiRecipe | null;
  if (!data) throw new Error('Recipe not found');
  return normalizeRecipe(data);
}
