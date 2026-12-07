package api

import (
	"encoding/json"
	"net/http"

	"example.com/engine/internal/content"
)

// Server implements ServerInterface (gen.go). Read-only after start-up, so safe for concurrent requests.
type Server struct {
	Content  *content.Content
	Versions Versions
}

var _ ServerInterface = (*Server)(nil)

func (s *Server) Health(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, Health{
		Status:         "ok",
		EngineVersion:  s.Versions.EngineVersion,
		ContentVersion: s.Versions.ContentVersion,
		ModelVersion:   s.Versions.ModelVersion,
	})
}

func (s *Server) Next(w http.ResponseWriter, r *http.Request) {
	notBuilt(w)
}

func (s *Server) Judge(w http.ResponseWriter, r *http.Request) {
	notBuilt(w)
}

func (s *Server) Recommend(w http.ResponseWriter, r *http.Request) {
	notBuilt(w)
}

func notBuilt(w http.ResponseWriter) {
	writeJSON(w, http.StatusNotImplemented, Error{Error: "not built yet"})
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}
