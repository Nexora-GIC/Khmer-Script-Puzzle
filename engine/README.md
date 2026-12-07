# engine

Go service with **all game logic and calculation**: reads handwriting with the model,
judges answers, scores tracing, updates mastery/confusions, picks the next word,
decoys, mode and hints, awards stars and unlocks, and builds practise recommendations.

## Rules
- **Stateless / pure.** No database. The api sends the child's state with every call and
  stores the new state the engine returns. Same request → same response, so retries are safe.
- **Only the api calls it.** Runs on a private network; every call needs
  `Authorization: Bearer $ENGINE_KEY` (except `/healthz`).
- **Contract first.** `api/engine.yaml` is the source of truth. Change it → `make gen`
  here and `npm run gen:engine` in the api.
- Every response includes `engineVersion`, `modelVersion` and `contentVersion`.

## Inputs (read from where they're made — nothing to copy)
| File | Local run | In the image |
|---|---|---|
| model | `../ml/out/model.onnx`, `labels.json` | `/app/models/` |
| words | `../api/content/words.json` | `/app/content/words.json` |
| preprocess test cases | `internal/recognize/testdata/preprocess_cases.json` (committed, copied from `ml/out/`) | — |

Missing model → the engine still starts; `/healthz` shows `"modelVersion":"missing"`.
Bad or missing `words.json` → the engine refuses to start and lists every problem (format: `api/content/README.md`).
A new model or content = rebuild the image + restart. Never during the trial.

## Run
Locally everything runs from the root: `docker compose up --watch --build`. Without Docker:
```sh
make test
make run            # ENGINE_KEY=dev-key, listens on :8180
curl localhost:8180/healthz
```

## Production image (engine machine)
```sh
make image          # = docker build -f engine/Dockerfile -t gamepuzzle-engine .  (from the repo root)
```
