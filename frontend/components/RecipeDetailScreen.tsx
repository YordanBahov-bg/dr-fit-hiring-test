import React from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Ingredient, Recipe } from '../api/recipes';

type Props = {
  recipe: Recipe;
  onBack: () => void;
};

export function RecipeDetailScreen({ recipe, onBack }: Props) {
  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.backButton} onPress={onBack} activeOpacity={0.7}>
        <Text style={styles.backText}>← Back</Text>
      </TouchableOpacity>

      <ScrollView>
        {recipe.image ? (
          <Image source={{ uri: recipe.image }} style={styles.image} />
        ) : (
          <View style={[styles.image, styles.imagePlaceholder]} />
        )}

        <View style={styles.body}>
          <Text style={styles.title}>{recipe.title}</Text>
          <Text style={styles.prepTime}>Prep time: {recipe.prep_time} min</Text>

          <Text style={styles.sectionHeader}>Ingredients</Text>
          {Array.isArray(recipe.ingredients) ? (
            (recipe.ingredients as Ingredient[]).map((ing, idx) => (
              <Text key={idx} style={styles.ingredientLine}>
                • {ing.name} — {ing.weight}{ing.unit}
              </Text>
            ))
          ) : (
            <Text style={styles.ingredientLine}>{recipe.ingredients}</Text>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingTop: 60,
  },
  backButton: {
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  backText: {
    fontSize: 16,
    color: '#007AFF',
    fontWeight: '500',
  },
  image: {
    width: '100%',
    height: 220,
  },
  imagePlaceholder: {
    backgroundColor: '#f0f0f0',
  },
  body: {
    padding: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 6,
  },
  prepTime: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
  },
  sectionHeader: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  ingredientLine: {
    fontSize: 14,
    color: '#444',
    lineHeight: 22,
  },
});
