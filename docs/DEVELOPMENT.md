# Development notes

## What this is
A full-stack time tracker. Users create tasks and tags, start and stop timers,
and see how much time they spent. Built as a portfolio project.

## Origin
The React client started as my frontend for the TAMK course
5G00DM05-3012 Full Stack Web Development. The course provided a ready-made
server. This project replaces that server with my own backend and database.

## Stack
- Client: React 19, TypeScript (strict), React Router, Vite (`/client`)
- Server: Node.js, Express 5, PostgreSQL with `pg` (`/server`)
- Tests: Jest + Supertest for the API, Vitest + Testing Library for the client
- Tooling: Docker Compose, GitHub Actions

## Key decisions
- The server keeps the same API contract as the course server, so the client
  works unchanged. Contract: `docs/API.md`.
- Tags are stored in a `task_tags` join table with foreign keys, so a task
  can't point to a tag that doesn't exist, and deleting a tag removes it from
  every task. The API still sends them as a comma-separated string (`"1,4"`),
  so the client did not have to change.
- Schema changes to existing databases are plain SQL files in
  `server/db/migrations`. `server/src/db/migrate.js` runs each one once, in a
  transaction, and records it in `schema_migrations`. `server/db/schema.sql`
  is always the full current schema, for new databases and the tests.
- All SQL is parameterized. Secrets live only in `.env`.

## Workflow
- `main` is always working code.
- One feature branch per piece of work, merged with a pull request.
- Conventional Commits, small and focused.

## Status
- [x] Phase 1: project setup, docs, API contract
- [x] Phase 2: hello server
- [x] Phase 3: database
- [x] Phase 4: tasks API
- [x] Phase 5: tags + options API
- [x] Phase 6: timestamps API
- [x] Phase 7: connect client
- [x] Phase 8: validation + errors
- [x] Phase 9: tests
- [x] Phase 10: Docker
- [x] Phase 11: CI
- [x] Phase 12: README + deploy (Railway, project "portfolio")
- [x] Phase 13: tags join table + migrations
- [x] Phase 14: TypeScript client + client tests
