import React from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../App';
import { Ingredient } from '../api/recipes';

type Props = NativeStackScreenProps<RootStackParamList, 'RecipeDetail'>;

export function RecipeDetailScreen({ route, navigation }: Props) {
  const { recipe } = route.params;
  const hasImage = typeof recipe.image === 'string' && recipe.image.length > 0;
  const ingredients = Array.isArray(recipe.ingredients) ? recipe.ingredients : null;

  return (
    <ScrollView style={styles.container}>
      {hasImage ? (
        <Image source={{ uri: recipe.image }} style={styles.image} />
      ) : (
        <View style={[styles.image, styles.imagePlaceholder]}>
          <Text style={styles.imagePlaceholderText}>No image</Text>
        </View>
      )}
      <View style={styles.body}>
        <Text style={styles.title}>{recipe.title}</Text>
        <Text style={styles.prepTime}>Prep: {recipe.prep_time ?? 'N/A'} min</Text>
        <Text style={styles.sectionHeader}>Ingredients</Text>
        {ingredients ? (
          ingredients.map((ing: Ingredient, idx: number) => (
            <Text key={idx} style={styles.ingredientLine}>
              • {ing.name} — {ing.weight}{ing.unit}
            </Text>
          ))
        ) : (
          <Text style={styles.ingredientLine}>{recipe.ingredients as string}</Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  image: {
    width: '100%',
    height: 240,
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
  body: {
    padding: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 6,
  },
  prepTime: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
    color: '#333',
  },
  ingredientLine: {
    fontSize: 14,
    color: '#444',
    lineHeight: 22,
  },
});