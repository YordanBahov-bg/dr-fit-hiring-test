import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';

type Props = {
  uri: string | null;
  height?: number;
};

// Renders the recipe image, falling back to a placeholder when the source is
// missing. recipes.json has image: null (ids 3, 7) and "" (id 9), both of which
// are invalid <Image> URIs, so guard before rendering.
export function RecipeImage({ uri, height = 160 }: Props) {
  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={{ width: '100%', height, backgroundColor: '#f0f0f0' }}
      />
    );
  }

  return (
    <View
      style={{
        width: '100%',
        height,
        backgroundColor: '#f0f0f0',
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <Text style={styles.placeholderText}>No image</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  placeholderText: {
    color: '#999',
    fontSize: 13,
  },
});
