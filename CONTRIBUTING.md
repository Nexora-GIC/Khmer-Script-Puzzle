# Contributing to NEXORA

## 1. Choose a task
- Take a task from the team board or project plan.
- Confirm the owner, expected result, and deadline with the team.
- Keep each pull request focused on one task.

## 2. Create a branch
Start from the latest `main` branch. Use one of these patterns:
- `feature/<short-name>` — new functionality
- `fix/<short-name>` — bug fixes
- `docs/<short-name>` — documentation
- `chore/<short-name>` — maintenance and project setup

Examples: `feature/match-screen`, `fix/login-validation`, `docs/lambda-plan`.

Do not work directly on `main`.

## 3. Make and push changes
- Work mainly in the folder owned by your task.
- Keep commits small and use clear messages, such as `feat(web): add match screen`.
- Run the relevant tests or checks before opening a pull request.
- Push your branch regularly.

## 4. Open a pull request
- Target `main`.
- Complete the pull-request template.
- Link the task or issue when available.
- Explain what changed and how the reviewer can test it.
- Request a review from a teammate.

## 5. Review and merge
- The author should not approve their own pull request.
- A teammate reviews the code, tests, and documentation.
- Resolve review comments and wait for required CI checks.
- Merge only after approval and passing checks.
- Delete the branch after merge if it is no longer needed.

## 6. Keep the project plan current
Update `PLAN.md` when task ownership, dates, or completion status changes. Mark a task done only after it is reviewed, tested as appropriate, and merged.

## Folder ownership
Folder ownership is a default coordination guide, not a restriction. Coordinate before changing shared contracts or files used by multiple areas.

| Area | Main responsibility |
|---|---|
| `web/` | React + TypeScript user interface |
| `api/` | NestJS API and database integration |
| `engine/` | Go game logic and handwriting recognition |
| `ml/` | Python model training and evaluation |
| `docs/` | Project plans, architecture, and technical documentation |
| `lambda/` | Cloud Computing event-driven functions and related deployment work |

If a task crosses areas, name one lead and agree on reviewers before starting.
