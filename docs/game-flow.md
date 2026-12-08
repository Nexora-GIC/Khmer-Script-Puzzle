# Game flow

How a child moves through words, modes, stars and levels.
The engine decides all of this per child; the screens show what it sends.

## One sitting

```mermaid
flowchart TD
  start([Child taps their avatar]) --> q[Question: picture + audio]
  q --> a{Answer}
  a -- right --> win[Stars + streak]
  a -- "wrong (1st)" --> retry[Try again] --> a
  a -- "wrong (2nd)" --> hint[Hint: right choice highlighted] --> a
  a -- "wrong (3rd)" --> show[Show the answer · 1 star · streak ends]
  win --> ten{10 questions done?}
  show --> ten
  ten -- no --> q
  ten -- yes --> done[Well done! Continue or Stop]
  done -- Continue --> q
  done -- Stop --> stop([Back to the avatar page])
```

## Modes

Every word goes through the modes on its own, easiest first:

```
Match ──pass──► Tap ──pass──► Trace ──pass──► Write
```

| Mode | The child |
|---|---|
| Match | Hears the word and sees it written, picks its picture from 4 |
| Tap | Sees the picture, fills the blank slot from the choices |
| Trace | Follows the dotted outline of each piece |
| Write | Writes each piece with no outline; the handwriting model reads it |

- **Pass = 3 right in a row**, right on the first try. A wrong answer resets the count.
- One child can have "fish" on Trace and a new word on Match at the same time.
- Open: should a word move back down after many mistakes? Decide after the team try-out.

## Levels

- A child starts at level 1 and only gets words from unlocked levels.
- **The next level opens when every word in the current level has passed Tap.**
- Words from earlier levels keep coming back as review and keep moving up to Trace and Write.

| | hand | fish | water | Level 2 |
|---|---|---|---|---|
| Day 1 | Match | Match | Match | 🔒 |
| Later | Trace | Trace | Tap | 🔒 |
| Water passes Tap | Trace | Trace | Trace | 🔓 |

## The next question

| What | Rule |
|---|---|
| Word | Random among active words in unlocked levels, not one of the last 3 asked |
| After a wrong answer | The same question again (the right piece is never sent before the 3rd wrong) |
| Tap: which slot is blank | The piece the child gets right least often |
| Tap: decoys | Same kind as the right piece. 1 decoy while the piece is new, 2 after 2 right, 3 after 4 right. Pieces the child has mixed up with it come first. |

## Stars and streak

| Stars | When |
|---|---|
| ⭐⭐⭐ | Right on the first try |
| ⭐⭐ | Right after a retry |
| ⭐ | Needed the hint or was shown the answer |

Streak: "5 in a row 🔥" — right on the first try in a row, in this sitting. Calculated by the engine.

## No lives, no difficulty setting

Difficulty is automatic and per child (decoys, modes, levels). Mistakes are what the engine learns from, so they are never punished: no lives, no game over.

## Words (content)

- Level 1 = easy words only: short, consonant + vowel, no subscript.
- Order inside a level: random.
- Words are never deleted or renamed: `"active": false` stops a word from being asked.
- Format and rules: [api/content/README.md](../api/content/README.md).

## Dashboard and report

- Teachers see the word list read-only: picture, level, active or "no longer used".
- Words are changed only in the repo (PR), never from the dashboard.
- Inactive words still show in a child's history (greyed out), never in "what to practise".

## Mastery (learner model)

Per child, per letter piece: a number from 0 to 1 = chance the child knows it (BKT).
Updated by the engine after every judged piece (Tap now; Trace and Write later). Match changes nothing.

| Value | | Meaning |
|---|---|---|
| Start | 0.2 | piece never answered |
| Learn | 0.15 | chance of learning it from one answer |
| Slip | 0.1 | knows it, answers wrong |
| Guess | Tap: 1 ÷ buttons · Trace 0.3 · Write 0.05 | right without knowing it |
| Mastered | ≥ 0.95 | |

Example, Tap with 4 buttons: right 0.55 → right 0.84 → wrong 0.51 → right 0.82 → right 0.95 (mastered).
Mix-ups are counted per piece (asked → given); the most frequent feed decoys, the dashboard and the parent report.
Numbers live in `engine/internal/mastery/bkt.go`; tune them after the team try-out.

## Later ideas (not planned)

- Challenge mode: optional, separate from learning — timer, lives, no hints.
- Per-class word hiding: a teacher hides a word for their class only.

## Built so far

| Rule | Status |
|---|---|
| Random word from unlocked levels, avoid last 3, skip inactive | Built (engine) |
| Wrong → same question | Built (engine) |
| Tap: weakest slot blank, decoys 1 → 3, confused pieces first | Built (engine) |
| Match: the word's picture among 3 others; no effect on piece mastery | Built (engine) |
| Mastery per piece (BKT), top mix-ups | Built (engine) |
| Modes per word, 3-in-a-row pass | To build (for now: Match or Tap, half each) |
| Hint on 2nd wrong, answer on 3rd | To build |
| Stars, streak | To build |
| Level unlock | To build |
| 10-question sitting | To build |
