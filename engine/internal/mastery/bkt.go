package mastery

import "example.com/engine/internal/contract"

// BKT (Bayesian Knowledge Tracing) numbers. Standard starting values; tune after the team try-out.
// See docs/game-flow.md (Mastery).
const (
	PInit      = 0.2  // chance a child already knows a piece they have never answered
	PLearn     = 0.15 // chance they learn it from one answer
	PSlip      = 0.1  // chance they know it but answer wrong
	MasteredAt = 0.95 // mastery at or above this = mastered
)

// Guess is the chance of a right answer without knowing the piece, for one question.
// Tap: 1 in the number of buttons. Trace follows an outline (easy to pass by copying);
// Write has no outline (hard to guess). Trace/Write values are placeholders until they are built.
func Guess(q contract.Question) float64 {
	switch q.Mode {
	case contract.Tap:
		if n := len(q.Choices); n > 1 {
			return 1 / float64(n)
		}
		return 0.5
	case contract.Trace:
		return 0.3
	case contract.Write:
		return 0.05
	default:
		return 0
	}
}

// Current is the piece's mastery, or PInit if it has never been scored.
func Current(ps contract.PieceState) float64 {
	if ps.Mastery <= 0 {
		return PInit
	}
	return float64(ps.Mastery)
}

// Mastered reports whether the child very likely knows the piece.
func Mastered(ps contract.PieceState) bool {
	return Current(ps) >= MasteredAt
}

// Update is one BKT step: how likely the child knows the piece after this answer.
// 1. Given the answer, how likely did they know it already (allowing for guesses and slips)?
// 2. They may also have learned it from this try.
func Update(known float64, correct bool, guess float64) float64 {
	var post float64
	if correct {
		post = known * (1 - PSlip) / (known*(1-PSlip) + (1-known)*guess)
	} else {
		post = known * PSlip / (known*PSlip + (1-known)*(1-guess))
	}
	return post + (1-post)*PLearn
}
