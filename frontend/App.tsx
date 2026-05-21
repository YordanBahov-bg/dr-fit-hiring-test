import React from 'react';
import { StatusBar } from 'expo-status-bar';
import {  StyleSheet } from 'react-native';
import { RecipeListModal } from './components/RecipeListModal';
import { SafeAreaView } from "react-native-safe-area-context";


export default function App() {
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="auto" />
      <RecipeListModal />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
});
