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
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { fetchRecipes, Recipe } from '../api/recipes';
import { RootStackParamList } from '../App';

type Nav = NativeStackNavigationProp<RootStackParamList, 'RecipeList'>;

export function RecipeListModal() {
  const navigation = useNavigation<Nav>();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [query, setQuery] = useState('');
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

  const filtered = recipes.filter((r) =>
    r.title.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Recipes</Text>
      <TextInput
        style={styles.searchInput}
        placeholder="Search recipes..."
        value={query}
        onChangeText={setQuery}
        clearButtonMode="while-editing"
      />
      <ScrollView style={styles.scroll}>
        {filtered.length === 0 && (
          <Text style={styles.emptyText}>No recipes found for '{query}'</Text>
        )}
        {filtered.map((recipe) => {
          const ingredients = Array.isArray(recipe.ingredients)
            ? recipe.ingredients
            : null;
          const hasImage = typeof recipe.image === 'string' && recipe.image.length > 0;

          return (
            <TouchableOpacity
              key={recipe.id}
              style={styles.card}
              activeOpacity={0.7}
              onPress={() => navigation.navigate('RecipeDetail', { recipe })}
            >
              {hasImage ? (
                <Image source={{ uri: recipe.image }} style={styles.image} />
              ) : (
                <View style={[styles.image, styles.imagePlaceholder]}>
                  <Text style={styles.imagePlaceholderText}>No image</Text>
                </View>
              )}
              <View style={styles.cardBody}>
                <Text style={styles.title}>{recipe.title}</Text>
                <Text style={styles.prepTime}>Prep: {recipe.prep_time ?? 'N/A'} min</Text>
                <View style={styles.ingredientsBlock}>
                  <Text style={styles.ingredientsHeader}>Ingredients:</Text>
                  {ingredients ? (
                    ingredients.map((ing, idx) => (
                      <Text key={idx} style={styles.ingredientLine}>
                        • {ing.name} — {ing.weight}{ing.unit}
                      </Text>
                    ))
                  ) : (
                    <Text style={styles.ingredientLine}>{recipe.ingredients as string}</Text>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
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
  searchInput: {
    marginHorizontal: 16,
    marginBottom: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#ddd',
    fontSize: 15,
    backgroundColor: '#fafafa',
  },
  emptyText: {
    textAlign: 'center',
    color: '#999',
    marginTop: 40,
    fontSize: 15,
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
  imagePlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  imagePlaceholderText: {
    color: '#aaa',
    fontSize: 13,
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
});