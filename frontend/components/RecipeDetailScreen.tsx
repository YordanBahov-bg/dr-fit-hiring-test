import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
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
    let cancelled = false;

    setLoading(true);
    setError(null);
    setRecipe(null);

    fetchRecipe(recipeId)
      .then((data) => {
        if (cancelled) return;
        setRecipe(data);
        setLoading(false);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(String(e));
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [recipeId]);

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={styles.backButton}>
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.topBarTitle} numberOfLines={1}>
          Recipe
        </Text>
        <View style={styles.rightSpacer} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>Error: {error}</Text>
        </View>
      ) : recipe ? (
        <View style={styles.content}>
          {recipe.image ? (
            <Image source={{ uri: recipe.image }} style={styles.image} />
          ) : (
            <View style={[styles.image, styles.imagePlaceholder]} />
          )}

          <View style={styles.body}>
            <Text style={styles.title}>{recipe.title}</Text>
            <Text style={styles.prepTime}>Prep time: {recipe.prep_time} min</Text>

            <View style={styles.ingredientsBlock}>
              <Text style={styles.sectionHeader}>Ingredients</Text>
              {recipe.ingredients.length > 0 ? (
                recipe.ingredients.map((ing, idx) => (
                  <Text key={`${recipe.id}:${idx}`} style={styles.ingredientLine}>
                    • {ing.name}
                    {typeof ing.weight === 'number' ? ` — ${ing.weight}` : ''}
                    {ing.unit ? `${ing.unit}` : ''}
                  </Text>
                ))
              ) : (
                <Text style={styles.ingredientLine}>No ingredients listed.</Text>
              )}
            </View>
          </View>
        </View>
      ) : (
        <View style={styles.center}>
          <Text style={styles.errorText}>Recipe not found.</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingTop: 60,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingBottom: 10,
  },
  backButton: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#eaeaea',
  },
  backText: {
    fontSize: 14,
    fontWeight: '600',
  },
  topBarTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '700',
    paddingHorizontal: 10,
  },
  rightSpacer: {
    width: 58,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    color: '#cc0000',
    padding: 20,
    textAlign: 'center',
  },
  content: {
    flex: 1,
  },
  image: {
    width: '100%',
    height: 220,
    backgroundColor: '#f0f0f0',
  },
  imagePlaceholder: {
    backgroundColor: '#e9e9e9',
  },
  body: {
    padding: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 6,
  },
  prepTime: {
    fontSize: 14,
    color: '#666',
    marginBottom: 14,
  },
  ingredientsBlock: {
    marginTop: 6,
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 8,
  },
  ingredientLine: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
    marginBottom: 4,
  },
});

