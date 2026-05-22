import React from 'react';
import { Text, StyleSheet, View } from 'react-native';
import type { Recipe } from '../api/recipes';
import { getIngredientLines } from '../utils/recipe';

type Props = {
  ingredients: Recipe['ingredients'];
  /** List cards: cap lines so every card stays the same height. */
  maxItems?: number;
};

export function IngredientsView({ ingredients, maxItems }: Props) {
  const lines = getIngredientLines(ingredients);

  if (lines.length === 0) {
    return <Text style={styles.empty}>No ingredients listed.</Text>;
  }

  const visible =
    maxItems != null ? lines.slice(0, maxItems) : lines;
  const hiddenCount =
    maxItems != null && lines.length > maxItems ? lines.length - maxItems : 0;

  return (
    <View style={styles.list}>
      {visible.map((line, idx) => (
        <Text
          key={`${line.text}-${idx}`}
          style={styles.line}
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          • {line.text}
        </Text>
      ))}
      {hiddenCount > 0 && (
        <Text style={styles.more}>+ {hiddenCount} more — tap to view all</Text>
      )}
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
  more: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
    fontStyle: 'italic',
  },
});
