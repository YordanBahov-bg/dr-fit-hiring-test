package handlers

import (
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
