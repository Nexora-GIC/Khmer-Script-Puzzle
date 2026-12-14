# api

NestJS on the **Fastify adapter** + PostgreSQL (TypeORM). Everything that isn't game logic:
auth, parent codes, permissions, classes/children/consent, saving sessions/attempts/strokes,
dashboard & report data, exports, serving content files.

## Rules
- The **only** service that touches Postgres and the **only** caller of the engine.
- All engine calls go through `src/engine/engine.service.ts` (2 s timeout, 1 retry, auth header).
- Engine is a pure function: send the child's stored state, save the state it returns.
  `attemptId` is a unique column, so a repeated attempt is stored once.
- Schema changes only via migrations (`synchronize: false`):
  `npm run migration:generate -- src/db/migrations/<Name>` then `npm run migration:run`.
  Entities live next to their module as `*.entity.ts`.
- If the engine is down: save nothing, return 503 ("try again"); the web resends the same `attemptId`.
- Sessions and attempts store questions/answers in the engine's format (word id, blank slots, choices);
  `src/play/question.ts` turns them into what the screen shows, using `content/words.json`
  (read at start-up: restart the api after editing it).
- `content/` is the source of truth for game content; `words.json` is copied into the engine at build.
- `openapi.json` = the web contract, rewritten on every dev start. Commit it with any DTO change;
  web's types and mock (`web/src/mocks/`) are built from it.

## Run
Locally everything runs from the root: `docker compose up --watch --build`
(http://localhost:3100/health, Swagger at /docs). Run scripts inside the container:
`docker compose exec api npm run migration:run`.
Sample teacher, class and children (dev only, safe to rerun, prints the child ids):
`docker compose exec api npm run seed`.
Forgotten password (no email reset): `docker compose exec api npm run reset-password -- <email>`
prints a new one (`reset-password:prod` on the server).

## Tests
End-to-end (`test/*.e2e-spec.ts`): real app + Postgres, a fake engine. They create and use the
`app_test` database (never `app`). CI runs them on every pull request.
```
docker compose up -d db
cd api && npm test
```
Inside the container: `docker compose exec -e TEST_DATABASE_URL=postgresql://app:app@db:5432/app_test api npm test`.

## Login
- httpOnly cookie `session` = random token; `login_sessions` stores its hash (30 days).
  Teacher: email + password. Parent: the child's parent code (sees that child only).
- `AuthGuard` runs on every route; default = teacher only. `@Public()` = no login,
  `@ParentAllowed()` = parents too. `@TeacherId()` gives the teacher's id.
- Another teacher's class/child/session → 404 (`children/ownership.ts`).
- 10 wrong logins/parent codes from one IP in 15 min → 429. Set `TRUST_PROXY` behind a proxy.
- Production cookie is `Secure`: serve over HTTPS.
- DTOs with class-validator rules use `@UsePipes(validate)` (`common/validation.ts`).

Without Docker for the api itself: `npm i && cp .env.example .env && npm run gen:engine`,
then `docker compose up -d db engine` from the root and `npm run start:dev` here.

## Production (machine 1)
```sh
cp .env.example .env      # set ENGINE_URL, ENGINE_KEY, SESSION_SECRET, DB_PASSWORD, TRUST_PROXY
docker compose up -d --build
docker compose exec api npm run migration:run:prod
```
Always use `npm run ...` (not a global `nest`), so the project's own versions are used.

Note: TypeScript stays on 6 — `openapi-typescript` doesn't support 7 yet
(`overrides` in package.json lets it share TypeScript 6 with Nest).

## Layout
| Folder | What |
|---|---|
| `src/engine/` | EngineModule — generated client types + EngineService |
| `src/db/` | TypeORM data source (shared by app + CLI), `migrations/` |
| `src/auth`, `classes`, `children` | accounts, classes, children, consent, parent codes |
| `src/play/` | sessions + `POST /attempts` → engine |
| `src/dashboard`, `reports` | teacher dashboard + parent report |
| `src/samples`, `export` | training data collection + exports for analysis |
| `src/health/` | `/health`, `/version` |
| `content/` | words.json, audio, pictures (served at `/content/`) |
