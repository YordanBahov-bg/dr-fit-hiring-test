package models

import "encoding/json"

type Ingredient struct {
	Name   string  `json:"name"`
	Unit   string  `json:"unit"`
	Weight float64 `json:"weight"`
}

type Recipe struct {
	ID          int          `json:"id"`
	Title       string       `json:"title"`
	Image       *string      `json:"image"`
	PrepTime    int          `json:"prep_time"`
	Ingredients []Ingredient `json:"ingredients"`
}

// UnmarshalJSON handles both array-of-objects and plain string formats
func (r *Recipe) UnmarshalJSON(data []byte) error {
	// Use an alias to avoid infinite recursion
	type Alias struct {
		ID          int             `json:"id"`
		Title       string          `json:"title"`
		Image       *string         `json:"image"`
		PrepTime    int             `json:"prep_time"`
		Ingredients json.RawMessage `json:"ingredients"`
	}

	var a Alias
	if err := json.Unmarshal(data, &a); err != nil {
		return err
	}

	r.ID = a.ID
	r.Title = a.Title
	r.Image = a.Image
	r.PrepTime = a.PrepTime

	// Try structured array first
	var structured []Ingredient
	if err := json.Unmarshal(a.Ingredients, &structured); err == nil {
		r.Ingredients = structured
		return nil
	}

	// Fallback: it's a plain string — wrap it as a single ingredient
	var raw string
	if err := json.Unmarshal(a.Ingredients, &raw); err == nil {
		r.Ingredients = []Ingredient{
			{Name: raw, Unit: "", Weight: 0},
		}
		return nil
	}

	// null / empty / unknown — return empty slice, not nil
	r.Ingredients = []Ingredient{}
	return nil
}
