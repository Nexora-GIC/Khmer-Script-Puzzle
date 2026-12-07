package api

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestRoutes(t *testing.T) {
	s := &Server{Versions: Versions{EngineVersion: "e", ContentVersion: "c", ModelVersion: "missing"}}
	h := Handler(s)

	cases := []struct {
		method, path string
		want         int
	}{
		{http.MethodGet, "/healthz", http.StatusOK},
		{http.MethodPost, "/v1/next", http.StatusNotImplemented},
		{http.MethodPost, "/v1/attempts/judge", http.StatusNotImplemented},
		{http.MethodPost, "/v1/recommend", http.StatusNotImplemented},
		{http.MethodPost, "/v1/trace/score", http.StatusNotFound}, // merged into judge
	}
	for _, c := range cases {
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, httptest.NewRequest(c.method, c.path, nil))
		if rec.Code != c.want {
			t.Errorf("%s %s: got %d, want %d", c.method, c.path, rec.Code, c.want)
		}
	}
}

func TestHealth(t *testing.T) {
	s := &Server{Versions: Versions{EngineVersion: "e", ContentVersion: "c", ModelVersion: "missing"}}
	rec := httptest.NewRecorder()
	Handler(s).ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/healthz", nil))

	var got Health
	if err := json.Unmarshal(rec.Body.Bytes(), &got); err != nil {
		t.Fatal(err)
	}
	want := Health{Status: "ok", EngineVersion: "e", ContentVersion: "c", ModelVersion: "missing"}
	if got != want {
		t.Errorf("got %+v, want %+v", got, want)
	}
}
