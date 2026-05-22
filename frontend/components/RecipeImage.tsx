import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
  type ImageStyle,
} from 'react-native';
import { recipeImageUri } from '../utils/recipe';

type Props = {
  image: unknown;
  containerStyle?: StyleProp<ViewStyle>;
  imageStyle?: StyleProp<ImageStyle>;
};

export function RecipeImage({ image, containerStyle, imageStyle }: Props) {
  const uri = recipeImageUri(image);
  const [loadFailed, setLoadFailed] = useState(false);

  if (!uri || loadFailed) {
    return (
      <View style={[styles.container, styles.placeholder, containerStyle]}>
        <Text style={styles.placeholderText}>No image</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, containerStyle]}>
      <Image
        source={{ uri }}
        style={[styles.image, imageStyle]}
        resizeMode="cover"
        onError={() => setLoadFailed(true)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    overflow: 'hidden',
    backgroundColor: '#f0f0f0',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    color: '#888',
    fontSize: 13,
  },
});
