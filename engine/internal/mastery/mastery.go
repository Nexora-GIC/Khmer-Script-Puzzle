// Package mastery updates the child state from one judged answer. Pure: old state in, new state out.
// For now it counts seen/correct per piece and confusions; the mastery number (BKT) comes in Sprint 2.
package mastery

import (
	"maps"

	"example.com/engine/internal/contract"
	"example.com/engine/internal/judge"
)

// Record returns a new state with the results counted. The input state is not changed.
func Record(st contract.ChildState, results []judge.Result) contract.ChildState {
	out := Clone(st)
	for _, r := range results {
		ps := out.Pieces[r.Expected]
		ps.Seen++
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
