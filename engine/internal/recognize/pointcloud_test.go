package recognize

import (
	"math"
	"os"
	"path/filepath"
	"testing"
)

func TestResample(t *testing.T) {
	points := []Point{
		{X: 0, Y: 0, StrokeID: 1},
		{X: 50, Y: 0, StrokeID: 1},
		{X: 100, Y: 0, StrokeID: 1},
	}

	result := resample(points, NumPoints)

	if len(result) != NumPoints {
		t.Fatalf("expected %d points, got %d",
			NumPoints, len(result))
	}

	for i, p := range result {
		expected := float64(i) * 100 / float64(NumPoints-1)

		if math.Abs(p.X-expected) > 0.000001 {
			t.Errorf("point %d: expected %f, got %f",
				i, expected, p.X)
		}
	}
}

func TestNormalize(t *testing.T) {
	a := []Point{
		{X: 0, Y: 0, StrokeID: 1},
		{X: 50, Y: 100, StrokeID: 1},
		{X: 100, Y: 0, StrokeID: 1},
	}

	b := []Point{
		{X: 200, Y: 300, StrokeID: 1},
		{X: 300, Y: 500, StrokeID: 1},
		{X: 400, Y: 300, StrokeID: 1},
	}

	normalizedA := normalize(a)
	normalizedB := normalize(b)

	if len(normalizedA) != NumPoints ||
		len(normalizedB) != NumPoints {
		t.Fatal("incorrect number of points")
	}

	for i := range normalizedA {
		if distance(normalizedA[i], normalizedB[i]) > 0.000001 {
			t.Errorf("normalized point %d does not match", i)
		}
	}

	center := centroid(normalizedA)

	if math.Abs(center.X) > 0.000001 ||
		math.Abs(center.Y) > 0.000001 {
		t.Error("drawing is not centered")
	}
}

func TestRecognize(t *testing.T) {
	templates := []Template{
		{
			Label: "horizontal",
			Points: []Point{
				{X: 0, Y: 0, StrokeID: 1},
				{X: 100, Y: 0, StrokeID: 1},
			},
		},
		{
			Label: "vertical",
			Points: []Point{
				{X: 0, Y: 0, StrokeID: 1},
				{X: 0, Y: 100, StrokeID: 1},
			},
		},
	}

	input := []Point{
		{X: 20, Y: 50, StrokeID: 1},
		{X: 200, Y: 50, StrokeID: 1},
	}

	result := Recognize(input, templates)

	if result.Label != "horizontal" {
		t.Fatalf("expected horizontal, got %s",
			result.Label)
	}

	if result.Distance > 0.000001 {
		t.Errorf("unexpected distance: %f",
			result.Distance)
	}
}

func TestLoadTemplates(t *testing.T) {
	dir := t.TempDir()

	data := `{
		"label": "ក",
		"points": [
			{"x": 0, "y": 0, "strokeId": 1},
			{"x": 50, "y": 100, "strokeId": 1},
			{"x": 100, "y": 0, "strokeId": 1}
		]
	}`

	file := filepath.Join(dir, "ka.json")

	if err := os.WriteFile(file, []byte(data), 0644); err != nil {
		t.Fatal(err)
	}

	templates, err := LoadTemplates(dir)

	if err != nil {
		t.Fatal(err)
	}

	if len(templates) != 1 {
		t.Fatal("expected one template")
	}

	if templates[0].Label != "ក" {
		t.Fatal("incorrect template label")
	}

	if len(templates[0].Points) != 3 {
		t.Fatal("incorrect number of points")
	}
}

func TestKhmerRecognition(t *testing.T) {
	templates, err := LoadTemplates("testdata/templates")
	if err != nil {
		t.Fatal(err)
	}

	samples, err := LoadTemplates("testdata/samples")
	if err != nil {
		t.Fatal(err)
	}

	correct := 0

	for _, sample := range samples {
		result := Recognize(sample.Points, templates)

		if result.Label == sample.Label {
			correct++
		}

		t.Logf("Expected: %s | Predicted: %s | Distance: %.4f",
			sample.Label,
			result.Label,
			result.Distance)
	}

	accuracy := float64(correct) / float64(len(samples)) * 100

	t.Logf("Accuracy: %.2f%% (%d/%d)",
		accuracy, correct, len(samples))
}

func TestInvalidRecognition(t *testing.T) {
	templates, err := LoadTemplates("testdata/templates")
	if err != nil {
		t.Fatal(err)
	}

	samples, err := LoadTemplates("testdata/invalid")
	if err != nil {
		t.Fatal(err)
	}

	for i, sample := range samples {
		result := Recognize(sample.Points, templates)

		t.Logf("Invalid drawing %d | Predicted: %s | Distance: %.4f",
			i+1,
			result.Label,
			result.Distance)
	}
}

func TestRejection(t *testing.T) {
	templates, err := LoadTemplates("testdata/templates")
	if err != nil {
		t.Fatal(err)
	}

	valid, err := LoadTemplates("testdata/samples")
	if err != nil {
		t.Fatal(err)
	}

	invalid, err := LoadTemplates("testdata/invalid")
	if err != nil {
		t.Fatal(err)
	}

	for _, sample := range valid {
		result := RecognizeWithThreshold(
			sample.Points, templates, DefaultThreshold,
		)

		if result.Label != sample.Label {
			t.Errorf("Expected %s, got %s",
				sample.Label, result.Label)
		} else {
			t.Logf("Accepted: %s | Distance: %.4f",
				result.Label, result.Distance)
		}
	}

	for i, sample := range invalid {
		result := RecognizeWithThreshold(
			sample.Points, templates, DefaultThreshold,
		)

		if result.Label != "" {
			t.Errorf("Invalid drawing %d was accepted", i+1)
		} else {
			t.Logf("Rejected drawing %d | Distance: %.4f",
				i+1, result.Distance)
		}
	}
}
