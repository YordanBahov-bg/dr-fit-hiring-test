package models

import "strings"

type Recipe struct {
	ID          int         `json:"id"`
	Title       string      `json:"title"`
	Image       *string     `json:"image"`
	PrepTime    int         `json:"prep_time"`
	Ingredients interface{} `json:"ingredients"`
}

type NormalizedIngredient struct {
	Name   string  `json:"name"`
	Weight float64 `json:"weight"`
	Unit   string  `json:"unit"`
}

type NormalizedRecipe struct {
	ID          int                   `json:"id"`
	Title       string                `json:"title"`
	Image       *string               `json:"image"`
	PrepTime    int                   `json:"prep_time"`
	Ingredients []NormalizedIngredient `json:"ingredients"`
}

func (r *Recipe) Normalize() NormalizedRecipe {
	nr := NormalizedRecipe{
		ID:       r.ID,
		Title:    r.Title,
		PrepTime: r.PrepTime,
	}

	// Normalize image: treat empty string as null
	if r.Image != nil && *r.Image == "" {
		nr.Image = nil
	} else {
		nr.Image = r.Image
	}

	// Normalize ingredients: handle both array and string formats
	switch v := r.Ingredients.(type) {
	case []interface{}:
		for _, item := range v {
			if m, ok := item.(map[string]interface{}); ok {
				ing := NormalizedIngredient{}
				if name, ok := m["name"].(string); ok {
					ing.Name = name
				}
				if weight, ok := m["weight"].(float64); ok {
					ing.Weight = weight
				}
				if unit, ok := m["unit"].(string); ok {
					ing.Unit = unit
				}
				nr.Ingredients = append(nr.Ingredients, ing)
			}
		}
	case string:
		parts := strings.Split(v, ",")
		for _, p := range parts {
			trimmed := strings.TrimSpace(p)
			if trimmed != "" {
				nr.Ingredients = append(nr.Ingredients, NormalizedIngredient{
					Name: trimmed,
				})
			}
		}
	}

	return nr
}
