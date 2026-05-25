package handlers

import (
	"encoding/json"
	"io"
	"net/http/httptest"
	"testing"

	"dr-fit-hiring-test/backend/models"

	"github.com/gofiber/fiber/v2"
)

func newTestApp() *fiber.App {
	app := fiber.New()
	app.Get("/recipes/:id", GetRecipe)
	return app
}

func TestGetRecipe_Found(t *testing.T) {
	recipes = []models.Recipe{{ID: 1, Title: "Grilled Chicken Bowl"}}

	resp, err := newTestApp().Test(httptest.NewRequest("GET", "/recipes/1", nil))
	if err != nil {
		t.Fatalf("request failed: %v", err)
	}
	if resp.StatusCode != fiber.StatusOK {
		t.Errorf("existing recipe: got status %d, want 200", resp.StatusCode)
	}
}

func TestGetRecipe_NotFound(t *testing.T) {
	recipes = []models.Recipe{{ID: 1, Title: "Grilled Chicken Bowl"}}

	resp, err := newTestApp().Test(httptest.NewRequest("GET", "/recipes/999", nil))
	if err != nil {
		t.Fatalf("request failed: %v", err)
	}
	body, _ := io.ReadAll(resp.Body)
	if resp.StatusCode != fiber.StatusNotFound {
		t.Errorf("missing recipe: got status %d body %q, want 404", resp.StatusCode, body)
	}
}

// recipes.json stores some ingredients as a free-text string (ids 2, 5, 8) and
// others as a structured array. The API should normalize both to Ingredient[]
// so every client receives a consistent contract.
func TestGetRecipe_NormalizesStringIngredients(t *testing.T) {
	if err := LoadRecipes("../data/recipes.json"); err != nil {
		t.Fatalf("load real data: %v", err)
	}

	resp, err := newTestApp().Test(httptest.NewRequest("GET", "/recipes/2", nil))
	if err != nil {
		t.Fatalf("request failed: %v", err)
	}

	var body struct {
		Ingredients []struct {
			Name string `json:"name"`
		} `json:"ingredients"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&body); err != nil {
		t.Fatalf("recipe 2 ingredients should decode as an array, got: %v", err)
	}
	if len(body.Ingredients) == 0 {
		t.Errorf("recipe 2 (free-text ingredients) should normalize to a non-empty array, got 0")
	}
	if len(body.Ingredients) > 0 && body.Ingredients[0].Name == "" {
		t.Errorf("normalized ingredient should carry a name")
	}
}

func TestGetRecipe_InvalidID(t *testing.T) {
	recipes = []models.Recipe{{ID: 1, Title: "Grilled Chicken Bowl"}}

	resp, err := newTestApp().Test(httptest.NewRequest("GET", "/recipes/abc", nil))
	if err != nil {
		t.Fatalf("request failed: %v", err)
	}
	if resp.StatusCode != fiber.StatusBadRequest {
		t.Errorf("invalid id: got status %d, want 400", resp.StatusCode)
	}
}
