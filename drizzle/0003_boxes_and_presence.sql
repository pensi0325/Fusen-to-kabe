CREATE TABLE boxes (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  owner_name TEXT,
  shared INTEGER NOT NULL DEFAULT 0,
  doc TEXT NOT NULL,
  rev INTEGER NOT NULL DEFAULT 1,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE presence (
  key TEXT PRIMARY KEY,
  name TEXT,
  box_id TEXT,
  wall_id TEXT,
  x REAL,
  y REAL,
  holding TEXT,
  color TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
