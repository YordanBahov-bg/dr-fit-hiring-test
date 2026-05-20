import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  PanResponder,
} from 'react-native';
import { fetchRecipe, Recipe } from '../api/recipes';

type Props = {
  recipeId: number;
  onClose: () => void;
};

export function RecipeDetail({ recipeId, onClose }: Props) {
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const swipeBack = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) =>
        g.x0 < 32 && g.dx > 8 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderRelease: (_e, g) => {
        if (g.dx > 80 && Math.abs(g.dy) < 80) onClose();
      },
    }),
  ).current;

  useEffect(() => {
    setLoading(true);
    setError(null);
    setRecipe(null);
    fetchRecipe(recipeId)
      .then((data) => {
        setRecipe(data);
        setLoading(false);
      })
      .catch((e) => {
        setError(String(e));
        setLoading(false);
      });
  }, [recipeId]);

  return (
    <View style={styles.container} {...swipeBack.panHandlers}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={onClose} hitSlop={16} style={styles.backButton}>
          <Text style={styles.backIcon}>‹</Text>
        </TouchableOpacity>
      </View>

      {loading && (
        <View style={styles.center}>
          <ActivityIndicator size="large" />
        </View>
      )}

      {!loading && error && (
        <View style={styles.center}>
          <Text style={styles.errorText}>Error: {error}</Text>
        </View>
      )}

      {!loading && !error && recipe && (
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
            {recipe.ingredients.map((ing, idx) => (
              <Text key={idx} style={styles.ingredientLine}>
                • {ing.name}
                {ing.weight ? ` — ${ing.weight}${ing.unit ?? ''}` : ''}
              </Text>
            ))}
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
  topBar: {
    paddingHorizontal: 12,
    paddingBottom: 4,
  },
  backButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backIcon: {
    fontSize: 38,
    lineHeight: 38,
    fontWeight: '300',
    color: '#0a7ea4',
    marginTop: -6,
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
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    color: '#222',
  },
  ingredientLine: {
    fontSize: 15,
    color: '#333',
    lineHeight: 22,
  },
});
