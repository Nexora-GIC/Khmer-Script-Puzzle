# web

React + TypeScript (Vite). Game screens, teacher dashboard, parent report.
Responsive: phone, tablet, laptop. Online only.

## Rules
- **No game calculation here.** The browser shows prompts, collects answers/strokes,
  sends them to the api, and shows what comes back.
- The handwriting canvas sends raw stroke points; recognition happens in the engine.
- Typed api client is generated from the api's `openapi.json` (`npm run gen:api`).
- Picture/audio paths from the api go through `contentUrl()` (`src/api/content.ts`), never straight into `src`.
- Product name lives only in `src/config.ts` (`APP_NAME`).

## Run
Locally everything runs from the root: `docker compose up --watch --build` → http://localhost:5180
(`/api/*` is proxied to the api). Typed api client from `api/openapi.json`: `npm run gen:api`.

## Mock api
Every `/api` call answered in the browser (`src/mocks/`, MSW), no api/engine/db needed. Dev only.
```sh
npm run gen:api && VITE_MOCK=1 npm run dev          # or: VITE_MOCK=1 docker compose up --no-deps web
```
| | |
|---|---|
| Teacher login | any email; password `wrong` → 401. Register = new teacher with no classes |
| Parent code | `K7P4QX` (Dara) or one made on a child |
| Sample data | Grade 1A: Dara, Sophea, Vibol, Chenda (no consent → 403 on play) |
| Play | Match and Tap from `api/content/words.json`, random order; 2 wrong taps → `hintSlot` |
| Pictures, audio | placeholders (coloured square with the word, a beep), only via `contentUrl()` |
| Engine down | console: `localStorage.setItem('mock:engine-down', '1')` → play routes 503 |
| Reset | close the tab, or `sessionStorage.clear()` |

A changed DTO in the api → `npm run gen:api` → `src/mocks/` fails to compile until it is updated.

Production: `npm run build` → static files in `dist/`, served by the reverse proxy.
TypeScript stays on 6 to match the api (see api README).

## Layout
| Folder | What |
|---|---|
| `src/features/game/modes/` | Match, Tap, Trace, Write |
| `src/features/game/canvas/` | pointer events → stroke points |
| `src/features/game/audio/` | prompt audio playback |
| `src/features/auth/` | teacher/parent login, child picker |
| `src/features/dashboard/`, `report/` | teacher dashboard, parent report |
| `src/api/generated/` | generated client types (gitignored) |
| `src/mocks/` | mock api (dev only) |
| `src/i18n/` | Khmer + English UI labels |
| `public/fonts/` | Khmer font |
