package mastery

import (
	"encoding/json"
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
	})

	if got := out.Pieces["្រ"]; got.Seen != 3 || got.Correct != 1 || got.Mastery != 0.4 {
		t.Errorf("្រ = %+v, want seen 3 correct 1, mastery unchanged", got)
	}
	if got := out.Pieces["ត"]; got.Seen != 1 || got.Correct != 1 {
		t.Errorf("ត = %+v", got)
	}
	if got := out.Confusions["្រ"]["្ល"]; got != 2 {
		t.Errorf("confusion = %d, want 2", got)
	}
	// input untouched
	if in.Pieces["្រ"].Seen != 2 || in.Confusions["្រ"]["្ល"] != 1 {
		t.Error("Record changed its input")
	}
}

func TestCloneEmptyEncodesAsEmpty(t *testing.T) {
	b, _ := json.Marshal(Clone(contract.ChildState{}))
	if got := string(b); got != `{"confusions":{},"level":1,"pieces":{},"recentWords":[]}` {
		t.Errorf("got %s", got)
	}
}
