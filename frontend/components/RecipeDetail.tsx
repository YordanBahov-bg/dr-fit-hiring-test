import React from 'react';
import {
    ActivityIndicator,
    Image,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import useSWR from 'swr';
import { fetchRecipe } from '../api/recipes';
import { RootStackParamList } from '../App';

type Props = NativeStackScreenProps<RootStackParamList, 'RecipeDetail'>;

export function RecipeDetail({ route, navigation }: Props) {
    const { id } = route.params;
    const { data: recipe, isLoading, error } = useSWR(`recipe/${id}`, () => fetchRecipe(id));

    if (isLoading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" />
            </View>
        );
    }

    if (error || !recipe) {
        return (
            <View style={styles.center}>
                <Text style={styles.errorText}>Failed to load recipe.</Text>
            </View>
        );
    }

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.content}>
            {/* Back button */}
            <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
                <Ionicons name="arrow-back" size={22} color="#111" />
            </TouchableOpacity>

            {/* Image */}
            {recipe.image ? (
                <Image source={{ uri: recipe.image }} style={styles.image} />
            ) : (
                <View style={styles.imageFallback}>
                    <Text style={styles.imageFallbackText}>No Image</Text>
                </View>
            )}

            {/* Meta */}
            <View style={styles.meta}>
                <Text style={styles.title}>{recipe.title}</Text>
                <View style={styles.prepRow}>
                    <Ionicons name="time-outline" size={15} color="#666" />
                    <Text style={styles.prepTime}> {recipe.prep_time} min</Text>
                </View>
            </View>

            {/* Ingredients */}
            <View style={styles.section}>
                <Text style={styles.sectionHeader}>Ingredients</Text>
                {recipe.ingredients.map((ing, idx) => (
                    <View key={idx} style={styles.ingredientRow}>
                        <View style={styles.bullet} />
                        <Text style={styles.ingredientText}>
                            {ing.name}
                            {ing.weight > 0 ? ` — ${ing.weight}${ing.unit}` : ''}
                        </Text>
                    </View>
                ))}
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    content: {
        paddingBottom: 40,
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    errorText: {
        color: '#cc0000',
        fontSize: 15,
    },
    backBtn: {
        position: 'absolute',
        top: 52,
        left: 16,
        zIndex: 10,
        backgroundColor: '#ffffffcc',
        padding: 8,
        borderRadius: 20,
    },
    image: {
        width: '100%',
        height: 260,
        backgroundColor: '#f0f0f0',
    },
    imageFallback: {
        width: '100%',
        height: 260,
        backgroundColor: '#dadada',
        justifyContent: 'center',
        alignItems: 'center',
    },
    imageFallbackText: {
        color: '#888',
        fontSize: 14,
    },
    meta: {
        paddingHorizontal: 20,
        paddingTop: 20,
        paddingBottom: 8,
    },
    title: {
        fontSize: 24,
        fontWeight: '700',
        color: '#111',
        marginBottom: 6,
    },
    prepRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    prepTime: {
        fontSize: 14,
        color: '#666',
    },
    section: {
        paddingHorizontal: 20,
        paddingTop: 16,
    },
    sectionHeader: {
        fontSize: 16,
        fontWeight: '700',
        color: '#111',
        marginBottom: 10,
    },
    ingredientRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    bullet: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: '#111',
        marginRight: 10,
    },
    ingredientText: {
        fontSize: 14,
        color: '#444',
        lineHeight: 20,
    },
});