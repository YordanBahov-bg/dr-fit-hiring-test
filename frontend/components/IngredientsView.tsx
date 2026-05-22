import React from 'react';
import { Text, StyleSheet, View } from 'react-native';
import type { Recipe } from '../api/recipes';
import { getIngredientLines } from '../utils/recipe';

type Props = {
  ingredients: Recipe['ingredients'];
};

export function IngredientsView({ ingredients }: Props) {
  const lines = getIngredientLines(ingredients);

  if (lines.length === 0) {
    return <Text style={styles.empty}>No ingredients listed.</Text>;
  }

  return (
    <View style={styles.list}>
      {lines.map((line, idx) => (
        <Text key={`${line.text}-${idx}`} style={styles.line}>
          • {line.text}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 4,
  },
  line: {
    fontSize: 13,
    color: '#444',
    lineHeight: 20,
  },
  empty: {
    fontSize: 13,
    color: '#888',
    fontStyle: 'italic',
  },
});
