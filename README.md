# Time Tracker

[![CI](https://github.com/WarunaSLFI/time-tracker-fullstack/actions/workflows/ci.yml/badge.svg)](https://github.com/WarunaSLFI/time-tracker-fullstack/actions/workflows/ci.yml)

A full-stack web app for tracking where your time goes. Create tasks, group
them with tags, start and stop timers, and see your time per task, per tag and
per day.

**Live demo:** https://time-tracker-fullstack-production.up.railway.app
<sub>Hosted on Railway. The app sleeps when nobody is using it, so the first load can take a few seconds.</sub>

<p align="center"><img src="docs/demo.gif" alt="Starting a task timer, filtering by tag, the summary of active time per task and tag, and the daily chart." width="720"></p>
<p align="center"><em>Start a timer, filter by tag, then see time per task, per tag and per day.</em></p>

![Tasks view](docs/screenshots/tasks.png)

## Features

- **Tasks and tags:** add, rename, delete, filter by tags, reorder by drag and drop
- **Timers:** start and stop tasks; optional mode where only one task runs at a time
- **Summary:** active time per task and per tag for any period
- **Intervals:** view and edit the start/stop times of a task
- **Chart:** daily active time of a task as a bar chart
- **Settings:** light, dark and high-contrast themes, saved on the server
- Keyboard accessible

| Summary | Chart |
| --- | --- |
| ![Summary view](docs/screenshots/summary.png) | ![Chart view](docs/screenshots/chart.png) |

## Tech stack

| Part     | Tech                                                  |
| -------- | ----------------------------------------------------- |
| Client   | React 19, TypeScript, React Router, Vite              |
| Server   | Node.js, Express 5, zod validation                    |
| Database | PostgreSQL 17 (`pg`, parameterized SQL)               |
| Tests    | Jest + Supertest (46 API tests, separate test DB)     |
|          | Vitest + Testing Library (55 client tests)            |
| DevOps   | Docker, Docker Compose, GitHub Actions CI, Railway    |

## Architecture

```
React client  ──HTTP/JSON──▶  Express REST API  ──SQL──▶  PostgreSQL
 (client/)                     (server/)                   (Docker)
```

The server is split into layers, so each file has one job:

```
server/src/
  routes/       which URL goes where
  middleware/   validation, 404 and error handling
  controllers/  read the request, send the response
  services/     database queries
  validation/   zod schemas for request bodies
```

The full API is documented in [docs/API.md](docs/API.md).

### Database

| Table        | What it holds                                                  |
| ------------ | -------------------------------------------------------------- |
| `tasks`      | Tasks                                                          |
| `tags`       | Tags                                                           |
| `task_tags`  | Which tags each task has (join table, keeps the order)         |
| `timestamps` | One row per start or stop of a task                            |
| `options`    | App settings                                                   |

Foreign keys keep the data clean: deleting a task deletes its timestamps and
tag links, and deleting a tag removes it from every task. Changes to an
existing database are SQL files in `server/db/migrations`, applied once each
and recorded in `schema_migrations`. More notes: [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Run it

You need **Node.js 22+** and **Docker**.

### Option 1: everything in Docker

```bash
docker compose --profile full up --build
```

Open http://localhost:8080

### Option 2: local development

```bash
cp .env.example .env
docker compose up -d          # starts PostgreSQL on port 5433

cd server
npm install
npm run db:init               # creates tables and sample data
npm run dev                   # API on http://localhost:3010

cd ../client
npm install
npm run dev                   # app on http://localhost:5173
```

### Tests

```bash
cd server
npm test                      # or: npm run test:coverage
```

Server tests run against a separate `time_tracker_test` database, which is
reset before every test.

```bash
cd client
npm test                      # or: npm run test:watch
npm run typecheck             # TypeScript check
```

Client tests use Vitest and Testing Library in jsdom, so they need no server
or database.

## Deployment

The app runs on Railway as **one container** (root `Dockerfile`): the Express
server serves the API under `/api` and the built React app from the same
origin. A managed PostgreSQL database is attached through `DATABASE_URL`.
On start, `scripts/db-setup.js` creates the tables and sample data if the
database is empty. Otherwise it only runs the migrations that database has not
had yet, so redeploys never wipe data.

## Background

The React client started as my frontend for the *Full Stack Web Development*
course at TAMK, where the course provided a ready-made server. I then built
my own backend for it: a new Express API with PostgreSQL, input validation,
automated tests, Docker and CI, while keeping the same API contract so the
client works unchanged.

## Author

**Waruna Bandara Rathnamalala** · [GitHub](https://github.com/WarunaSLFI)
