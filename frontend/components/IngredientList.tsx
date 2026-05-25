import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ingredient } from '../api/recipes';

// Renders ingredients as bullets. Weight/unit are hidden when absent, since
// free-text ingredients (normalized server-side) carry only a name.
export function IngredientList({ ingredients }: { ingredients: Ingredient[] }) {
  return (
    <View style={styles.block}>
      <Text style={styles.header}>Ingredients:</Text>
      {ingredients.map((ing, idx) => (
        <Text key={idx} style={styles.line}>
          • {ing.name}
          {ing.weight > 0 ? ` — ${ing.weight}${ing.unit}` : ''}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    marginTop: 4,
  },
  header: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 4,
    color: '#333',
  },
  line: {
    fontSize: 13,
    color: '#444',
    lineHeight: 18,
  },
});
