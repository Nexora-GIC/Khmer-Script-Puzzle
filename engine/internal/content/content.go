// Package content loads and checks words.json (api/content/words.json) once at start-up.
// See api/content/README.md for the format.
package content

import (
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"regexp"
	"slices"
	"strings"
)

// Kind is what sort of letter piece a slot holds. Decoys are always of the same kind.
type Kind string

const (
	Consonant Kind = "consonant"
	Subscript Kind = "subscript"
	Vowel     Kind = "vowel"
	Sign      Kind = "sign"
)

// Kinds lists every valid kind.
var Kinds = []Kind{Consonant, Subscript, Vowel, Sign}

// Slot is one box the child fills with one piece.
type Slot struct {
	Kind  Kind   `json:"kind"`
	Piece string `json:"piece"`
}

// Word is one entry of words.json.
type Word struct {
	ID      string `json:"id"`
	Text    string `json:"text"`
	Level   int    `json:"level"`
	Slots   []Slot `json:"slots"`
	Picture string `json:"picture"`
	Audio   string `json:"audio"`
	// Active false = never asked again, but still known (old answers, dashboard history).
	// Words are never deleted or renamed. Missing = true.
	Active *bool `json:"active,omitempty"`
}

// IsActive reports whether the game may ask this word.
func (w Word) IsActive() bool { return w.Active == nil || *w.Active }

// Content is the loaded, checked words.json. Read-only after Load.
type Content struct {
	Words   []Word
	Version string // contentVersion: hash of the file, stored with every attempt

	byID   map[string]int
	pieces map[Kind][]string
}

type file struct {
	Words []Word `json:"words"`
}

// Load reads and checks the file at path.
func Load(path string) (*Content, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return nil, err
	}
	c, err := Parse(data)
	if err != nil {
		return nil, fmt.Errorf("%s:\n%w", path, err)
	}
	return c, nil
}

// Parse checks words.json bytes. The error lists every problem found, not just the first.
func Parse(data []byte) (*Content, error) {
	var f file
	dec := json.NewDecoder(bytes.NewReader(data))
	dec.DisallowUnknownFields() // a misspelt field name is an error, not silently ignored
	if err := dec.Decode(&f); err != nil {
		return nil, fmt.Errorf("not valid words.json: %w", err)
	}
	if err := check(f.Words); err != nil {
		return nil, err
	}

	sum := sha256.Sum256(data)
	c := &Content{
		Words:   f.Words,
		Version: "sha256:" + hex.EncodeToString(sum[:])[:12],
		byID:    make(map[string]int, len(f.Words)),
		pieces:  make(map[Kind][]string),
	}
	for i, w := range f.Words {
		c.byID[w.ID] = i
		for _, s := range w.Slots {
			if !slices.Contains(c.pieces[s.Kind], s.Piece) {
				c.pieces[s.Kind] = append(c.pieces[s.Kind], s.Piece)
			}
		}
	}
	for _, p := range c.pieces {
		slices.Sort(p)
	}
	return c, nil
}

// ActiveWords returns the words the game may ask.
func (c *Content) ActiveWords() []Word {
	var out []Word
	for _, w := range c.Words {
		if w.IsActive() {
			out = append(out, w)
		}
	}
	return out
}

// Word returns the word with this id, active or not.
func (c *Content) Word(id string) (Word, bool) {
	i, ok := c.byID[id]
	if !ok {
		return Word{}, false
	}
	return c.Words[i], true
}

// Pieces returns every distinct piece of this kind used by any word, sorted.
func (c *Content) Pieces(k Kind) []string {
	return slices.Clone(c.pieces[k])
}

var idPattern = regexp.MustCompile(`^[a-z][a-z0-9-]*$`)

func check(words []Word) error {
	var errs []error
	if len(words) == 0 {
		return errors.New("no words")
	}
	if !slices.ContainsFunc(words, Word.IsActive) {
		errs = append(errs, errors.New("no active words"))
	}
	seen := map[string]bool{}
	for i, w := range words {
		bad := func(format string, a ...any) {
			errs = append(errs, fmt.Errorf("word %d (%q): %s", i+1, w.ID, fmt.Sprintf(format, a...)))
		}
		switch {
		case !idPattern.MatchString(w.ID):
			bad("id must be lowercase a-z, 0-9 or -, starting with a letter")
		case seen[w.ID]:
			bad("id used twice")
		}
		seen[w.ID] = true
		if w.Text == "" {
			bad("text is empty")
		}
		if w.Level < 1 {
			bad("level must be 1 or more")
		}
		if w.Picture == "" {
			bad("picture is empty")
		}
		if w.Audio == "" {
			bad("audio is empty")
		}
		if len(w.Slots) == 0 {
			bad("no slots")
			continue
		}
		var joined strings.Builder
		for j, s := range w.Slots {
			joined.WriteString(s.Piece)
			if err := checkPiece(s); err != nil {
				bad("slot %d: %v", j+1, err)
			}
			if s.Kind == Subscript && (j == 0 || (w.Slots[j-1].Kind != Consonant && w.Slots[j-1].Kind != Subscript)) {
				bad("slot %d: a subscript must come right after a consonant", j+1)
			}
		}
		if w.Slots[0].Kind != Consonant {
			bad("slot 1 must be a consonant")
		}
		if joined.String() != w.Text {
			bad("slots join to %q but text is %q (slots must be in typing order)", joined.String(), w.Text)
		}
	}
	return errors.Join(errs...)
}

// Khmer Unicode ranges.
func isConsonant(r rune) bool { return r >= 0x1780 && r <= 0x17A2 } // ក … អ
func isVowel(r rune) bool     { return r >= 0x17B6 && r <= 0x17C5 } // ា … ៅ
func isSign(r rune) bool      { return r >= 0x17C6 && r <= 0x17D1 } // ំ ះ ៈ ៉ ៊ ់ ៌ ៍ ៎ ៏ ័ ៑

const coeng = '\u17D2' // ្ : turns the next consonant into a subscript

// checkPiece makes sure the characters match the slot's kind.
func checkPiece(s Slot) error {
	r := []rune(s.Piece)
	if len(r) == 0 {
		return errors.New("piece is empty")
	}
	ok := false
	switch s.Kind {
	case Consonant:
		ok = len(r) == 1 && isConsonant(r[0])
	case Subscript:
		ok = len(r) == 2 && r[0] == coeng && isConsonant(r[1])
	case Vowel: // one vowel sign, optionally followed by ំ ះ ៈ (e.g. ាំ, េះ)
		ok = isVowel(r[0]) && (len(r) == 1 || (len(r) == 2 && r[1] >= 0x17C6 && r[1] <= 0x17C8))
	case Sign:
		ok = len(r) == 1 && isSign(r[0])
	default:
		return fmt.Errorf("kind %q is not one of %v", s.Kind, Kinds)
	}
	if !ok {
		return fmt.Errorf("%q is not a %s piece", s.Piece, s.Kind)
	}
	return nil
}
