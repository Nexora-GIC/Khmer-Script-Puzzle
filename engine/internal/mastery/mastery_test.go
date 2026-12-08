package mastery

import (
	"encoding/json"
	"math"
	"slices"
	"testing"

	"example.com/engine/internal/contract"
	"example.com/engine/internal/judge"
)

func TestRecord(t *testing.T) {
	in := contract.ChildState{
		Level:      1,
		Pieces:     map[string]contract.PieceState{"្រ": {Seen: 2, Correct: 1, Mastery: 0.4}},
		Confusions: map[string]map[string]int{"្រ": {"្ល": 1}},
	}
	out := Record(in, []judge.Result{
		{Expected: "្រ", Given: "្ល", Correct: false},
		{Expected: "ត", Given: "ត", Correct: true},
	}, 0.25)

	if got := out.Pieces["្រ"]; got.Seen != 3 || got.Correct != 1 || got.Mastery >= 0.4 {
		t.Errorf("្រ = %+v, want seen 3 correct 1, mastery below 0.4", got)
	}
	if got := out.Pieces["ត"]; got.Seen != 1 || got.Correct != 1 || got.Mastery <= PInit {
		t.Errorf("ត = %+v, want seen 1 correct 1, mastery above PInit", got)
	}
	if got := out.Confusions["្រ"]["្ល"]; got != 2 {
		t.Errorf("confusion = %d, want 2", got)
	}
	// input untouched
	if in.Pieces["្រ"].Seen != 2 || in.Pieces["្រ"].Mastery != 0.4 || in.Confusions["្រ"]["្ល"] != 1 {
		t.Error("Record changed its input")
	}
}

func TestUpdateKnownValues(t *testing.T) {
	// right, right, wrong, right, right in Tap with 4 buttons
	want := []float64{0.5526, 0.8440, 0.5061, 0.8187, 0.9508}
	k := PInit
	for i, correct := range []bool{true, true, false, true, true} {
		k = Update(k, correct, 0.25)
		if math.Abs(k-want[i]) > 0.0001 {
			t.Fatalf("step %d: %.4f, want %.4f", i+1, k, want[i])
		}
	}
}

func TestUpdateDirection(t *testing.T) {
	for _, k := range []float64{0.01, PInit, 0.5, 0.9, 0.99} {
		if up := Update(k, true, 0.25); up <= k {
			t.Errorf("right from %.2f → %.4f, want higher", k, up)
		}
		if down := Update(k, false, 0.25); down >= k && k > PLearn {
			t.Errorf("wrong from %.2f → %.4f, want lower", k, down)
		}
		for _, g := range []float64{0, 0.05, 0.25, 0.5} {
			for _, c := range []bool{true, false} {
				if v := Update(k, c, g); v < 0 || v > 1 || math.IsNaN(v) {
					t.Errorf("Update(%.2f, %v, %.2f) = %v, want 0..1", k, c, g, v)
				}
			}
		}
	}
}

func TestLuckyGuessCountsLess(t *testing.T) {
	two := Update(PInit, true, 0.5)   // 2 buttons: easy to guess
	four := Update(PInit, true, 0.25) // 4 buttons
	write := Update(PInit, true, 0.05)
	if !(two < four && four < write) {
		t.Errorf("right answer: 2 buttons %.3f, 4 buttons %.3f, write %.3f; want rising", two, four, write)
	}
}

func TestStreakReachesMastered(t *testing.T) {
	ps := contract.PieceState{}
	st := contract.ChildState{Pieces: map[string]contract.PieceState{}}
	for i := 1; i <= 10; i++ {
		st = Record(st, []judge.Result{{Expected: "ក", Given: "ក", Correct: true}}, 0.25)
		ps = st.Pieces["ក"]
		if Mastered(ps) {
			if i < 3 {
				t.Errorf("mastered after %d right answers, too fast", i)
			}
			return
		}
	}
	t.Errorf("not mastered after 10 right answers: %.3f", ps.Mastery)
}

func TestNeverScoredStartsAtPInit(t *testing.T) {
	if got := Current(contract.PieceState{}); got != PInit {
		t.Errorf("new piece = %v, want %v", got, PInit)
	}
	// counted before mastery existed (mastery 0): start from PInit too
	if got := Current(contract.PieceState{Seen: 3, Correct: 2}); got != PInit {
		t.Errorf("old piece = %v, want %v", got, PInit)
	}
}

func TestGuess(t *testing.T) {
	tap := func(n int) contract.Question {
		return contract.Question{Mode: contract.Tap, Choices: make([]string, n)}
	}
	cases := []struct {
		q    contract.Question
		want float64
	}{
		{tap(2), 0.5}, {tap(4), 0.25}, {tap(0), 0.5},
		{contract.Question{Mode: contract.Write}, 0.05},
		{contract.Question{Mode: contract.Match}, 0},
	}
	for _, c := range cases {
		if got := Guess(c.q); got != c.want {
			t.Errorf("Guess(%s, %d choices) = %v, want %v", c.q.Mode, len(c.q.Choices), got, c.want)
		}
	}
}

func TestTopConfusions(t *testing.T) {
	st := contract.ChildState{Confusions: map[string]map[string]int{
		"្រ": {"្ល": 3, "្ន": 1},
		"ប":  {"ព": 3},
		"ត":  {"ក": 0},
	}}
	got := TopConfusions(st, 2)
	want := []Confusion{{"ប", "ព", 3}, {"្រ", "្ល", 3}}
	if !slices.Equal(got, want) {
		t.Errorf("top 2 = %v, want %v", got, want)
	}
	if all := TopConfusions(st, 10); len(all) != 3 {
		t.Errorf("all = %v, want 3 (zero counts left out)", all)
	}
	if none := TopConfusions(contract.ChildState{}, 3); none == nil || len(none) != 0 {
		t.Errorf("empty state = %#v, want empty list", none)
	}
}

func TestCloneEmptyEncodesAsEmpty(t *testing.T) {
	b, _ := json.Marshal(Clone(contract.ChildState{}))
	if got := string(b); got != `{"confusions":{},"level":1,"pieces":{},"recentWords":[]}` {
		t.Errorf("got %s", got)
	}
}
