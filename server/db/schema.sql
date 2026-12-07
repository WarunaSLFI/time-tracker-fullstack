-- Database schema for the Time Tracker.
-- Running this file resets the database (all data is removed).

DROP TABLE IF EXISTS schema_migrations;
DROP TABLE IF EXISTS task_tags;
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
  additional_data TEXT NOT NULL DEFAULT ''
);

-- Which tags a task has. The API still sends them as "1,4" (see services/tasks.js);
-- "position" keeps them in the order they were given.
-- Deleting a task or a tag removes its rows here too.
CREATE TABLE task_tags (
  task_id  INTEGER NOT NULL REFERENCES tasks (id) ON DELETE CASCADE,
  tag_id   INTEGER NOT NULL REFERENCES tags (id) ON DELETE CASCADE,
  position SMALLINT NOT NULL,
  PRIMARY KEY (task_id, tag_id)
);

CREATE INDEX task_tags_tag_idx ON task_tags (tag_id);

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

-- Migrations that this schema already includes (see db/migrations and src/db/migrate.js).
CREATE TABLE schema_migrations (
  name       TEXT PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO schema_migrations (name) VALUES ('001_task_tags');
