# content

Game content. `words.json` is the source of truth for the words; the engine loads it at start-up,
the api serves `pictures/` and `audio/`, ml reads the pieces from it.

10 words now (Sprint 1): hand, fish, water, elephant, cow, duck, cat, dog, flower, eye. Pictures and audio are still to make.

## words.json

```json
{
  "words": [
    {
      "id": "fish",
      "text": "ត្រី",
      "level": 1,
      "slots": [
        { "kind": "consonant", "piece": "ត" },
        { "kind": "subscript", "piece": "្រ" },
        { "kind": "vowel", "piece": "ី" }
      ],
      "picture": "fish.png",
      "audio": "fish.mp3"
    }
  ]
}
```

| Field | Rule |
|---|---|
| `id` | English meaning, lowercase `a-z 0-9 -`, unique. **Never rename** — saved answers point to it. |
| `text` | The word in Khmer. |
| `level` | 1 = easiest. Level 1 = easy words only: short, consonant + vowel, no subscript. |
| `slots` | One per piece the child places, in **typing order** (not screen order: in ដៃ, ៃ comes after ដ). Joined, they must equal `text`. |
| `kind` | `consonant` · `subscript` (្ + consonant) · `vowel` (may end in ំ ះ ៈ, e.g. ាំ) · `sign` (ំ ះ ់ …) |
| `piece` | The exact Khmer characters of that piece. |
| `picture`, `audio` | File names in `pictures/` and `audio/`. |
| `active` | Optional, default `true`. `false` = never asked again, still shown in history. |

Not in this file: decoys, game mode, mastery — the engine decides those per child (see `docs/game-flow.md`).

## Changing words
| Change | OK? |
|---|---|
| Add a word; change level, picture, audio or slots | ✅ |
| Remove a word | Never delete — set `"active": false` (old answers point to it) |
| Rename an `id` | ❌ — add a new word, set the old one `"active": false` |

## Check after editing
```sh
cd engine && go test ./internal/content
```
The engine also refuses to start with a bad file and lists every problem.
A change to this file goes through a PR. Never change it during the trial.
