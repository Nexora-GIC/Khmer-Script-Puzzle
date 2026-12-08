// Package planner picks the next question: mode, word, blank slot and choices (decoys).
// Match and Tap for now; the real mode order (Match → Tap → Trace → Write per word, docs/game-flow.md),
// hints, stars and unlocks come with the adaptive work.
//
// No true randomness: every pick comes from a seed (the attemptId), so the same request
// always gives the same question and retries are safe.
package planner

import (
	"cmp"
	"hash/fnv"
	"math/rand/v2"
	"slices"

	"example.com/engine/internal/content"
	"example.com/engine/internal/contract"
)

const (
	keepRecent   = 5 // word ids kept in childState.recentWords
	avoidRecent  = 3 // don't ask one of the last 3 words again, if there are others
	matchChoices = 4 // pictures in a Match question (fewer if there aren't enough words)
)

// Seed turns any string (attemptId, …) into a repeatable random source.
func Seed(s string) *rand.Rand {
	h := fnv.New64a()
	h.Write([]byte(s))
	return rand.New(rand.NewPCG(h.Sum64(), 0))
}

// Remember adds a word to the recent list, keeping the last few.
func Remember(recent []string, wordID string) []string {
	out := append(slices.Clone(recent), wordID)
	if len(out) > keepRecent {
		out = out[len(out)-keepRecent:]
	}
	return out
}

// Decoys is how many wrong pieces a Tap question offers: 1 while the piece is new,
// up to 3 once the child has got it right a few times.
func Decoys(ps contract.PieceState) int {
	switch {
	case ps.Correct < 2:
		return 1
	case ps.Correct < 4:
		return 2
	default:
		return 3
	}
}

// Next builds the next question: Match or Tap, half each.
// Placeholder until each word moves through the modes on its own (Sprint 4).
func Next(c *content.Content, st contract.ChildState, r *rand.Rand) contract.Question {
	if r.IntN(2) == 0 {
		return NextMatch(c, st, r)
	}
	return NextTap(c, st, r)
}

// NextMatch builds a Match question: the word's picture among up to 3 others, shuffled.
func NextMatch(c *content.Content, st contract.ChildState, r *rand.Rand) contract.Question {
	w := pickWord(c, st, r)

	var others []string
	for _, o := range c.ActiveWords() {
		if o.ID != w.ID {
			others = append(others, o.ID)
		}
	}
	r.Shuffle(len(others), func(i, j int) { others[i], others[j] = others[j], others[i] })

	choices := append([]string{w.ID}, others[:min(matchChoices-1, len(others))]...)
	r.Shuffle(len(choices), func(i, j int) { choices[i], choices[j] = choices[j], choices[i] })

	return contract.Question{
		WordId:     w.ID,
		Mode:       contract.Match,
		BlankSlots: []int{},
		Choices:    choices,
	}
}

// NextTap builds a Tap question for this child.
func NextTap(c *content.Content, st contract.ChildState, r *rand.Rand) contract.Question {
	w := pickWord(c, st, r)
	slot := pickSlot(w, st, r)
	want := w.Slots[slot]

	choices := append([]string{want.Piece}, pickDecoys(c, st, want, Decoys(st.Pieces[want.Piece]), r)...)
	r.Shuffle(len(choices), func(i, j int) { choices[i], choices[j] = choices[j], choices[i] })

	return contract.Question{
		WordId:     w.ID,
		Mode:       contract.Tap,
		BlankSlots: []int{slot},
		Choices:    choices,
	}
}

// pickWord: an active word from the child's unlocked levels, not one of the last few asked.
func pickWord(c *content.Content, st contract.ChildState, r *rand.Rand) content.Word {
	active := c.ActiveWords()
	var open []content.Word
	for _, w := range active {
		if w.Level <= st.Level {
			open = append(open, w)
		}
	}
	if len(open) == 0 { // level below every word: use the easiest level
		low := slices.MinFunc(active, func(a, b content.Word) int { return cmp.Compare(a.Level, b.Level) }).Level
		for _, w := range active {
			if w.Level == low {
				open = append(open, w)
			}
		}
	}
	for n := min(avoidRecent, len(open)-1, len(st.RecentWords)); n >= 0; n-- {
		recent := st.RecentWords[len(st.RecentWords)-n:]
		var fresh []content.Word
		for _, w := range open {
			if !slices.Contains(recent, w.ID) {
				fresh = append(fresh, w)
			}
		}
		if len(fresh) > 0 {
			return fresh[r.IntN(len(fresh))]
		}
	}
	return open[r.IntN(len(open))]
}

// pickSlot: blank the piece the child gets right least often (unseen pieces count as 50%).
func pickSlot(w content.Word, st contract.ChildState, r *rand.Rand) int {
	score := func(i int) float64 {
		ps := st.Pieces[w.Slots[i].Piece]
		return float64(ps.Correct+1) / float64(ps.Seen+2)
	}
	var best []int
	for i := range w.Slots {
		switch {
		case len(best) == 0 || score(i) < score(best[0]):
			best = []int{i}
		case score(i) == score(best[0]):
			best = append(best, i)
		}
	}
	return best[r.IntN(len(best))]
}

// pickDecoys: n wrong pieces of the same kind. Pieces this child has mixed up with the
// right one come first (most often first), the rest are random.
func pickDecoys(c *content.Content, st contract.ChildState, want content.Slot, n int, r *rand.Rand) []string {
	pool := slices.DeleteFunc(c.Inventory(want.Kind), func(p string) bool { return p == want.Piece })

	mixed := make([]string, 0)
	for p := range st.Confusions[want.Piece] {
		if slices.Contains(pool, p) {
			mixed = append(mixed, p)
		}
	}
	counts := st.Confusions[want.Piece]
	slices.SortFunc(mixed, func(a, b string) int {
		return cmp.Or(cmp.Compare(counts[b], counts[a]), cmp.Compare(a, b))
	})

	rest := slices.DeleteFunc(slices.Clone(pool), func(p string) bool { return slices.Contains(mixed, p) })
	r.Shuffle(len(rest), func(i, j int) { rest[i], rest[j] = rest[j], rest[i] })

	out := append(mixed, rest...)
	return out[:min(n, len(out))]
}
