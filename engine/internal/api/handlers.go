// Package api is the HTTP layer: gen.go is generated from api/engine.yaml (never hand-edit);
// handlers.go decodes requests, calls the game-logic packages and encodes responses.
package api

import (
	"encoding/json"
	"fmt"
	"net/http"

	"example.com/engine/internal/content"
	"example.com/engine/internal/contract"
	"example.com/engine/internal/judge"
	"example.com/engine/internal/mastery"
	"example.com/engine/internal/planner"
)

// Server implements ServerInterface (gen.go). Read-only after start-up, so safe for concurrent requests.
type Server struct {
	Content  *content.Content
	Versions contract.Versions
}

var _ ServerInterface = (*Server)(nil)

func (s *Server) Health(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, contract.Health{
		Status:         "ok",
		EngineVersion:  s.Versions.EngineVersion,
		ContentVersion: s.Versions.ContentVersion,
		ModelVersion:   s.Versions.ModelVersion,
	})
}

func (s *Server) Next(w http.ResponseWriter, r *http.Request) {
	var req contract.NextRequest
	if !decode(w, r, &req) {
		return
	}
	st := mastery.Clone(req.ChildState)
	// No attemptId yet: seed from the state, so the same state gives the same first question.
	seed, _ := json.Marshal(st)
	writeJSON(w, http.StatusOK, contract.NextResponse{
		Question: planner.Next(s.Content, st, planner.Seed(string(seed))),
		Versions: s.Versions,
	})
}

func (s *Server) Judge(w http.ResponseWriter, r *http.Request) {
	var req contract.JudgeRequest
	if !decode(w, r, &req) {
		return
	}
	if req.AttemptId == "" {
		writeError(w, http.StatusBadRequest, "attemptId is required")
		return
	}
	q := req.Question
	if q.Mode != contract.Match && q.Mode != contract.Tap {
		writeError(w, http.StatusNotImplemented, fmt.Sprintf("mode %q not built yet", q.Mode))
		return
	}
	word, ok := s.Content.Word(q.WordId)
	if !ok {
		writeError(w, http.StatusBadRequest, fmt.Sprintf("unknown word %q", q.WordId))
		return
	}

	var (
		correct bool
		st      contract.ChildState
		slots   = []contract.SlotResult{} // match: none
	)
	switch q.Mode {
	case contract.Match:
		// Whole-word recognition: no piece is judged, so piece mastery and confusions stay as they are.
		var err error
		if correct, err = judge.Match(q, req.Answer); err != nil {
			writeError(w, http.StatusBadRequest, err.Error())
			return
		}
		st = mastery.Clone(req.ChildState)
	case contract.Tap:
		results, err := judge.Tap(word, q, req.Answer)
		if err != nil {
			writeError(w, http.StatusBadRequest, err.Error())
			return
		}
		st = mastery.Record(req.ChildState, results, mastery.Guess(q))
		correct = judge.AllCorrect(results)
		for _, res := range results {
			slots = append(slots, contract.SlotResult{Slot: res.Slot, Correct: res.Correct, Expected: res.Expected, Given: res.Given})
		}
	}

	next := q // wrong → try the same question again
	if correct {
		st.RecentWords = planner.Remember(st.RecentWords, q.WordId)
		next = planner.Next(s.Content, st, planner.Seed(req.AttemptId))
	}
	writeJSON(w, http.StatusOK, contract.JudgeResponse{
		AttemptId:  req.AttemptId,
		Correct:    correct,
		Slots:      slots,
		ChildState: st,
		Next:       next,
		Versions:   s.Versions,
	})
}

func (s *Server) Recommend(w http.ResponseWriter, r *http.Request) {
	writeError(w, http.StatusNotImplemented, "not built yet")
}

func decode(w http.ResponseWriter, r *http.Request, v any) bool {
	if err := json.NewDecoder(r.Body).Decode(v); err != nil {
		writeError(w, http.StatusBadRequest, "bad JSON: "+err.Error())
		return false
	}
	return true
}

func writeError(w http.ResponseWriter, status int, msg string) {
	writeJSON(w, status, contract.Error{Error: msg})
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}
