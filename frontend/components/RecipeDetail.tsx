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
import { RecipeIngredients } from './RecipeIngredients';
import { RecipeTimer } from './RecipeTimer';

type Props = {
  id: number;
  onBack: () => void;
};

export function RecipeDetail({ id, onBack }: Props) {
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    fetchRecipe(id)
      .then((data) => {
        if (!active) return;
        setRecipe(data);
        setLoading(false);
      })
      .catch((e) => {
        if (!active) return;
        setError(String(e));
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.backRow} onPress={onBack} hitSlop={12}>
        <Text style={styles.backText}>‹ Back</Text>
      </TouchableOpacity>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>Error: {error}</Text>
        </View>
      ) : recipe ? (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {recipe.image ? (
            <Image source={{ uri: recipe.image }} style={styles.image} />
          ) : (
            <View style={styles.image} />
          )}

          <Text style={styles.title}>{recipe.title}</Text>
          <Text style={styles.prepTime}>Prep: {recipe.prep_time} min</Text>

          <Text style={styles.sectionHeader}>Ingredients</Text>
          <RecipeIngredients ingredients={recipe.ingredients} />

          <RecipeTimer initialMinutes={recipe.prep_time} />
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
  },
  errorText: {
    color: '#cc0000',
    padding: 20,
    textAlign: 'center',
  },
  backRow: {
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  backText: {
    fontSize: 17,
    color: '#007aff',
    fontWeight: '600',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  image: {
    width: '100%',
    height: 220,
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 4,
  },
  prepTime: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  sectionHeader: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 8,
    color: '#333',
  },
});
