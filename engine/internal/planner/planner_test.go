package planner

import (
	"fmt"
	"slices"
	"testing"

	"example.com/engine/internal/content"
	"example.com/engine/internal/contract"
)

func load(t *testing.T) *content.Content {
	t.Helper()
	c, err := content.Load("../../../api/content/words.json")
	if err != nil {
		t.Fatal(err)
	}
	return c
}

// fixture: a fixed word list, so these tests don't change when the curriculum grows.
// Level 1 = hand, fish, water; level 2 = elephant.
func fixture(t *testing.T) *content.Content {
	t.Helper()
	c, err := content.Parse([]byte(`{"words": [
		{"id": "hand", "text": "ដៃ", "level": 1, "slots": [{"kind": "consonant", "piece": "ដ"}, {"kind": "vowel", "piece": "ៃ"}], "picture": "hand.png", "audio": "hand.mp3"},
		{"id": "fish", "text": "ត្រី", "level": 1, "slots": [{"kind": "consonant", "piece": "ត"}, {"kind": "subscript", "piece": "្រ"}, {"kind": "vowel", "piece": "ី"}], "picture": "fish.png", "audio": "fish.mp3"},
		{"id": "water", "text": "ទឹក", "level": 1, "slots": [{"kind": "consonant", "piece": "ទ"}, {"kind": "vowel", "piece": "ឹ"}, {"kind": "consonant", "piece": "ក"}], "picture": "water.png", "audio": "water.mp3"},
		{"id": "elephant", "text": "ដំរី", "level": 2, "slots": [{"kind": "consonant", "piece": "ដ"}, {"kind": "sign", "piece": "ំ"}, {"kind": "consonant", "piece": "រ"}, {"kind": "vowel", "piece": "ី"}], "picture": "elephant.png", "audio": "elephant.mp3"}
	]}`))
	if err != nil {
		t.Fatal(err)
	}
	return c
}

func child() contract.ChildState {
	return contract.ChildState{Level: 1, Pieces: map[string]contract.PieceState{}, Confusions: map[string]map[string]int{}}
}

func TestDecoys(t *testing.T) {
	for correct, want := range []int{1, 1, 2, 2, 3, 3} {
		if got := Decoys(contract.PieceState{Correct: correct}); got != want {
			t.Errorf("correct %d: %d decoys, want %d", correct, got, want)
		}
	}
}

// Over many seeds: every question is valid.
func TestNextTapAlwaysValid(t *testing.T) {
	c := load(t)
	for i := range 200 {
		q := NextTap(c, child(), Seed(fmt.Sprint(i)))
		w, ok := c.Word(q.WordId)
		if !ok || w.Level > 1 {
			t.Fatalf("seed %d: word %q not allowed", i, q.WordId)
		}
		want := w.Slots[q.BlankSlots[0]]
		if n := countOf(q.Choices, want.Piece); n != 1 {
			t.Fatalf("seed %d: right piece appears %d times in %q", i, n, q.Choices)
		}
		for _, p := range q.Choices {
			if !slices.Contains(c.Inventory(want.Kind), p) {
				t.Fatalf("seed %d: decoy %q is not a %s", i, p, want.Kind)
			}
		}
		if len(slices.Compact(slices.Sorted(slices.Values(q.Choices)))) != len(q.Choices) {
			t.Fatalf("seed %d: duplicate choices %q", i, q.Choices)
		}
	}
}

func TestSameSeedSameQuestion(t *testing.T) {
	c := load(t)
	a := NextTap(c, child(), Seed("x"))
	b := NextTap(c, child(), Seed("x"))
	if fmt.Sprint(a) != fmt.Sprint(b) {
		t.Errorf("%v != %v", a, b)
	}
}

func TestAvoidsRecentWords(t *testing.T) {
	c := fixture(t)
	st := child()
	st.RecentWords = []string{"hand", "water"} // level 1 = hand, fish, water
	for i := range 50 {
		if q := NextTap(c, st, Seed(fmt.Sprint(i))); q.WordId != "fish" {
			t.Fatalf("seed %d: got %q, want fish", i, q.WordId)
		}
	}
	st.RecentWords = []string{"fish", "hand", "water"} // all recent: still gives a word
	if q := NextTap(c, st, Seed("y")); q.WordId == "" || q.WordId == "elephant" {
		t.Errorf("got %q", q.WordId)
	}
}

func TestBlanksWeakestPiece(t *testing.T) {
	c := fixture(t)
	st := child()
	st.RecentWords = []string{"hand", "water"} // force fish = ត ្រ ី
	st.Pieces["ត"] = contract.PieceState{Seen: 5, Correct: 5}
	st.Pieces["ី"] = contract.PieceState{Seen: 5, Correct: 5}
	st.Pieces["្រ"] = contract.PieceState{Seen: 5, Correct: 1}
	if q := NextTap(c, st, Seed("z")); q.BlankSlots[0] != 1 {
		t.Errorf("blanked slot %d, want 1 (្រ, the weakest)", q.BlankSlots[0])
	}
}

