import { View, TextInput, TouchableOpacity, StyleSheet } from 'react-native'
import React, { useEffect, useState } from 'react'
import { Ionicons } from '@expo/vector-icons'
import { useDebounce } from '@uidotdev/usehooks';
import { recipeStore } from '../store/recipe.store';

const SearchBar = () => {
    const [query, setQuery] = useState('')
    const debouncedSearchTerm = useDebounce(query, 300);

    useEffect(() => {
        recipeStore.setQuery(debouncedSearchTerm)
    }, [debouncedSearchTerm])

    const handleChange = (text: string) => {
        setQuery(text)
    }

    const handleClear = () => {
        setQuery('')
        recipeStore.setQuery('')
    }

    return (
        <View style={styles.container}>
            <Ionicons name="search" size={18} color="#9ca3af" style={styles.searchIcon} />

            <TextInput
                style={styles.input}
                value={query}
                onChangeText={handleChange}
                placeholder={'search dish name'}
                placeholderTextColor="#9ca3af"
                returnKeyType="search"
            />

            {query.length > 0 && (
                <TouchableOpacity onPress={handleClear} style={styles.clearBtn} activeOpacity={0.7}>
                    <Ionicons name="close-circle" size={18} color="#9ca3af" />
                </TouchableOpacity>
            )}
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f3f4f6',
        borderRadius: 12,
        paddingHorizontal: 12,
        height: 44,
        marginHorizontal: 16,
    },
    searchIcon: {
        marginRight: 8,
    },
    input: {
        flex: 1,
        fontSize: 15,
        color: '#111827',
        paddingVertical: 0, // fixes Android vertical offset
    },
    clearBtn: {
        marginLeft: 8,
        padding: 2,
    },
})

export default SearchBar