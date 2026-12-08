// Package mastery is the learner model: what one child knows. Pure: old state in, new state out.
// Per piece: seen/correct counts and a mastery number (BKT, see bkt.go). Plus the pieces the
// child mixes up (asked → given → count).
package mastery

import (
	"cmp"
	"maps"
	"slices"

	"example.com/engine/internal/contract"
	"example.com/engine/internal/judge"
)

// Record returns a new state with the results counted and mastery updated. guess = Guess(question).
// The input state is not changed.
func Record(st contract.ChildState, results []judge.Result, guess float64) contract.ChildState {
	out := Clone(st)
	for _, r := range results {
		ps := out.Pieces[r.Expected]
		ps.Seen++
		ps.Mastery = float32(Update(Current(ps), r.Correct, guess))
		if r.Correct {
			ps.Correct++
		} else {
			if out.Confusions[r.Expected] == nil {
				out.Confusions[r.Expected] = map[string]int{}
			}
			out.Confusions[r.Expected][r.Given]++
		}
		out.Pieces[r.Expected] = ps
	}
	return out
}

// Clone deep-copies a state and fills in missing maps/lists, so the result is safe to change
// and always encodes as {} / [] rather than null.
func Clone(st contract.ChildState) contract.ChildState {
	out := contract.ChildState{
		Level:       max(st.Level, 1),
		Pieces:      maps.Clone(st.Pieces),
		Confusions:  make(map[string]map[string]int, len(st.Confusions)),
		RecentWords: append([]string{}, st.RecentWords...),
	}
	if out.Pieces == nil {
		out.Pieces = map[string]contract.PieceState{}
	}
	for k, v := range st.Confusions {
		out.Confusions[k] = maps.Clone(v)
	}
	return out
}

// Confusion: the child gave Given when Asked was asked, Count times.
type Confusion struct {
	Asked, Given string
	Count        int
}

// TopConfusions returns the child's n most frequent mix-ups, most frequent first
// (ties in a fixed order). For decoys, the teacher dashboard and the parent report.
func TopConfusions(st contract.ChildState, n int) []Confusion {
	all := []Confusion{}
	for asked, given := range st.Confusions {
		for g, count := range given {
			if count > 0 {
				all = append(all, Confusion{Asked: asked, Given: g, Count: count})
			}
		}
	}
	slices.SortFunc(all, func(a, b Confusion) int {
		return cmp.Or(cmp.Compare(b.Count, a.Count), cmp.Compare(a.Asked, b.Asked), cmp.Compare(a.Given, b.Given))
	})
	return all[:min(max(n, 0), len(all))]
}
