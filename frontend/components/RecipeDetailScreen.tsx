import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { fetchRecipe, Recipe } from '../api/recipes';
import { RecipeImage } from './RecipeImage';
import { IngredientList } from './IngredientList';

type Props = {
  recipeId: number;
  onBack: () => void;
};

export function RecipeDetailScreen({ recipeId, onBack }: Props) {
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    fetchRecipe(recipeId)
      .then((data) => {
        if (active) {
          setRecipe(data);
          setLoading(false);
        }
      })
      .catch((e) => {
        if (active) {
          setError(String(e));
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [recipeId]);

  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={onBack} style={styles.backBtn} activeOpacity={0.7}>
        <Text style={styles.backText}>‹ Back</Text>
      </TouchableOpacity>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>Could not load recipe.</Text>
          <Text style={styles.errorDetail}>{error}</Text>
        </View>
      ) : recipe ? (
        <ScrollView>
          <RecipeImage uri={recipe.image} height={220} />
          <View style={styles.body}>
            <Text style={styles.title}>{recipe.title}</Text>
            <Text style={styles.prepTime}>Prep: {recipe.prep_time} min</Text>
            <IngredientList ingredients={recipe.ingredients} />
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
  backBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  backText: {
    fontSize: 17,
    color: '#007aff',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorText: {
    color: '#cc0000',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 6,
  },
  errorDetail: {
    color: '#999',
    fontSize: 12,
    textAlign: 'center',
  },
  body: {
    padding: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 6,
  },
  prepTime: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
  },
});
