-- Sample data so the app has something to show on first start.

INSERT INTO tags (name) VALUES
  ('school'),
  ('work'),
  ('coding'),
  ('health');

INSERT INTO tasks (name, tags) VALUES
  ('Study React', '1,3'),
  ('Side project', '3'),
  ('Delivery shift', '2'),
  ('Gym', '4');

INSERT INTO timestamps (timestamp, task, type) VALUES
  ('2026-12-01 09:00:00.000', 1, 0),
  ('2026-12-01 11:15:00.000', 1, 1),
  ('2026-12-01 12:00:00.000', 3, 0),
  ('2026-12-01 16:30:00.000', 3, 1),
  ('2026-12-01 18:00:00.000', 4, 0),
  ('2026-12-01 19:00:00.000', 4, 1),
  ('2026-12-01 20:00:00.000', 2, 0),
  ('2026-12-01 22:10:00.000', 2, 1);

INSERT INTO options (id, theme, alternative, own_textual_data) VALUES
  (1, 'default', 0, '');
