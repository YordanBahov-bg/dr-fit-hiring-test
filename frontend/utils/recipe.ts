import type { Ingredient, Recipe } from '../api/recipes';

/** One display standard: bullet lines for every recipe. */
export type IngredientLine = {
  text: string;
};

export function getIngredientLines(raw: Recipe['ingredients']): IngredientLine[] {
  if (Array.isArray(raw)) {
    return raw.map((ing) => ({
      text: `${ing.name} — ${ing.weight} ${ing.unit}`.trim(),
    }));
  }
  if (typeof raw === 'string' && raw.trim().length > 0) {
    return raw
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
      .map((text) => ({ text }));
  }
  return [];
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

/** True when JSON has no usable image URL (not a broken link). */
export function isImageMissingInData(image: unknown): boolean {
  return recipeImageUri(image) == null;
}
