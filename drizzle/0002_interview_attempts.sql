DROP TABLE entries;
--> statement-breakpoint
DROP TABLE entry_details;
--> statement-breakpoint
CREATE TABLE attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  track TEXT NOT NULL,
  difficulty TEXT NOT NULL,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  score INTEGER NOT NULL,
  clarity INTEGER NOT NULL,
  depth INTEGER NOT NULL,
  structure INTEGER NOT NULL,
  verdict TEXT NOT NULL,
  feedback TEXT NOT NULL,
  strengths TEXT NOT NULL,
  improvements TEXT NOT NULL,
  model_answer TEXT NOT NULL,
  follow_up TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
