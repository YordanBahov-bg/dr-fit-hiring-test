import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, StyleSheet } from 'react-native';
import { RecipeListModal } from './components/RecipeListModal';
import { RecipeDetailScreen } from './components/RecipeDetailScreen';

export default function App() {
  const [selectedRecipeId, setSelectedRecipeId] = useState<number | null>(null);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="auto" />
      {selectedRecipeId !== null ? (
        <RecipeDetailScreen
          recipeId={selectedRecipeId}
          onBack={() => setSelectedRecipeId(null)}
        />
      ) : (
        <RecipeListModal onSelectRecipe={setSelectedRecipeId} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
});
