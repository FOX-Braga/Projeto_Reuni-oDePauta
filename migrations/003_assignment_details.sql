-- foreign_keys: rebuild
-- The runner disables FK enforcement before BEGIN, checks every FK before COMMIT,
-- and restores enforcement in finally. Every old row/ID is copied in the transaction.
CREATE TABLE assignments_expanded (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, briefing TEXT NOT NULL, desk TEXT NOT NULL,
  priority TEXT NOT NULL CHECK(priority IN ('low','normal','high','urgent','breaking')),
  assignee_id TEXT NOT NULL REFERENCES users(id), editor_id TEXT NOT NULL REFERENCES users(id),
  deadline TEXT NOT NULL, location TEXT NOT NULL DEFAULT '', tags TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft', version INTEGER NOT NULL DEFAULT 1,
  created_by TEXT NOT NULL REFERENCES users(id), created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
  producer_id TEXT REFERENCES users(id),
  details TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(details))
);
INSERT INTO assignments_expanded (id,title,briefing,desk,priority,assignee_id,editor_id,deadline,location,tags,status,version,created_by,created_at,updated_at)
SELECT id,title,briefing,desk,priority,assignee_id,editor_id,deadline,location,tags,status,version,created_by,created_at,updated_at FROM assignments;
DROP TABLE assignments;
ALTER TABLE assignments_expanded RENAME TO assignments;
CREATE INDEX assignments_assignee_deadline ON assignments(assignee_id,deadline);
CREATE INDEX assignments_desk_status ON assignments(desk,status);
CREATE TABLE assignment_reporters (
  assignment_id TEXT NOT NULL REFERENCES assignments(id),
  user_id TEXT NOT NULL REFERENCES users(id),
  PRIMARY KEY(assignment_id,user_id)
);
CREATE INDEX assignment_reporters_user ON assignment_reporters(user_id,assignment_id);
