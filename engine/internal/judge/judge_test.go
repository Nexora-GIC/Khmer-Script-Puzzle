package judge

import (
	"strings"
	"testing"

	"example.com/engine/internal/content"
	"example.com/engine/internal/contract"
)

// fish = ត ្រ ី
var fish = content.Word{ID: "fish", Slots: []content.Slot{
	{Kind: content.Consonant, Piece: "ត"},
	{Kind: content.Subscript, Piece: "្រ"},
	{Kind: content.Vowel, Piece: "ី"},
}}

func answer(pairs ...any) contract.Answer {
	var a contract.Answer
	for i := 0; i < len(pairs); i += 2 {
		a.Slots = append(a.Slots, contract.SlotAnswer{Slot: pairs[i].(int), Piece: pairs[i+1].(string)})
	}
	return a
}

func TestTap(t *testing.T) {
	q := contract.Question{BlankSlots: []int{1, 2}, Choices: []string{"្រ", "្ល", "ី", "ា"}}
	rs, err := Tap(fish, q, answer(2, "ី", 1, "្ល")) // answer order doesn't matter
	if err != nil {
		t.Fatal(err)
	}
	if len(rs) != 2 ||
		rs[0] != (Result{Slot: 1, Expected: "្រ", Given: "្ល", Correct: false}) ||
		rs[1] != (Result{Slot: 2, Expected: "ី", Given: "ី", Correct: true}) {
		t.Errorf("got %+v", rs)
	}
	if AllCorrect(rs) {
		t.Error("AllCorrect with a wrong slot")
	}
}

func TestTapBadRequests(t *testing.T) {
	q := contract.Question{BlankSlots: []int{1}, Choices: []string{"្រ", "្ល"}}
	cases := []struct {
		name    string
		q       contract.Question
		a       contract.Answer
		wantErr string
	}{
		{"no blanks", contract.Question{}, answer(), "no blank slots"},
		{"out of range", contract.Question{BlankSlots: []int{3}}, answer(3, "x"), "out of range"},
		{"blank twice", contract.Question{BlankSlots: []int{1, 1}}, answer(1, "្រ"), "listed twice"},
		{"not answered", q, answer(), "not answered"},
		{"answered twice", q, answer(1, "្រ", 1, "្ល"), "answered twice"},
		{"non-blank slot", q, answer(1, "្រ", 0, "ត"), "not blank"},
		{"empty piece", q, answer(1, ""), "no piece"},
		{"not a choice", q, answer(1, "្ក"), "not one of the choices"},
	}
	for _, c := range cases {
		if _, err := Tap(fish, c.q, c.a); err == nil || !strings.Contains(err.Error(), c.wantErr) {
			t.Errorf("%s: err = %v, want %q", c.name, err, c.wantErr)
		}
	}
}