func TestConfusedPieceIsDecoy(t *testing.T) {
	c := fixture(t)
	st := child()
	st.RecentWords = []string{"hand", "water"}
	st.Pieces["ត"] = contract.PieceState{Seen: 5, Correct: 5}
	st.Pieces["ី"] = contract.PieceState{Seen: 5, Correct: 5}
	st.Pieces["្រ"] = contract.PieceState{Seen: 5, Correct: 1}
	st.Confusions["្រ"] = map[string]int{"្ល": 3, "្ក": 1}
	for i := range 20 {
		q := NextTap(c, st, Seed(fmt.Sprint(i)))
		if !slices.Contains(q.Choices, "្ល") || len(q.Choices) != 2 {
			t.Fatalf("seed %d: choices %q, want ្រ + ្ល (most confused)", i, q.Choices)
		}
	}
}

func TestRemember(t *testing.T) {
	got := Remember([]string{"a", "b", "c", "d", "e"}, "f")
	if !slices.Equal(got, []string{"b", "c", "d", "e", "f"}) {
		t.Errorf("got %v", got)
	}
}

func countOf(s []string, v string) (n int) {
	for _, x := range s {
		if x == v {
			n++
		}
	}
	return n
}

func TestNeverAsksInactiveWords(t *testing.T) {
	c, err := content.Parse([]byte(`{"words":[
	  {"id":"hand","text":"ដៃ","level":1,"picture":"p","audio":"a","slots":[{"kind":"consonant","piece":"ដ"},{"kind":"vowel","piece":"ៃ"}]},
	  {"id":"old","text":"ដា","level":1,"picture":"p","audio":"a","active":false,"slots":[{"kind":"consonant","piece":"ដ"},{"kind":"vowel","piece":"ា"}]}]}`))
	if err != nil {
		t.Fatal(err)
	}
	st := child()
	st.RecentWords = []string{"hand"} // even when the only active word was just asked
	for i := range 50 {
		if q := NextTap(c, st, Seed(fmt.Sprint(i))); q.WordId != "hand" {
			t.Fatalf("seed %d: asked %q", i, q.WordId)
		}
	}
}

// Over many seeds: every Match question is valid.
func TestNextMatchAlwaysValid(t *testing.T) {
	c := load(t)
	for i := range 200 {
		q := NextMatch(c, child(), Seed(fmt.Sprint(i)))
		w, ok := c.Word(q.WordId)
		if !ok || w.Level > 1 {
			t.Fatalf("seed %d: word %q not allowed", i, q.WordId)
		}
		if q.Mode != contract.Match || q.BlankSlots == nil || len(q.BlankSlots) != 0 {
			t.Fatalf("seed %d: %+v, want match with blankSlots []", i, q)
		}
		if len(q.Choices) != 4 || countOf(q.Choices, q.WordId) != 1 {
			t.Fatalf("seed %d: choices %q, want 4 with %q once", i, q.Choices, q.WordId)
		}
		if len(slices.Compact(slices.Sorted(slices.Values(q.Choices)))) != 4 {
			t.Fatalf("seed %d: duplicate choices %q", i, q.Choices)
		}
		for _, id := range q.Choices {
			if _, ok := c.Word(id); !ok {
				t.Fatalf("seed %d: unknown word %q in choices", i, id)
			}
		}
	}
}

func TestNextMatchFewWords(t *testing.T) {
	c, err := content.Parse([]byte(`{"words":[
	  {"id":"hand","text":"ដៃ","level":1,"picture":"p","audio":"a","slots":[{"kind":"consonant","piece":"ដ"},{"kind":"vowel","piece":"ៃ"}]},
	  {"id":"old","text":"ដា","level":1,"picture":"p","audio":"a","active":false,"slots":[{"kind":"consonant","piece":"ដ"},{"kind":"vowel","piece":"ា"}]},
	  {"id":"water","text":"ទឹក","level":1,"picture":"p","audio":"a","slots":[{"kind":"consonant","piece":"ទ"},{"kind":"vowel","piece":"ឹ"},{"kind":"consonant","piece":"ក"}]}]}`))
	if err != nil {
		t.Fatal(err)
	}
	for i := range 20 {
		q := NextMatch(c, child(), Seed(fmt.Sprint(i)))
		if len(q.Choices) != 2 || slices.Contains(q.Choices, "old") {
			t.Fatalf("seed %d: choices %q, want the 2 active words", i, q.Choices)
		}
	}
}

func TestNextGivesBothModes(t *testing.T) {
	c := load(t)
	count := map[contract.Mode]int{}
	for i := range 200 {
		count[Next(c, child(), Seed(fmt.Sprint(i))).Mode]++
	}
	if count[contract.Match] < 60 || count[contract.Tap] < 60 || len(count) != 2 {
		t.Errorf("modes over 200 questions: %v, want about half match, half tap", count)
	}
	a, b := Next(c, child(), Seed("x")), Next(c, child(), Seed("x"))
	if fmt.Sprint(a) != fmt.Sprint(b) {
		t.Errorf("same seed, different question: %v != %v", a, b)
	}
}
