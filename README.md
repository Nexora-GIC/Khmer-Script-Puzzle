# khmer-script-puzzle

Khmer word-building game for grade 1–2. One repo, four apps — each folder builds and deploys on its own.

| Folder | Stack | Job |
|---|---|---|
| `web/` | React + TypeScript (Vite) | Screens. No game calculation. |
| `api/` | NestJS (Fastify adapter) + Postgres (TypeORM) | Everything that isn't game logic. Only DB user, only engine caller. |
| `engine/` | Go + onnxruntime_go | All game logic + handwriting model. Stateless, private network. |
| `ml/` | Python | Model training + trial analysis. Never deployed. |

## UI/UX Design
The Figma design contains 26 design boards organized into six sections:

- Design Systems
- Child Game — Mobile
- Responsive Layouts — Tablet & Desktop
- Gameplay Components & States
- Teacher Portal
- Parent Portal & Internal Tools

[View Figma Design](https://www.figma.com/design/YBjBGmKW8PFf45EMLu5z8E/ITPM_Khmer-Script-Puzzle?node-id=0-1&t=UV5hMwoLVGZm7XSt-1)

## How they connect
```
ml      ──model.onnx, labels.json, preprocess_cases.json──► engine
engine  ──api/engine.yaml (contract)──────────────────────► api   (npm run gen:engine)
api     ──openapi.json (@nestjs/swagger)──────────────────► web   (npm run gen:api)
api     ──content/words.json (copied at build)────────────► engine
api     ──GET /export/strokes─────────────────────────────► ml    (training data)
```

## Request flow (one answer)
browser → api `POST /attempts` → engine `POST /v1/attempts/judge` (child state in, new state out)
→ api saves attempt + strokes + guesses + versions → browser

## Deployment
- Machine 1: `api/docker-compose.yml` (api + Postgres + content files)
- Machine 2: engine image (`engine/Dockerfile`, includes words.json + model) — private network only, `Authorization: Bearer $ENGINE_KEY`
- Both images build from the repo root: `docker build -f engine/Dockerfile -t gamepuzzle-engine .`
- Web in production = static files from `cd web && npm run build`, served by the reverse proxy.

## Getting started (local dev)

### Need installed
Docker. That's it for running everything. (Go / Node / Python on your machine are only
for editor support, `make test`, and `ml/`.)

### Run
```sh
docker compose up --watch --build
```
First start takes a few minutes (downloads ONNX Runtime + npm packages). After that it's quick.

| Service | Reloads when you save |
|---|---|
| web | instantly (Vite HMR) |
| api | in a few seconds (Nest watch) |
| engine | image rebuilds (~5 s) when `engine/`, `api/content/words.json` or `ml/out/` change |

If a Go change doesn't compile, the old engine keeps running; the error is in the `--watch` terminal.

Generate the typed api client for web from `api/openapi.json` (again whenever it changes):
```sh
docker compose exec web npm run gen:api
```

Some changes need one command:
| You did | Run |
|---|---|
| Added an npm package (api or web) | `docker compose restart api` (or `web`) |
| Changed `engine/api/engine.yaml` | `docker compose restart api` (regenerates the engine client) |
| Changed a Dockerfile or `docker-compose.yml` | stop (Ctrl+C) and start again |
| Added a database migration | `docker compose exec api npm run migration:run` |

### Check it works
| Open | Expect |
|---|---|
| http://localhost:8180/healthz | `"status":"ok"`, `"modelVersion":"missing"` until `ml/out/model.onnx` exists |
| http://localhost:3100/health | `"engine":{"status":"ok", ...}` — `docker compose stop engine` and it says `"down"` |
| http://localhost:3100/docs | Swagger page for the api |
| http://localhost:5180 | Web app; tab title = `APP_NAME` from `web/src/config.ts` |

### Ports
| Service | Port |
|---|---|
| web | 5180 |
| api | 3100 |
| engine | 8180 |
| Postgres | 5433 |

Change with `WEB_PORT` / `API_PORT` / `ENGINE_PORT` / `DB_PORT` in a root `.env`.

### Handy commands
| Do | Command |
|---|---|
| Stop everything | `docker compose down` (keeps the database) |
| Wipe the database | `docker compose down -v` |
| Logs for one service | `docker compose logs -f api` |
| Run an api script | `docker compose exec api npm run migration:run` |
| Engine tests | `cd engine && make test` (uses your local Go) |

### Running without Docker (for breakpoints)
Needs Node 22+ and Go 1.26+. Only the database stays in Docker (root compose, port 5433 — not `api/docker-compose.yml`, which is for the server).

Install dependencies (first time, and again when `package.json` / `go.mod` change):
```sh
cd api && npm i && cp -n .env.example .env && npm run gen:engine && cd ..
cd web && npm i && cd ..
cd engine && go mod download && cd ..
```
`ml/` (Python) has its own setup: see `ml/README.md`.

Run:
```sh
docker compose down && docker compose up -d db
cd engine && make run           # terminal 1
cd api && npm run start:dev     # terminal 2
cd web && npm run dev           # terminal 3
```
- web: breakpoints also work with `--watch` (browser DevTools → Sources).
- api: run `npm run start:dev` in a VS Code **JavaScript Debug Terminal**.
- engine: VS Code Go extension → Run and Debug → Go: Launch Package (`program`: `engine/cmd/engine`, env `ENGINE_KEY=dev-key`).
- Once the engine loads the model, running it natively also needs ONNX Runtime installed.

### Platform notes
Same command on Linux, Windows and Mac; no `.env` needed. Only differences:
| Situation | Do |
|---|---|
| Docker Compose older than v2.22 (`docker compose version`) | update Docker — `--watch` needs it |
| Linux with uid ≠ 1000 (`id -u`) | root `.env`: `HOST_UID=...` `HOST_GID=...` |
| Windows | Docker Desktop + WSL2; clone the repo **inside WSL** (`~/...`, not `C:\`), or reload is slow/broken |
| Mac (Intel or Apple Silicon) | Docker Desktop; works as is |
| A port is already used | root `.env`: e.g. `DB_PORT=5434` |
| `Cannot connect to the Docker daemon` | start Docker (Docker Desktop, or `sudo systemctl start docker` on Linux) |
| `permission denied ... docker.sock` (Linux) | `sudo usermod -aG docker $USER`, then log out and back in |

### Good to know
- Containers run as uid 1000 so files they write stay yours. If your uid isn't 1000, set `HOST_UID` / `HOST_GID` in a root `.env`.
- `ENGINE_KEY=dev-key` is set in the root compose; use a long random value in production.
- TypeScript stays on 6 in api and web (`openapi-typescript` doesn't support 7 yet).
- Each folder's README has the details for that app.
- A change to `engine/api/engine.yaml` and the regenerated clients go in the same commit.
