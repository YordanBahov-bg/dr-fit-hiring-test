import type { Ingredient, Recipe } from '../api/recipes';

export type NormalizedIngredients =
  | { kind: 'structured'; items: Ingredient[] }
  | { kind: 'text'; text: string };

export function normalizeIngredients(
  raw: Recipe['ingredients']
): NormalizedIngredients {
  if (Array.isArray(raw)) {
    return { kind: 'structured', items: raw };
  }
  if (typeof raw === 'string' && raw.trim().length > 0) {
    return { kind: 'text', text: raw };
  }
  return { kind: 'text', text: '' };
}

export function recipeImageUri(image: unknown): string | null {
  if (image == null) return null;
  if (typeof image !== 'string') return null;
  const trimmed = image.trim();
  if (trimmed.length === 0 || trimmed === 'null' || trimmed === 'undefined') {
    return null;
  }
  if (!/^https?:\/\//i.test(trimmed)) return null;
  return trimmed;
}
