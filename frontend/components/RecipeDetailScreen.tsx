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
import { IngredientsView } from './IngredientsView';
import { RecipeImage } from './RecipeImage';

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
        if (e instanceof RecipeNotFoundError) {
          setError('This recipe was not found.');
        } else {
          setError(String(e));
        }
        setLoading(false);
      });
  }, [recipeId]);

  return (
    <View style={styles.container}>
      <TouchableOpacity
        onPress={onBack}
        style={styles.backButton}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel="Back to recipes"
      >
        <Text style={styles.backChevron}>‹</Text>
        <Text style={styles.backLabel}>Back to recipes</Text>
      </TouchableOpacity>

      {loading && (
        <View style={styles.center}>
          <ActivityIndicator size="large" />
        </View>
      )}

      {!loading && error && (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {!loading && recipe && (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
          <RecipeImage
            image={recipe.image}
            containerStyle={styles.imageContainer}
            imageStyle={styles.image}
          />
          <Text style={styles.title}>{recipe.title}</Text>
          <Text style={styles.prepTime}>Prep: {recipe.prep_time} min</Text>
          <Text style={styles.ingredientsHeader}>Ingredients</Text>
          <IngredientsView ingredients={recipe.ingredients} />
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
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginHorizontal: 20,
    marginBottom: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 10,
    backgroundColor: '#f7f7f7',
  },
  backChevron: {
    fontSize: 22,
    lineHeight: 22,
    color: '#333',
    marginRight: 6,
    marginTop: -2,
  },
  backLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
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
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  imageContainer: {
    height: 220,
    borderRadius: 12,
    marginBottom: 16,
  },
  image: {
    height: 220,
    borderRadius: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
  },
  prepTime: {
    fontSize: 15,
    color: '#666',
    marginBottom: 16,
  },
  ingredientsHeader: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    color: '#333',
  },
});
