package recognize

import "math"

// Point represents a single point in a handwritten stroke.
type Point struct {
	X        float64 `json:"x"`
	Y        float64 `json:"y"`
	StrokeID int     `json:"strokeId"`
}

// Template represents a reference letter piece.
type Template struct {
	Label  string  `json:"label"`
	Points []Point `json:"points"`
}

// MatchResult contains the recognition result.
type MatchResult struct {
	Label    string
	Distance float64
}

const NumPoints = 32
const DefaultThreshold = 1.5

// distance calculates the Euclidean distance between two points.
func distance(a, b Point) float64 {
	return math.Hypot(a.X-b.X, a.Y-b.Y)
}

// pathLength calculates the total length of all strokes.
func pathLength(points []Point) float64 {
	total := 0.0

	for i := 1; i < len(points); i++ {
		if points[i].StrokeID == points[i-1].StrokeID {
			total += distance(points[i-1], points[i])
		}
	}

	return total
}

// resample converts handwriting into n evenly spaced points.
func resample(points []Point, n int) []Point {
	if len(points) == 0 || n < 2 {
		return nil
	}

	length := pathLength(points)
	if length == 0 || math.IsNaN(length) || math.IsInf(length, 0) {
		return nil
	}

	interval := length / float64(n-1)
	accumulated := 0.0

	result := make([]Point, 0, n)
	result = append(result, points[0])

	for i := 1; i < len(points); i++ {
		a := points[i-1]
		b := points[i]

		if a.StrokeID != b.StrokeID {
			continue
		}

		d := distance(a, b)

		for d > 0 && accumulated+d >= interval &&
			len(result) < n {

			ratio := (interval - accumulated) / d

			q := Point{
				X:        a.X + ratio*(b.X-a.X),
				Y:        a.Y + ratio*(b.Y-a.Y),
				StrokeID: b.StrokeID,
			}

			result = append(result, q)

			a = q
			d = distance(a, b)
			accumulated = 0
		}

		accumulated += d
	}

	for len(result) < n {
		result = append(result, points[len(points)-1])
	}

	return result
}

// scale standardizes the size while preserving proportions.
func scale(points []Point) []Point {
	if len(points) == 0 {
		return nil
	}

	minX, maxX := points[0].X, points[0].X
	minY, maxY := points[0].Y, points[0].Y

	for _, p := range points {
		minX = math.Min(minX, p.X)
		maxX = math.Max(maxX, p.X)
		minY = math.Min(minY, p.Y)
		maxY = math.Max(maxY, p.Y)
	}

	size := math.Max(maxX-minX, maxY-minY)

	if size <= 0 || math.IsNaN(size) || math.IsInf(size, 0) {
		return nil
	}

	result := make([]Point, len(points))

	for i, p := range points {
		result[i] = Point{
			X:        (p.X - minX) / size,
			Y:        (p.Y - minY) / size,
			StrokeID: p.StrokeID,
		}
	}

	return result
}

// centroid calculates the center of the point cloud.
func centroid(points []Point) Point {
	if len(points) == 0 {
		return Point{}
	}

	var center Point

	for _, p := range points {
		center.X += p.X
		center.Y += p.Y
	}

	center.X /= float64(len(points))
	center.Y /= float64(len(points))

	return center
}

// translate moves the center to (0, 0).
func translate(points []Point) []Point {
	center := centroid(points)
	result := make([]Point, len(points))

	for i, p := range points {
		result[i] = Point{
			X:        p.X - center.X,
			Y:        p.Y - center.Y,
			StrokeID: p.StrokeID,
		}
	}

	return result
}

// normalize prepares handwriting for comparison.
func normalize(points []Point) []Point {
	for _, p := range points {
		if math.IsNaN(p.X) || math.IsNaN(p.Y) ||
			math.IsInf(p.X, 0) || math.IsInf(p.Y, 0) {
			return nil
		}
	}

	points = resample(points, NumPoints)
	points = scale(points)

	if len(points) == 0 {
		return nil
	}

	return translate(points)
}

// cloudDistance calculates the weighted distance between two point clouds.
func cloudDistance(a, b []Point, start int) float64 {
	n := len(a)
	matched := make([]bool, n)
	sum := 0.0

	for offset := 0; offset < n; offset++ {
		i := (start + offset) % n

		minDistance := math.Inf(1)
		bestIndex := -1

		for j := 0; j < n; j++ {
			if matched[j] {
				continue
			}

			d := distance(a[i], b[j])

			if d < minDistance {
				minDistance = d
				bestIndex = j
			}
		}

		matched[bestIndex] = true

		weight := 1.0 - float64(offset)/float64(n)
		sum += weight * minDistance
	}

	return sum
}

// greedyCloudMatch compares two normalized point clouds.
func greedyCloudMatch(a, b []Point) float64 {
	if len(a) == 0 || len(a) != len(b) {
		return math.Inf(1)
	}

	n := len(a)
	step := int(math.Floor(math.Sqrt(float64(n))))
	best := math.Inf(1)

	for i := 0; i < n; i += step {
		d1 := cloudDistance(a, b, i)
		d2 := cloudDistance(b, a, i)

		best = math.Min(best, math.Min(d1, d2))
	}

	return best
}

// Recognize finds the closest matching reference template.
func Recognize(points []Point, templates []Template) MatchResult {
	result := MatchResult{
		Distance: math.Inf(1),
	}

	input := normalize(points)

	if len(input) == 0 {
		return result
	}

	for _, template := range templates {
		reference := normalize(template.Points)

		if len(reference) == 0 {
			continue
		}

		d := greedyCloudMatch(input, reference)

		if d < result.Distance {
			result.Label = template.Label
			result.Distance = d
		}
	}

	return result
}

// RecognizeWithThreshold rejects drawings that are too
// different from the reference templates.
func RecognizeWithThreshold(
	points []Point,
	templates []Template,
	threshold float64,
) MatchResult {
	result := Recognize(points, templates)

	if result.Distance > threshold {
		result.Label = ""
	}

	return result
}
