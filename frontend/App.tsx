import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, StyleSheet, View } from 'react-native';
import { RecipeListModal } from './components/RecipeListModal';
import { RecipeDetailScreen } from './components/RecipeDetailScreen';

export default function App() {
  const [selectedRecipeId, setSelectedRecipeId] = useState<number | null>(null);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="auto" />
      <View style={styles.stack}>
        <RecipeListModal onSelectRecipe={setSelectedRecipeId} />
        {selectedRecipeId != null && (
          <View style={styles.detailOverlay}>
            <RecipeDetailScreen
              recipeId={selectedRecipeId}
              onBack={() => setSelectedRecipeId(null)}
            />
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  stack: {
    flex: 1,
  },
  detailOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#fff',
  },
});
