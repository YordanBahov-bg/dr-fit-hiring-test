import { Platform } from 'react-native';

const API_BASE =
  Platform.OS === 'android' ? 'http://10.0.2.2:8080' : 'http://localhost:8080';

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

export class RecipeNotFoundError extends Error {
  constructor(id: number) {
    super(`Recipe ${id} not found`);
    this.name = 'RecipeNotFoundError';
  }
}

export async function fetchRecipes(): Promise<Recipe[]> {
  const res = await fetch(`${API_BASE}/recipes`);
  if (!res.ok) throw new Error(`Failed to fetch recipes: ${res.status}`);
  return res.json();
}

export async function fetchRecipe(id: number): Promise<Recipe> {
  const res = await fetch(`${API_BASE}/recipes/${id}`);
  if (res.status === 404) throw new RecipeNotFoundError(id);
  if (!res.ok) throw new Error(`Failed to fetch recipe: ${res.status}`);
  const data = await res.json();
  if (data == null) throw new RecipeNotFoundError(id);
  return data;
}
