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
  Modal,
} from 'react-native';
import { fetchRecipes, Recipe } from '../api/recipes';

export function RecipeListModal() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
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

  const renderItem = (item: Recipe | null | undefined): React.ReactNode => {
    if (!item) {
      return null;
    }

    const itemName = item.title;

    if (!itemName) {
      return null;
    }

    const ingredients = Array.isArray(item.ingredients) ? item.ingredients : null;

    return (
      <TouchableOpacity
        key={item.id}
        style={styles.card}
        activeOpacity={0.7}
        onPress={() => setSelectedRecipe(item)}
      >
        <Image source={{ uri: item.image }} style={styles.image} />
        <View style={styles.cardBody}>
          <Text style={styles.title}>{itemName}</Text>
          <Text style={styles.prepTime}>Prep: {item.prep_time} min</Text>
          <View style={styles.ingredientsBlock}>
            <Text style={styles.ingredientsHeader}>Ingredients:</Text>
            {ingredients && ingredients.length > 0 ? (
              ingredients.map((ing, idx) => (
                <Text key={idx} style={styles.ingredientLine}>
                  • {ing.name} — {ing.weight}{ing.unit}
                </Text>
              ))
            ) : (
              <Text style={styles.ingredientLine}>No ingredients available</Text>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const normalizedSearchQuery = searchQuery.toLowerCase();
  const filteredRecipes = recipes.filter((recipe) => {
    if (!recipe.title) {
      return false;
    }

    return recipe.title.toLowerCase().includes(normalizedSearchQuery);
  });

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

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Recipes</Text>
      <TextInput
        style={styles.searchInput}
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="Search recipes"
        placeholderTextColor="#999"
      />
      <ScrollView style={styles.scroll}>
        {filteredRecipes.map(renderItem)}
      </ScrollView>
      <Modal visible={selectedRecipe !== null} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          {selectedRecipe && (
            <View style={styles.modalCard}>
              <ScrollView>
                <Text style={styles.detailTitle}>{selectedRecipe.title}</Text>
                <Image source={{ uri: selectedRecipe.image }} style={styles.detailImage} />
                <Text style={styles.detailPrepTime}>Prep: {selectedRecipe.prep_time} min</Text>
                <View style={styles.ingredientsBlock}>
                  <Text style={styles.ingredientsHeader}>Ingredients:</Text>
                  {Array.isArray(selectedRecipe.ingredients) && selectedRecipe.ingredients.length > 0 ? (
                    selectedRecipe.ingredients.map((ing, idx) => (
                      <Text key={idx} style={styles.ingredientLine}>
                        • {ing.name} — {ing.weight}{ing.unit}
                      </Text>
                    ))
                  ) : (
                    <Text style={styles.ingredientLine}>No ingredients available</Text>
                  )}
                </View>
                <TouchableOpacity
                  style={styles.closeButton}
                  activeOpacity={0.7}
                  onPress={() => setSelectedRecipe(null)}
                >
                  <Text style={styles.closeButtonText}>Close</Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          )}
        </View>
      </Modal>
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
  searchInput: {
    marginHorizontal: 16,
    marginBottom: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    fontSize: 16,
    color: '#111',
    backgroundColor: '#fafafa',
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
  detailImage: {
    width: '100%',
    height: 220,
    borderRadius: 14,
    backgroundColor: '#f0f0f0',
  },
  detailTitle: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 12,
  },
  detailPrepTime: {
    fontSize: 15,
    color: '#666',
    marginBottom: 14,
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
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  modalCard: {
    maxHeight: '85%',
    padding: 20,
    borderRadius: 20,
    backgroundColor: '#fff',
  },
  closeButton: {
    marginTop: 18,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#111',
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});
