import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import {
  fetchRecipe,
  Recipe,
  RecipeNotFoundError,
} from '../api/recipes';
import { RecipeBadge } from './RecipeBadge';
import { RecipeIngredients } from './RecipeIngredients';

type Props = {
  recipeId: number;
  onBack: () => void;
};

export function RecipeDetailScreen({ recipeId, onBack }: Props) {
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setNotFound(false);
    setError(null);
    setRecipe(null);

    fetchRecipe(recipeId)
      .then(setRecipe)
      .catch((e) => {
        if (e instanceof RecipeNotFoundError) {
          setNotFound(true);
        } else {
          setError(String(e));
        }
      })
      .finally(() => setLoading(false));
  }, [recipeId]);

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.backButton} onPress={onBack} activeOpacity={0.7}>
        <Text style={styles.backText}>← Back</Text>
      </TouchableOpacity>

      {loading && (
        <View style={styles.center}>
          <ActivityIndicator size="large" />
        </View>
      )}

      {!loading && notFound && (
        <View style={styles.center}>
          <Text style={styles.messageText}>Recipe not found</Text>
        </View>
      )}

      {!loading && error && (
        <View style={styles.center}>
          <Text style={styles.errorText}>Error: {error}</Text>
        </View>
      )}

      {!loading && recipe && (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
          <RecipeBadge imageUrl={recipe.image} variant="banner" bannerHeight={220} />
          <View style={styles.body}>
            <Text style={styles.title}>{recipe.title}</Text>
            <Text style={styles.prepTime}>Prep time: {recipe.prep_time} min</Text>
            <RecipeIngredients ingredients={recipe.ingredients} />
          </View>
        </ScrollView>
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
  backButton: {
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  backText: {
    fontSize: 17,
    color: '#007aff',
    fontWeight: '500',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  messageText: {
    fontSize: 16,
    color: '#666',
  },
  errorText: {
    color: '#cc0000',
    padding: 20,
    textAlign: 'center',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  body: {
    padding: 20,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    marginBottom: 8,
    color: '#111',
  },
  prepTime: {
    fontSize: 16,
    color: '#666',
    marginBottom: 4,
  },
});
