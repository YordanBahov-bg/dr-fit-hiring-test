import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { getIngredientLines, Recipe } from '../api/recipes';

type Props = {
  ingredients: Recipe['ingredients'];
  headerStyle?: object;
  lineStyle?: object;
};

export function RecipeIngredients({ ingredients, headerStyle, lineStyle }: Props) {
  const lines = getIngredientLines(ingredients);

  return (
    <View style={styles.block}>
      <Text style={[styles.header, headerStyle]}>Ingredients</Text>
      {lines.length > 0 ? (
        lines.map((line, idx) => (
          <Text key={idx} style={[styles.line, lineStyle]}>
            • {line}
          </Text>
        ))
      ) : (
        <Text style={styles.empty}>No ingredients listed</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    marginTop: 8,
  },
  header: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 10,
    color: '#333',
  },
  line: {
    fontSize: 16,
    color: '#444',
    lineHeight: 24,
    marginBottom: 4,
  },
  empty: {
    fontSize: 15,
    color: '#888',
    fontStyle: 'italic',
  },
});
