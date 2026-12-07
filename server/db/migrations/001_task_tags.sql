-- Moves task tags from the comma-separated tasks.tags column ("1,4")
-- into a task_tags table with foreign keys.
-- Ids of tags that no longer exist, and repeated ids, are dropped on the way.

CREATE TABLE task_tags (
  task_id  INTEGER NOT NULL REFERENCES tasks (id) ON DELETE CASCADE,
  tag_id   INTEGER NOT NULL REFERENCES tags (id) ON DELETE CASCADE,
  position SMALLINT NOT NULL,
  PRIMARY KEY (task_id, tag_id)
);

CREATE INDEX task_tags_tag_idx ON task_tags (tag_id);

INSERT INTO task_tags (task_id, tag_id, position)
SELECT t.id, part.tag_id::INTEGER, MIN(part.ord) - 1
FROM tasks t
CROSS JOIN LATERAL unnest(string_to_array(NULLIF(t.tags, ''), ',')) WITH ORDINALITY AS part (tag_id, ord)
WHERE part.tag_id ~ '^\d+$'
  AND EXISTS (SELECT 1 FROM tags g WHERE g.id = part.tag_id::INTEGER)
GROUP BY t.id, part.tag_id::INTEGER;

ALTER TABLE tasks DROP COLUMN tags;
