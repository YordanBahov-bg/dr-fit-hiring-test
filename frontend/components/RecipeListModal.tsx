import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
} from "react-native";
import { fetchRecipes, Recipe } from "../api/recipes";

export function RecipeListModal() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<number[]>([]);

  const toggleFavorite = (id: number) => {
  setFavorites((prev) =>
    prev.includes(id)
      ? prev.filter((x) => x !== id)
      : [...prev, id]
  );
};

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

  const renderItem = ({ item: recipe }: { item: Recipe }) => {

    const isFavorite = favorites.includes(recipe.id);

    const hasImage =
      typeof recipe.image === "string" && recipe.image.trim().length > 0;

    return (
      <TouchableOpacity style={styles.card} activeOpacity={0.7}>
        {hasImage ? (
          <Image source={{ uri: recipe.image }} style={styles.image} />
        ) : (
          <View style={styles.image} />
        )}

        <View style={styles.cardBody}>
          <Text style={styles.title}>{recipe.title}</Text>
          <TouchableOpacity
  onPress={() => toggleFavorite(recipe.id)}
  style={{ position: "absolute", right: 10, top: 10, zIndex: 10 }}
>
  <Text style={{ fontSize: 22 }}>
    {isFavorite ? "❤️" : "🤍"}
  </Text>
</TouchableOpacity>
          <Text style={styles.prepTime}>Prep: {recipe.prep_time} min</Text>

          <View style={styles.ingredientsBlock}>
            <Text style={styles.ingredientsHeader}>Ingredients:</Text>

            {Array.isArray(recipe.ingredients) ? (
              recipe.ingredients.map((ing, idx) => (
                <Text key={idx} style={styles.ingredientLine}>
                  • {ing.name} — {ing.weight}
                  {ing.unit}
                </Text>
              ))
            ) : (
              <Text style={styles.ingredientLine}>• {recipe.ingredients}</Text>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Recipes</Text>

      <FlatList
        data={recipes}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={{ paddingBottom: 20 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    paddingTop: 60,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  errorText: {
    color: "#cc0000",
    padding: 20,
    textAlign: "center",
  },
  header: {
    fontSize: 24,
    fontWeight: "700",
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  scroll: {
    flex: 1,
  },
  card: {
    marginHorizontal: 16,
    marginVertical: 8,
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#eee",
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  image: {
    width: "100%",
    height: 160,
    backgroundColor: "#f0f0f0",
  },
  cardBody: {
    padding: 14,
  },
  title: {
    fontSize: 17,
    fontWeight: "600",
    marginBottom: 4,
  },
  prepTime: {
    fontSize: 13,
    color: "#666",
    marginBottom: 10,
  },
  ingredientsBlock: {
    marginTop: 4,
  },
  ingredientsHeader: {
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 4,
    color: "#333",
  },
  ingredientLine: {
    fontSize: 13,
    color: "#444",
    lineHeight: 18,
  },
});
