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
import { isImageMissingInData, recipeImageUri } from '../utils/recipe';

type Props = {
  image: unknown;
  containerStyle?: StyleProp<ViewStyle>;
  imageStyle?: StyleProp<ImageStyle>;
};

export function RecipeImage({ image, containerStyle, imageStyle }: Props) {
  const uri = recipeImageUri(image);
  const missingInData = isImageMissingInData(image);
  const [loadFailed, setLoadFailed] = useState(false);

  if (!uri || loadFailed) {
    const title = missingInData ? 'No photo in recipe' : 'Image could not load';
    const hint = missingInData
      ? 'Not provided in recipe data'
      : 'Link may be broken or unreachable';

    return (
      <View style={[styles.container, styles.placeholder, containerStyle]}>
        <Text style={styles.placeholderTitle}>{title}</Text>
        <Text style={styles.placeholderHint}>{hint}</Text>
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
    paddingHorizontal: 12,
  },
  placeholderTitle: {
    color: '#555',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  placeholderHint: {
    color: '#888',
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
});
