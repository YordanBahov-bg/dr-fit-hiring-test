package handlers

import (
	"encoding/json"
	"os"
	"strconv"

	"dr-fit-hiring-test/backend/models"

	"github.com/gofiber/fiber/v2"
)

var recipes []models.Recipe

func LoadRecipes(path string) error {
	data, err := os.ReadFile(path)
	if err != nil {
		return err
	}
	return json.Unmarshal(data, &recipes)
}

func ListRecipes(c *fiber.Ctx) error {
	normalized := make([]models.NormalizedRecipe, len(recipes))
	for i := range recipes {
		normalized[i] = recipes[i].Normalize()
	}
	return c.JSON(normalized)
}

func GetRecipe(c *fiber.Ctx) error {
	idStr := c.Params("id")
	id, err := strconv.Atoi(idStr)
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid id"})
	}

	var found *models.Recipe
	for i := range recipes {
		if recipes[i].ID == id {
			found = &recipes[i]
			break
		}
	}

	if found == nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "not found"})
	}

	normalized := found.Normalize()
	return c.JSON(normalized)
}
