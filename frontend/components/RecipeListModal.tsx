import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { fetchRecipes, Recipe } from '../api/recipes';

export function RecipeListModal() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [query, setQuery] = useState('');
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchRecipes()
      .then((data) => {
        setRecipes(data);
        setLoading(false);
      })
      .catch((e) => {
        setError(String(e));
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Error: {error}</Text>
      </View>
    );
  }

  const visibleRecipes = recipes.filter((recipe) =>
    recipe.title.toLowerCase().includes(query.trim().toLowerCase()),
  );

  if (selectedRecipe) {
    return (
      <View style={styles.container}>
        <View style={styles.headerRow}>
          <TouchableOpacity
            style={styles.backButton}
            activeOpacity={0.7}
            onPress={() => setSelectedRecipe(null)}
          >
            <Text style={styles.backButtonText}>Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>
            Recipe details
          </Text>
        </View>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.detailContent}>
          <RecipeImage recipe={selectedRecipe} style={styles.detailImage} />
          <Text style={styles.detailTitle}>{selectedRecipe.title}</Text>
          <Text style={styles.prepTime}>Prep: {selectedRecipe.prep_time} min</Text>
          <View style={styles.ingredientsBlock}>
            <Text style={styles.ingredientsHeader}>Ingredients</Text>
            {selectedRecipe.ingredients.length > 0 ? (
              selectedRecipe.ingredients.map((ingredient, idx) => (
                <Text key={`${ingredient.name}-${idx}`} style={styles.ingredientLine}>
                  {formatIngredient(ingredient)}
                </Text>
              ))
            ) : (
              <Text style={styles.ingredientLine}>No ingredients listed.</Text>
            )}
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Recipes</Text>
      <TextInput
        style={styles.searchInput}
        value={query}
        onChangeText={setQuery}
        placeholder="Search recipes"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
      />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.listContent}>
        {visibleRecipes.map((recipe) => (
          <TouchableOpacity
            key={recipe.id}
            style={styles.card}
            activeOpacity={0.7}
            onPress={() => setSelectedRecipe(recipe)}
          >
            <RecipeImage recipe={recipe} style={styles.image} />
            <View style={styles.cardBody}>
              <Text style={styles.title}>{recipe.title}</Text>
              <Text style={styles.prepTime}>Prep: {recipe.prep_time} min</Text>
              <View style={styles.ingredientsBlock}>
                <Text style={styles.ingredientsHeader}>Ingredients</Text>
                {recipe.ingredients.map((ing, idx) => (
                  <Text key={`${ing.name}-${idx}`} style={styles.ingredientLine}>
                    {formatIngredient(ing)}
                  </Text>
                ))}
              </View>
            </View>
          </TouchableOpacity>
        ))}
        {visibleRecipes.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No recipes match your search.</Text>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

function RecipeImage({
  recipe,
  style,
}: {
  recipe: Recipe;
  style: object;
}) {
  if (!recipe.image) {
    return (
      <View style={[styles.image, styles.imagePlaceholder, style]}>
        <Text style={styles.imagePlaceholderText}>{recipe.title.charAt(0).toUpperCase()}</Text>
      </View>
    );
  }

  return <Image source={{ uri: recipe.image }} style={style} />;
}

function formatIngredient(ingredient: Recipe['ingredients'][number]) {
  const amount = ingredient.weight > 0 ? ` - ${ingredient.weight}${ingredient.unit}` : '';
  return `${ingredient.name}${amount}`;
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
  header: {
    fontSize: 24,
    fontWeight: '700',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  headerTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: '700',
  },
  backButton: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  backButtonText: {
    color: '#2563eb',
    fontSize: 16,
    fontWeight: '600',
  },
  searchInput: {
    height: 44,
    marginHorizontal: 16,
    marginBottom: 8,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    fontSize: 16,
    backgroundColor: '#fafafa',
  },
  scroll: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 24,
  },
  detailContent: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  card: {
    marginHorizontal: 16,
    marginVertical: 8,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#eee',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  image: {
    width: '100%',
    height: 160,
    backgroundColor: '#f0f0f0',
  },
  detailImage: {
    width: '100%',
    height: 240,
    borderRadius: 8,
    marginBottom: 16,
    backgroundColor: '#f0f0f0',
  },
  imagePlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#eef2ff',
  },
  imagePlaceholderText: {
    color: '#334155',
    fontSize: 42,
    fontWeight: '700',
  },
  cardBody: {
    padding: 14,
  },
  title: {
    fontSize: 17,
    fontWeight: '600',
    marginBottom: 4,
  },
  prepTime: {
    fontSize: 13,
    color: '#666',
    marginBottom: 10,
  },
  ingredientsBlock: {
    marginTop: 4,
  },
  ingredientsHeader: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 4,
    color: '#333',
  },
  detailTitle: {
    fontSize: 26,
    fontWeight: '700',
    marginBottom: 6,
  },
  ingredientLine: {
    fontSize: 13,
    color: '#444',
    lineHeight: 18,
  },
  emptyState: {
    padding: 32,
    alignItems: 'center',
  },
  emptyStateText: {
    color: '#666',
    fontSize: 15,
  },
});
