import React, { useEffect, useState, useMemo } from 'react';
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);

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

  const filteredRecipes = useMemo(() => {
    if (!searchQuery) return recipes;
    return recipes.filter(r => r.title.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [recipes, searchQuery]);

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

  if (selectedRecipe) {
    return (
      <View style={styles.container}>
        <TouchableOpacity style={styles.backButton} onPress={() => setSelectedRecipe(null)}>
          <Text style={styles.backButtonText}>← Back to recipes</Text>
        </TouchableOpacity>
        <ScrollView style={styles.scroll}>
          {selectedRecipe.image ? (
            <Image source={{ uri: selectedRecipe.image }} style={styles.detailImage} />
          ) : (
            <View style={[styles.detailImage, styles.placeholderImage]}>
              <Text style={styles.placeholderText}>No Image</Text>
            </View>
          )}
          <View style={styles.detailBody}>
            <Text style={styles.detailTitle}>{selectedRecipe.title}</Text>
            <Text style={styles.prepTime}>Prep: {selectedRecipe.prep_time} min</Text>
            <View style={styles.ingredientsBlock}>
              <Text style={styles.ingredientsHeader}>Ingredients:</Text>
              {typeof selectedRecipe.ingredients === 'string' ? (
                <Text style={styles.ingredientLine}>{selectedRecipe.ingredients}</Text>
              ) : (
                selectedRecipe.ingredients.map((ing, idx) => (
                  <Text key={idx} style={styles.ingredientLine}>
                    • {ing.name} — {ing.weight}{ing.unit}
                  </Text>
                ))
              )}
            </View>
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Recipes</Text>
      
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search recipes..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      <ScrollView style={styles.scroll}>
        {filteredRecipes.map((recipe) => (
          <TouchableOpacity 
            key={recipe.id} 
            style={styles.card} 
            activeOpacity={0.7}
            onPress={() => setSelectedRecipe(recipe)}
          >
            {recipe.image ? (
              <Image source={{ uri: recipe.image }} style={styles.image} />
            ) : (
              <View style={[styles.image, styles.placeholderImage]}>
                <Text style={styles.placeholderText}>No Image</Text>
              </View>
            )}
            <View style={styles.cardBody}>
              <Text style={styles.title}>{recipe.title}</Text>
              <Text style={styles.prepTime}>Prep: {recipe.prep_time} min</Text>
              <View style={styles.ingredientsBlock}>
                <Text style={styles.ingredientsHeader}>Ingredients:</Text>
                {typeof recipe.ingredients === 'string' ? (
                  <Text style={styles.ingredientLine} numberOfLines={2}>{recipe.ingredients}</Text>
                ) : (
                  recipe.ingredients.map((ing, idx) => (
                    <Text key={idx} style={styles.ingredientLine}>
                      • {ing.name} — {ing.weight}{ing.unit}
                    </Text>
                  ))
                )}
              </View>
            </View>
          </TouchableOpacity>
        ))}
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
  searchContainer: {
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  searchInput: {
    backgroundColor: '#f5f5f5',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 8,
    fontSize: 16,
  },
  scroll: {
    flex: 1,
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
  placeholderImage: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#e0e0e0',
  },
  placeholderText: {
    color: '#888',
    fontWeight: '600',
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
  ingredientLine: {
    fontSize: 13,
    color: '#444',
    lineHeight: 18,
  },
  backButton: {
    paddingHorizontal: 20,
    paddingBottom: 15,
  },
  backButtonText: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '600',
  },
  detailImage: {
    width: '100%',
    height: 250,
  },
  detailBody: {
    padding: 20,
  },
  detailTitle: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
  },
});
