import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { fetchRecipe, Recipe } from '../api/recipes';

type Props = {
  recipeId: number;
  onBack: () => void;
};

export function RecipeDetailScreen({ recipeId, onBack }: Props) {
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetchRecipe(recipeId)
      .then((data) => {
        setRecipe(data);
        setLoading(false);
      })
      .catch((e: unknown) => {
        setError(e instanceof Error ? e.message : String(e));
        setLoading(false);
      });
  }, [recipeId]);

  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={onBack} style={styles.backButton} activeOpacity={0.7}>
        <Text style={styles.backText}>‹ Back</Text>
      </TouchableOpacity>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : recipe ? (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {recipe.image ? (
            <Image source={{ uri: recipe.image }} style={styles.image} />
          ) : (
            <View style={[styles.image, styles.imagePlaceholder]} />
          )}
          <View style={styles.body}>
            <Text style={styles.title}>{recipe.title}</Text>
            <Text style={styles.prepTime}>Prep: {recipe.prep_time} min</Text>
            <Text style={styles.ingredientsHeader}>Ingredients</Text>
            {Array.isArray(recipe.ingredients) ? (
              recipe.ingredients.map((ing, idx) => (
                <Text key={idx} style={styles.ingredientLine}>
                  • {ing.name} — {ing.weight}{ing.unit}
                </Text>
              ))
            ) : (
              <Text style={styles.ingredientLine}>{recipe.ingredients}</Text>
            )}
          </View>
        </ScrollView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingTop: 60,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  backButton: {
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  backText: {
    fontSize: 17,
    color: '#0a84ff',
    fontWeight: '500',
  },
  errorText: {
    color: '#cc0000',
    textAlign: 'center',
    fontSize: 15,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  image: {
    width: '100%',
    height: 240,
    backgroundColor: '#f0f0f0',
  },
  imagePlaceholder: {
    backgroundColor: '#d0d0d0',
  },
  body: {
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 6,
  },
  prepTime: {
    fontSize: 14,
    color: '#666',
    marginBottom: 18,
  },
  ingredientsHeader: {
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
