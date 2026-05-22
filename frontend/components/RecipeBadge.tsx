import React from 'react';
import { View, Image, StyleSheet } from 'react-native';

type Props = {
  imageUrl: string | null | undefined;
  size?: number;
  variant?: 'badge' | 'banner';
  bannerHeight?: number;
};

export function RecipeBadge({
  imageUrl,
  size = 32,
  variant = 'badge',
  bannerHeight = 160,
}: Props) {
  const uri = imageUrl?.trim() || null;

  if (variant === 'banner') {
    const bannerStyle = { height: bannerHeight };
    if (uri) {
      return <Image source={{ uri }} style={[styles.banner, bannerStyle]} />;
    }
    return <View style={[styles.banner, styles.placeholder, bannerStyle]} />;
  }

  const style = { width: size, height: size, borderRadius: size / 2 };
  if (uri) {
    return <Image source={{ uri }} style={[styles.badge, style]} />;
  }
  return <View style={[styles.badge, styles.placeholder, style]} />;
}

const styles = StyleSheet.create({
  badge: {
    borderWidth: 1,
    borderColor: '#e5e5e5',
  },
  banner: {
    width: '100%',
    backgroundColor: '#f0f0f0',
  },
  placeholder: {
    backgroundColor: '#d0d0d0',
  },
});
