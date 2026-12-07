# Handwriting plan

**DRAFT — to be reviewed by the ml owner.** Open points are marked _Open_.

Write mode: the child draws one piece per slot; the engine turns the strokes into an image and the model says which piece it is.
Tools and commands: [ml/README.md](../ml/README.md).

## Pieces (96)

Source of truth: `engine/internal/content/alphabet.go` (+ any piece used in `words.json`).

| Kind | Count | Pieces |
|---|---|---|
| Consonant | 33 | ក ខ គ ឃ ង ច ឆ ជ ឈ ញ ដ ឋ ឌ ឍ ណ ត ថ ទ ធ ន ប ផ ព ភ ម យ រ ល វ ស ហ ឡ អ |
| Subscript | 32 | ្ក ្ខ ្គ ្ឃ ្ង ្ច ្ឆ ្ជ ្ឈ ្ញ ្ដ ្ឋ ្ឌ ្ឍ ្ណ ្ត ្ថ ្ទ ្ធ ្ន ្ប ្ផ ្ព ្ភ ្ម ្យ ្រ ្ល ្វ ្ស ្ហ ្អ |
| Vowel | 23 | ា ាំ ាះ ិ ិះ ី ឹ ឺ ុ ុំ ុះ ូ ួ ើ ឿ ៀ េ េះ ែ ៃ ោ ោះ ៅ |
| Sign | 8 | ំ ះ ៈ ៉ ៊ ់ ៍ ័ |

- Not included: ឝ ឞ (archaic), ្ឡ (ឡ has no subscript form), independent vowels (ឥ ឧ ឪ ឯ ឱ …, rare in grade-1 words).
- The model knows all 96; the engine only compares against pieces of the slot's kind.
- **Same shape:** ្ដ and ្ត are written the same — the engine accepts either. _Open: any other pairs that are identical in handwriting?_
- Expected hard pairs (look alike): ្រ / ្ល, ឹ / ឺ, ិ / ី, ុ / ូ. The evaluation reports these.

## Models to test

| Model | What | Licence |
|---|---|---|
| `muyleanging/Chakkhu-OCR-Khmer-ONNX` | Line OCR (printed + handwriting), ONNX | Apache-2.0 |
| `mengheang/khmer-handwritten-ocr` | Handwriting OCR, PyTorch | CC-BY-NC (non-commercial: OK for this project) |

No model is picked yet. _Open: other Khmer handwriting models worth adding?_

**Risk:** both read whole lines of text. A subscript or vowel drawn on its own (no consonant) may be new to them, so accuracy as-is may be low. That is why fine-tuning and $P are planned.

## Pass mark

Accuracy = right piece ranked first, among pieces of the same kind, on the team's handwriting.

| Result | Then |
|---|---|
| ≥ 85% as-is | Use it |
| < 85% | Fine-tune on font images + team samples, test again |
| < 85% after fine-tuning | $P stroke matcher (backup) |

_Open: is 85% right?_

## Samples

| Source | What | When |
|---|---|---|
| Font images | Every piece rendered in several Khmer fonts with small distortions (`ml/src/trainer/synth.py`) | Sprint 1 |
| Team, drawing page | Every piece used in the words, 5 times per member, drawn with a finger on a phone | Sprint 2 |
| Team, collect screen in the game | Same, more pieces and repeats | Sprint 3 |
| Children | Only with parent consent; bonus, not required | If available |

- Drawing page: one standalone HTML file in `ml/` (no backend), saves strokes in the game's format (`[x, y, ms]` points, see `engine/api/engine.yaml`). Needed before the game's canvas exists (Sprint 2, 15–21 Dec). _Open: add as a Sprint 2 task._
- Samples are stored without names: writer = anonymous code (w1, w2, …). Kept in `ml/data/` (not in git).
- Phone drawings, not paper: that is how children will write.

## Timeline

| When | Step |
|---|---|
| Sprint 1 | This plan; font images of every piece |
| 8–9 Dec | Drawing page |
| 9–11 Dec | Team draws samples |
| 8–15 Dec | Test both models as-is → results in `ml/out/eval/` |
| 15–21 Dec | $P backup |
| Sprint 3 | Collect screen; strokes → image identical in Python and Go |
| 5–8 Jan | Test on all samples; fine-tune only if below the pass mark |
| **8 Jan** | **Decision: model as-is, fine-tuned, or $P** |
