package api

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"slices"
	"testing"

	"example.com/engine/internal/content"
	"example.com/engine/internal/contract"
)

func server(t *testing.T) http.Handler {
	t.Helper()
	c, err := content.Load("../../../api/content/words.json")
	if err != nil {
		t.Fatal(err)
	}
	return Handler(&Server{
		Content:  c,
		Versions: contract.Versions{EngineVersion: "e", ContentVersion: c.Version, ModelVersion: "missing"},
	})
}

func post(t *testing.T, h http.Handler, path string, body any) (int, []byte) {
	t.Helper()
	b, _ := json.Marshal(body)
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest(http.MethodPost, path, bytes.NewReader(b)))
	return rec.Code, rec.Body.Bytes()
}

func newChild() contract.ChildState {
	return contract.ChildState{Level: 1, Pieces: map[string]contract.PieceState{}, Confusions: map[string]map[string]int{}, RecentWords: []string{}}
}

// fish = ត ្រ ី ; blank slot 1 (្រ)
var fishTap = contract.Question{WordId: "fish", Mode: contract.Tap, BlankSlots: []int{1}, Choices: []string{"្ល", "្រ"}}

func judgeReq(piece string) contract.JudgeRequest {
	return contract.JudgeRequest{
		AttemptId:  "a1",
		ChildState: newChild(),
		Question:   fishTap,
		Answer:     contract.Answer{Slots: []contract.SlotAnswer{{Slot: 1, Piece: piece}}},
	}
}

func TestRoutes(t *testing.T) {
	h := server(t)
	cases := []struct {
		method, path string
		want         int
	}{
		{http.MethodGet, "/healthz", http.StatusOK},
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

func TestJudgeRight(t *testing.T) {
	code, body := post(t, server(t), "/v1/attempts/judge", judgeReq("្រ"))
	if code != http.StatusOK {
		t.Fatalf("got %d: %s", code, body)
	}
	var res contract.JudgeResponse
	json.Unmarshal(body, &res)

	if !res.Correct || len(res.Slots) != 1 || !res.Slots[0].Correct || res.Slots[0].Expected != "្រ" {
		t.Errorf("result = %+v", res)
	}
	if got := res.ChildState.Pieces["្រ"]; got.Seen != 1 || got.Correct != 1 {
		t.Errorf("្រ state = %+v, want seen 1 correct 1", got)
	}
	if !slices.Equal(res.ChildState.RecentWords, []string{"fish"}) {
		t.Errorf("recentWords = %v", res.ChildState.RecentWords)
	}
	if res.Next.WordId == "fish" {
		t.Error("next question repeats the word just answered right")
	}
	if res.Next.Mode != contract.Tap || len(res.Next.BlankSlots) != 1 || len(res.Next.Choices) != 2 {
		t.Errorf("next = %+v, want tap, 1 blank, 2 choices", res.Next)
	}
	if res.Versions.ContentVersion == "" {
		t.Error("no versions")
	}
}

func TestJudgeWrong(t *testing.T) {
	code, body := post(t, server(t), "/v1/attempts/judge", judgeReq("្ល"))
	if code != http.StatusOK {
		t.Fatalf("got %d: %s", code, body)
	}
	var res contract.JudgeResponse
	json.Unmarshal(body, &res)

	if res.Correct || res.Slots[0].Given != "្ល" {
		t.Errorf("result = %+v", res)
	}
	if got := res.ChildState.Confusions["្រ"]["្ល"]; got != 1 {
		t.Errorf("confusion ្រ→្ល = %d, want 1", got)
	}
	if res.Next.WordId != fishTap.WordId || !slices.Equal(res.Next.Choices, fishTap.Choices) {
		t.Errorf("wrong answer should repeat the question, got %+v", res.Next)
	}
}

func TestJudgeSameRequestSameResponse(t *testing.T) {
	h := server(t)
	_, a := post(t, h, "/v1/attempts/judge", judgeReq("្រ"))
	_, b := post(t, h, "/v1/attempts/judge", judgeReq("្រ"))
	if !bytes.Equal(a, b) {
		t.Errorf("retry gave a different response:\n%s\n%s", a, b)
	}
}

func TestJudgeBadRequests(t *testing.T) {
	h := server(t)
	cases := map[string]struct {
		edit func(*contract.JudgeRequest)
		want int
	}{
		"no attemptId":       {func(r *contract.JudgeRequest) { r.AttemptId = "" }, 400},
		"unknown word":       {func(r *contract.JudgeRequest) { r.Question.WordId = "dog" }, 400},
		"slot out of range":  {func(r *contract.JudgeRequest) { r.Question.BlankSlots = []int{9} }, 400},
		"slot not answered":  {func(r *contract.JudgeRequest) { r.Answer.Slots = nil }, 400},
		"piece not a choice": {func(r *contract.JudgeRequest) { r.Answer.Slots[0].Piece = "្ក" }, 400},
		"match not built":    {func(r *contract.JudgeRequest) { r.Question.Mode = contract.Match }, 501},
	}
	for name, c := range cases {
		req := judgeReq("្រ")
		c.edit(&req)
		if code, body := post(t, h, "/v1/attempts/judge", req); code != c.want {
			t.Errorf("%s: got %d, want %d (%s)", name, code, c.want, body)
		}
	}

	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest(http.MethodPost, "/v1/attempts/judge", bytes.NewReader([]byte("{"))))
	if rec.Code != 400 {
		t.Errorf("bad JSON: got %d", rec.Code)
	}
}

func TestNext(t *testing.T) {
	h := server(t)
	code, body := post(t, h, "/v1/next", contract.NextRequest{ChildState: newChild()})
	if code != http.StatusOK {
		t.Fatalf("got %d: %s", code, body)
	}
	var res contract.NextResponse
	json.Unmarshal(body, &res)
	q := res.Question
	if q.Mode != contract.Tap || len(q.BlankSlots) != 1 || len(q.Choices) != 2 {
		t.Errorf("question = %+v, want tap, 1 blank, 2 choices (new child: 1 decoy)", q)
	}
	if q.WordId == "elephant" {
		t.Error("level-2 word given to a level-1 child")
	}

	_, again := post(t, h, "/v1/next", contract.NextRequest{ChildState: newChild()})
	if !bytes.Equal(body, again) {
		t.Error("same state gave a different first question")
	}
}
