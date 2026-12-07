package content

import (
	"slices"
	"strings"
	"testing"
)

// The real file must always load: a bad edit to words.json fails this test.
func TestRealWordsFile(t *testing.T) {
	c, err := Load("../../../api/content/words.json")
	if err != nil {
		t.Fatal(err)
	}
	if len(c.Words) == 0 {
		t.Fatal("no words")
	}
}

const fish = `{"id":"fish","text":"ត្រី","level":1,"picture":"fish.png","audio":"fish.mp3","slots":[
  {"kind":"consonant","piece":"ត"},{"kind":"subscript","piece":"្រ"},{"kind":"vowel","piece":"ី"}]}`

const elephant = `{"id":"elephant","text":"ដំរី","level":2,"picture":"e.png","audio":"e.mp3","slots":[
  {"kind":"consonant","piece":"ដ"},{"kind":"sign","piece":"ំ"},{"kind":"consonant","piece":"រ"},{"kind":"vowel","piece":"ី"}]}`

func words(w ...string) []byte {
	return []byte(`{"words":[` + strings.Join(w, ",") + `]}`)
}

func TestParse(t *testing.T) {
	c, err := Parse(words(fish, elephant))
	if err != nil {
		t.Fatal(err)
	}
	w, ok := c.Word("fish")
	if !ok || w.Text != "ត្រី" || len(w.Slots) != 3 {
		t.Errorf("Word(fish) = %+v, %v", w, ok)
	}
	if _, ok := c.Word("dog"); ok {
		t.Error("Word(dog) found")
	}
	if got, want := c.Pieces(Consonant), []string{"ដ", "ត", "រ"}; !slices.Equal(got, want) {
		t.Errorf("consonants = %q, want %q", got, want)
	}
	if got, want := c.Pieces(Vowel), []string{"ី"}; !slices.Equal(got, want) {
		t.Errorf("vowels = %q, want %q (no duplicates)", got, want)
	}
	if !strings.HasPrefix(c.Version, "sha256:") {
		t.Errorf("version = %q", c.Version)
	}
}

func TestVersionChangesWithContent(t *testing.T) {
	a, _ := Parse(words(fish))
	b, _ := Parse(words(fish, elephant))
	if a.Version == b.Version {
		t.Error("different files, same version")
	}
}

func TestBadFiles(t *testing.T) {
	cases := []struct {
		name, json, wantErr string
	}{
		{"not json", `{`, "not valid"},
		{"misspelt field", `{"words":[{"id":"x","pictur":"x.png"}]}`, "unknown field"},
		{"no words", `{"words":[]}`, "no words"},
		{"duplicate id", string(words(fish, fish)), "id used twice"},
		{"bad id", strings.Replace(fish, `"fish"`, `"Fish Big"`, 1), "id must be"},
		{"level 0", strings.Replace(fish, `"level":1`, `"level":0`, 1), "level"},
		{"no picture", strings.Replace(fish, `"fish.png"`, `""`, 1), "picture"},
		{"text does not match slots", strings.Replace(fish, `"ត្រី"`, `"ត្រា"`, 1), "slots join to"},
		{"vowel typed before subscript", `{"id":"fish","text":"តី្រ","level":1,"picture":"p","audio":"a","slots":[
			{"kind":"consonant","piece":"ត"},{"kind":"vowel","piece":"ី"},{"kind":"subscript","piece":"្រ"}]}`,
			"subscript must come right after a consonant"},
		{"wrong kind", strings.Replace(fish, `{"kind":"subscript","piece":"្រ"}`, `{"kind":"consonant","piece":"្រ"}`, 1), "is not a consonant"},
		{"unknown kind", strings.Replace(fish, `"vowel"`, `"tone"`, 1), "kind \"tone\""},
		{"starts with vowel", `{"id":"x","text":"ា","level":1,"picture":"p","audio":"a","slots":[{"kind":"vowel","piece":"ា"}]}`, "slot 1 must be a consonant"},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			data := []byte(c.json)
			if strings.HasPrefix(c.json, `{"id"`) {
				data = words(c.json)
			}
			_, err := Parse(data)
			if err == nil || !strings.Contains(err.Error(), c.wantErr) {
				t.Errorf("err = %v, want it to contain %q", err, c.wantErr)
			}
		})
	}
}

// Every problem is reported at once, so whoever edits the file can fix them in one go.
func TestReportsAllProblems(t *testing.T) {
	bad1 := strings.Replace(fish, `"level":1`, `"level":0`, 1)
	bad2 := strings.Replace(elephant, `"e.mp3"`, `""`, 1)
	_, err := Parse(words(bad1, bad2))
	if err == nil || !strings.Contains(err.Error(), "level") || !strings.Contains(err.Error(), "audio") {
		t.Errorf("err = %v, want both problems", err)
	}
}

func TestVowelPieces(t *testing.T) {
	for piece, want := range map[string]bool{
		"ា":  true,
		"ាំ": true,  // compound vowel
		"េះ": true,  // compound vowel
		"ំ":  false, // a sign, not a vowel
		"ក":  false,
		"ាា": false,
	} {
		if got := checkPiece(Slot{Vowel, piece}) == nil; got != want {
			t.Errorf("vowel %q ok = %v, want %v", piece, got, want)
		}
	}
}

func TestActive(t *testing.T) {
	inactive := strings.Replace(elephant, `"level":2`, `"level":2,"active":false`, 1)
	c, err := Parse(words(fish, inactive))
	if err != nil {
		t.Fatal(err)
	}
	if got := c.ActiveWords(); len(got) != 1 || got[0].ID != "fish" {
		t.Errorf("active = %v, want only fish (missing field = active)", got)
	}
	if _, ok := c.Word("elephant"); !ok {
		t.Error("inactive word must still be found (old answers, dashboard)")
	}

	allOff := strings.Replace(fish, `"level":1`, `"level":1,"active":false`, 1)
	if _, err := Parse(words(allOff)); err == nil || !strings.Contains(err.Error(), "no active words") {
		t.Errorf("err = %v, want no active words", err)
	}
}

// Same counts are checked in ml/tests/test_synth.py: the two alphabets must match.
func TestAlphabetCounts(t *testing.T) {
	want := map[Kind]int{Consonant: 33, Subscript: 32, Vowel: 23, Sign: 8}
	for k, n := range want {
		if got := len(alphabet[k]); got != n {
			t.Errorf("%s: %d pieces, want %d", k, got, n)
		}
	}
}
