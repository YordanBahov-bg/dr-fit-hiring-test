package models

import (
	"encoding/json"
	"strings"
)

type Ingredient struct {
	Name   string `json:"name"`
	Weight int    `json:"weight"`
	Unit   string `json:"unit"`
}

type Recipe struct {
	ID          int          `json:"id"`
	Title       string       `json:"title"`
	Image       *string      `json:"image"`
	PrepTime    int          `json:"prep_time"`
	Ingredients []Ingredient `json:"ingredients"`
}

// UnmarshalJSON normalizes the source data, which is inconsistent: some recipes
// store ingredients as a structured array, others as a free-text string. The API
// always exposes []Ingredient so every client gets a single, predictable shape.
func (r *Recipe) UnmarshalJSON(data []byte) error {
	type alias struct {
		ID          int             `json:"id"`
		Title       string          `json:"title"`
		Image       *string         `json:"image"`
		PrepTime    int             `json:"prep_time"`
		Ingredients json.RawMessage `json:"ingredients"`
	}

	var a alias
	if err := json.Unmarshal(data, &a); err != nil {
		return err
	}

	ingredients, err := parseIngredients(a.Ingredients)
	if err != nil {
		return err
	}

	r.ID = a.ID
	r.Title = a.Title
	r.Image = a.Image
	r.PrepTime = a.PrepTime
	r.Ingredients = ingredients
	return nil
}

// parseIngredients accepts either a structured array or a free-text string and
// always returns a (possibly empty) slice. A free-text string is split on commas
// into name-only ingredients, since it carries no per-item weight/unit data.
func parseIngredients(raw json.RawMessage) ([]Ingredient, error) {
	if len(raw) == 0 || string(raw) == "null" {
		return []Ingredient{}, nil
	}

	var structured []Ingredient
	if err := json.Unmarshal(raw, &structured); err == nil {
		return structured, nil
	}

	var freeText string
	if err := json.Unmarshal(raw, &freeText); err != nil {
		return nil, err
	}

	parsed := []Ingredient{}
	for _, part := range strings.Split(freeText, ",") {
		name := strings.TrimSpace(part)
		if name == "" {
			continue
		}
		parsed = append(parsed, Ingredient{Name: name})
	}
	return parsed, nil
}
