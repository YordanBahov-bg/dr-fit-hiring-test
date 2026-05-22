import React from 'react';
import { Text, StyleSheet } from 'react-native';
import type { Recipe } from '../api/recipes';
import { normalizeIngredients } from '../utils/recipe';

type Props = {
  ingredients: Recipe['ingredients'];
  lineStyle?: object;
};

export function IngredientsView({ ingredients, lineStyle }: Props) {
  const normalized = normalizeIngredients(ingredients);

  if (normalized.kind === 'text') {
    if (!normalized.text) {
      return <Text style={[styles.line, lineStyle]}>No ingredients listed.</Text>;
    }
    return <Text style={[styles.line, lineStyle]}>{normalized.text}</Text>;
  }

  if (normalized.items.length === 0) {
    return <Text style={[styles.line, lineStyle]}>No ingredients listed.</Text>;
  }

  return (
    <>
      {normalized.items.map((ing, idx) => (
        <Text key={`${ing.name}-${idx}`} style={[styles.line, lineStyle]}>
          • {ing.name} — {ing.weight}
          {ing.unit}
        </Text>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  line: {
    fontSize: 13,
    color: '#444',
    lineHeight: 18,
  },
});
