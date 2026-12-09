package recognize

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
)

// LoadTemplates loads reference handwriting from JSON files.
func LoadTemplates(dir string) ([]Template, error) {
	files, err := filepath.Glob(filepath.Join(dir, "*.json"))
	if err != nil {
		return nil, err
	}

	var templates []Template

	for _, file := range files {
		data, err := os.ReadFile(file)
		if err != nil {
			return nil, err
		}

		var template Template

		if err := json.Unmarshal(data, &template); err != nil {
			return nil, fmt.Errorf("%s: %w", file, err)
		}

		if template.Label == "" || len(normalize(template.Points)) == 0 {
			return nil, fmt.Errorf("invalid template: %s", file)
		}

		templates = append(templates, template)
	}

	if len(templates) == 0 {
		return nil, fmt.Errorf("no templates found in %s", dir)
	}

	return templates, nil
}
