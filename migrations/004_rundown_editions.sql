CREATE TABLE rundowns (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 200),
  program TEXT NOT NULL CHECK(length(trim(program)) BETWEEN 1 AND 200),
  edition_date TEXT NOT NULL CHECK(length(edition_date)=10 AND date(edition_date,'+0 days') IS NOT NULL AND edition_date=date(edition_date,'+0 days')),
  starts_at TEXT NOT NULL,
  ends_at TEXT NOT NULL,
  editor_id TEXT NOT NULL REFERENCES users(id),
  producer_id TEXT REFERENCES users(id),
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK(status IN ('DRAFT','PREPARING','READY','ON_AIR','FINISHED','ARCHIVED','CANCELLED')),
  planned_duration_seconds INTEGER NOT NULL DEFAULT 0 CHECK(typeof(planned_duration_seconds)='integer' AND planned_duration_seconds>=0),
  actual_duration_seconds INTEGER CHECK(actual_duration_seconds IS NULL OR (typeof(actual_duration_seconds)='integer' AND actual_duration_seconds>=0)),
  version INTEGER NOT NULL DEFAULT 1 CHECK(version>=1),
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK(julianday(starts_at) IS NOT NULL AND julianday(ends_at) IS NOT NULL AND julianday(ends_at)>julianday(starts_at))
);
CREATE INDEX rundowns_date_start ON rundowns(edition_date,starts_at,id);
CREATE INDEX rundowns_status_date ON rundowns(status,edition_date);
CREATE INDEX rundowns_editor_date ON rundowns(editor_id,edition_date);
CREATE INDEX rundowns_program_date ON rundowns(program,edition_date);
