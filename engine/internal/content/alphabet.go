package content

import "slices"

// alphabet is every piece a child can be shown as a decoy, by kind — not only the pieces in words.json,
// so a kind with one piece in the words (e.g. only ្រ) still gets decoys.
var alphabet = func() map[Kind][]string {
	var consonants, subscripts []string
	for r := rune(0x1780); r <= 0x17A2; r++ { // ក … អ
		if r == 0x179D || r == 0x179E { // ឝ ឞ: archaic, not taught
			continue
		}
		consonants = append(consonants, string(r))
		if r != 0x17A1 { // ឡ has no subscript form
			subscripts = append(subscripts, string([]rune{coeng, r}))
		}
	}
	return map[Kind][]string{
		Consonant: consonants,
		Subscript: subscripts,
		Vowel: {
			"ា", "ិ", "ី", "ឹ", "ឺ", "ុ", "ូ", "ួ", "ើ", "ឿ", "ៀ", "េ", "ែ", "ៃ", "ោ", "ៅ",
			"ុំ", "ាំ", "ាះ", "ិះ", "ុះ", "េះ", "ោះ", // compound vowels
		},
		Sign: {"ំ", "ះ", "ៈ", "់", "៉", "៊", "៍", "័"},
	}
}()

// Inventory returns every piece of this kind: the alphabet plus any piece used in words.json, sorted.
func (c *Content) Inventory(k Kind) []string {
	out := slices.Clone(alphabet[k])
	for _, p := range c.pieces[k] {
		if !slices.Contains(out, p) {
			out = append(out, p)
		}
	}
	slices.Sort(out)
	return out
}
