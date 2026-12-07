-- Sample data so the app has something to show on first start.
-- Times are relative to "now", so the Summary and Chart pages always have data.

INSERT INTO tags (name) VALUES
  ('school'),
  ('work'),
  ('coding'),
  ('health');

INSERT INTO tasks (name) VALUES
  ('Study React'),
  ('Side project'),
  ('Delivery shift'),
  ('Gym');

INSERT INTO task_tags (task_id, tag_id, position) VALUES
  (1, 1, 0), (1, 3, 1),
  (2, 3, 0),
  (3, 2, 0),
  (4, 4, 0);

-- base = the current hour, e.g. 20:00 today
WITH base AS (SELECT date_trunc('hour', LOCALTIMESTAMP) AS t)
INSERT INTO timestamps (timestamp, task, type)
SELECT t + offset_time, task, type
FROM base, (VALUES
  (INTERVAL '-30 hours',             1, 0),
  (INTERVAL '-28 hours',             1, 1),
  (INTERVAL '-26 hours',             3, 0),
  (INTERVAL '-21 hours 30 minutes',  3, 1),
  (INTERVAL '-6 hours',              1, 0),
  (INTERVAL '-3 hours 45 minutes',   1, 1),
  (INTERVAL '-3 hours',              4, 0),
  (INTERVAL '-2 hours',              4, 1),
  (INTERVAL '-1 hours 30 minutes',   2, 0),
  (INTERVAL '-20 minutes',           2, 1)
) AS v (offset_time, task, type)
ORDER BY offset_time;

INSERT INTO options (id, theme, alternative, own_textual_data) VALUES
  (1, 'default', 0, '');
