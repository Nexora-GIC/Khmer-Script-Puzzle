// Package judge decides whether an answer is right, slot by slot.
// Match and Tap for now; trace and write come in later sprints.
package judge

import (
	"fmt"
	"slices"

	"example.com/engine/internal/content"
	"example.com/engine/internal/contract"
)

// Result is the verdict for one blank slot.
type Result struct {
	Slot     int
	Expected string
	Given    string
	Correct  bool
}

// Tap judges the pieces placed in a Tap question's blank slots.
// An error means the request itself is wrong (bad slot, missing answer…), not the child.
func Tap(w content.Word, q contract.Question, a contract.Answer) ([]Result, error) {
	if len(q.BlankSlots) == 0 {
		return nil, fmt.Errorf("question has no blank slots")
	}
	for i, s := range q.BlankSlots {
		if s < 0 || s >= len(w.Slots) {
			return nil, fmt.Errorf("blank slot %d out of range (word %q has %d slots)", s, w.ID, len(w.Slots))
		}
		if slices.Contains(q.BlankSlots[:i], s) {
			return nil, fmt.Errorf("blank slot %d listed twice", s)
		}
	}

	given := map[int]string{}
	for _, sa := range a.Slots {
		if !slices.Contains(q.BlankSlots, sa.Slot) {
			return nil, fmt.Errorf("answer for slot %d, which is not blank", sa.Slot)
		}
		if _, dup := given[sa.Slot]; dup {
			return nil, fmt.Errorf("slot %d answered twice", sa.Slot)
		}
		if sa.Piece == "" {
			return nil, fmt.Errorf("slot %d: no piece", sa.Slot)
		}
		if len(q.Choices) > 0 && !slices.Contains(q.Choices, sa.Piece) {
			return nil, fmt.Errorf("slot %d: %q was not one of the choices", sa.Slot, sa.Piece)
		}
		given[sa.Slot] = sa.Piece
	}

	results := make([]Result, 0, len(q.BlankSlots))
	for _, s := range q.BlankSlots {
		g, ok := given[s]
		if !ok {
			return nil, fmt.Errorf("slot %d not answered", s)
		}
		want := w.Slots[s].Piece
		results = append(results, Result{Slot: s, Expected: want, Given: g, Correct: g == want})
	}
	return results, nil
}

// Match judges the picture a child picked: right if it is the question's word.
// An error means the request itself is wrong (no pick, a pick that wasn't offered…), not the child.
func Match(q contract.Question, a contract.Answer) (bool, error) {
	if !slices.Contains(q.Choices, q.WordId) {
		return false, fmt.Errorf("word %q is not one of the choices", q.WordId)
	}
	if len(a.Slots) > 0 {
		return false, fmt.Errorf("match is answered with pickedWordId, not slots")
	}
	if a.PickedWordId == "" {
		return false, fmt.Errorf("no picture picked")
	}
	if !slices.Contains(q.Choices, a.PickedWordId) {
		return false, fmt.Errorf("%q was not one of the choices", a.PickedWordId)
	}
	return a.PickedWordId == q.WordId, nil
}

// AllCorrect reports whether every slot is right.
func AllCorrect(rs []Result) bool {
	for _, r := range rs {
		if !r.Correct {
			return false
		}
	}
	return len(rs) > 0
}
