
import { makeAutoObservable, computed } from 'mobx'
import { Recipe } from '../api/recipes';

class RecipeStore {
    recipes: Recipe[] = []
    query: string = ''

    constructor() {
        makeAutoObservable(this)
    }

    setRecipes(data: Recipe[]) {
        this.recipes = data
    }

    setQuery(text: string) {
        this.query = text
    }

    get filteredRecipes(): Recipe[] {
        const q = this.query.trim().toLowerCase()
        if (!q) return this.recipes
        return this.recipes.filter((r) =>
            r.title.toLowerCase().includes(q)
        )
    }
}

export const recipeStore = new RecipeStore()