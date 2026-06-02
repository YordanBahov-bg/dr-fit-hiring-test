import React from 'react';
import { Text, StyleSheet } from 'react-native';
import { Ingredient } from '../api/recipes';

type Props = {
  ingredients: Ingredient[] | string;
};

// Renders the polymorphic ingredients field: a structured array becomes a
// bullet list, a free-text string is shown as-is. The weight guard keeps a
// missing/0 weight from printing a stray "— 0".
export function RecipeIngredients({ ingredients }: Props) {
  if (Array.isArray(ingredients)) {
    return (
      <>
        {ingredients.map((ing, idx) => (
          <Text key={idx} style={styles.line}>
            • {ing.name}
            {ing.weight ? ` — ${ing.weight}${ing.unit ?? ''}` : ''}
          </Text>
        ))}
      </>
    );
  }

  return <Text style={styles.line}>{ingredients}</Text>;
}

const styles = StyleSheet.create({
  line: {
    fontSize: 13,
    color: '#444',
    lineHeight: 18,
  },
});
