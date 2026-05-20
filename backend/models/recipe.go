package models

import (
	"encoding/json"
	"strings"
)

type Ingredient struct {
	Name   string  `json:"name"`
	Weight float64 `json:"weight,omitempty"`
	Unit   string  `json:"unit,omitempty"`
}

type Recipe struct {
	ID          int          `json:"id"`
	Title       string       `json:"title"`
	Image       *string      `json:"image"`
	PrepTime    int          `json:"prep_time"`
	Ingredients []Ingredient `json:"ingredients"`
}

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
	r.ID = a.ID
	r.Title = a.Title
	r.Image = a.Image
	r.PrepTime = a.PrepTime

	if len(a.Ingredients) == 0 || string(a.Ingredients) == "null" {
		r.Ingredients = []Ingredient{}
		return nil
	}
	if err := json.Unmarshal(a.Ingredients, &r.Ingredients); err == nil {
		return nil
	}
	var s string
	if err := json.Unmarshal(a.Ingredients, &s); err != nil {
		return err
	}
	r.Ingredients = []Ingredient{}
	for _, part := range strings.Split(s, ",") {
		if name := strings.TrimSpace(part); name != "" {
			r.Ingredients = append(r.Ingredients, Ingredient{Name: name})
		}
	}
	return nil
}
