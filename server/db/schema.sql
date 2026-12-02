-- Database schema for the Time Tracker.
-- Running this file resets the database (all data is removed).

DROP TABLE IF EXISTS timestamps;
DROP TABLE IF EXISTS tasks;
DROP TABLE IF EXISTS tags;
DROP TABLE IF EXISTS options;

CREATE TABLE tags (
  id              SERIAL PRIMARY KEY,
  name            TEXT NOT NULL,
  additional_data TEXT NOT NULL DEFAULT ''
);

CREATE TABLE tasks (
  id              SERIAL PRIMARY KEY,
  name            TEXT NOT NULL,
  -- Comma-separated tag ids, e.g. '1,4' (kept this way to match the client).
  tags            TEXT NOT NULL DEFAULT '',
  additional_data TEXT NOT NULL DEFAULT ''
);

-- One row each time a task is started (type 0) or stopped (type 1).
CREATE TABLE timestamps (
  id        SERIAL PRIMARY KEY,
  timestamp TIMESTAMP(3) NOT NULL,
  task      INTEGER NOT NULL REFERENCES tasks (id) ON DELETE CASCADE,
  type      SMALLINT NOT NULL CHECK (type IN (0, 1))
);

CREATE INDEX timestamps_task_time_idx ON timestamps (task, timestamp);

-- App settings. The client uses a single row with id 1.
CREATE TABLE options (
  id               INTEGER PRIMARY KEY,
  theme            TEXT NOT NULL DEFAULT 'default',
  alternative      SMALLINT NOT NULL DEFAULT 0 CHECK (alternative IN (0, 1)),
  own_textual_data TEXT NOT NULL DEFAULT ''
);
