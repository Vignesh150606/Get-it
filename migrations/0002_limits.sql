-- Board reads must stay proportional to live pickups, not to lapsed rows waiting for cleanup.
DROP INDEX board;
CREATE INDEX board_live ON tasks(status,expires);
CREATE TABLE activity (actor TEXT NOT NULL, kind TEXT NOT NULL, task TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL);
CREATE INDEX activity_actor ON activity(actor,kind,at);
CREATE INDEX activity_age ON activity(at);
CREATE TABLE holds (hash TEXT PRIMARY KEY, userId TEXT NOT NULL REFERENCES users(id));
