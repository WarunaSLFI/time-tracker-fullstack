# Time Tracker

A React single-page application (created with Vite and written in TypeScript) for
recording the time spent on different activities (tasks) and analysing the time usage.
The application is the frontend part of the course assignment of
*5G00DM05-3012 Full Stack Web Development* (TAMK).

Author: Waruna Bandara Rathnamalala

## Running the application

1. Start the provided server (not included here) in its own directory:
   `npm install` and then `node server.js`. The server listens on port 3010.
2. In this directory, install the dependencies and start the development server:

   ```
   npm install
   npm run dev
   ```

3. Open the address printed by Vite (by default http://localhost:5173).

Other scripts: `npm run build` (type check and production build), `npm run lint` (Oxlint),
`npm run typecheck` (TypeScript), `npm test` (Vitest and Testing Library), and
`npm run test:watch` (reruns the tests on changes).

## Views

| View      | Purpose                                                                   |
|-----------|---------------------------------------------------------------------------|
| Tasks     | Add, edit, delete, filter, rearrange, start, and stop tasks.              |
| Tags      | Create, rename, and delete tags.                                          |
| Summary   | Active times of tasks and of tags, each over its own chosen period.       |
| Intervals | Activity intervals of a task over a period; editing of the intervals.     |
| Chart     | Bar chart of the daily active time of a task.                             |
| Settings  | Theme and mode (default / alternative), stored on the server.             |
| About     | Information about the application, its author, and its usage.             |

## Project structure

```
src/
  api/          REST API wrapper (all communication with the server)
  components/   Reusable UI components (task row, tag editor, bar chart, ...)
  context/      Application data store and screen reader announcer
  hooks/        Custom React hooks
  utils/        Time, interval, tag, and text helpers
  views/        One component per view
  test/         Test setup and helpers (the tests are next to the code: *.test.ts, *.test.tsx)
  config.ts     Configuration values (API address, limits, themes)
  types.ts      Types of the API records and of the application data
  index.css     All styles, including the themes
```

## Notes

- All times are local times; nothing is converted to or from UTC.
- The order of the tasks is stored as JSON in the `own_textual_data` field of the
  options record (`{"taskOrder":[...]}`).
- Straight apostrophes in names are stored as typographic apostrophes (’), because
  the provided server cannot handle straight apostrophes in its SQL queries.
