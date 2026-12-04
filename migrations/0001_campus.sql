CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
INSERT INTO settings VALUES ('LIVE_MODE','off');
CREATE TABLE users (
 id TEXT PRIMARY KEY, sub TEXT UNIQUE, email TEXT, name TEXT NOT NULL DEFAULT '',
 phone TEXT NOT NULL DEFAULT '', digitalId TEXT NOT NULL DEFAULT '',
 consentAt INTEGER, shareContact INTEGER NOT NULL DEFAULT 1,
 blocked INTEGER NOT NULL DEFAULT 0, deleted INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE sessions (hash TEXT PRIMARY KEY, userId TEXT NOT NULL REFERENCES users(id), nonce TEXT UNIQUE NOT NULL, expires INTEGER NOT NULL);
CREATE INDEX sessions_expiry ON sessions(expires);
CREATE INDEX sessions_user ON sessions(userId);
CREATE TABLE tasks (
 id TEXT PRIMARY KEY, requester TEXT NOT NULL REFERENCES users(id), volunteer TEXT REFERENCES users(id),
 item TEXT NOT NULL, point TEXT NOT NULL, startsAt INTEGER NOT NULL, endsAt INTEGER NOT NULL,
 priority INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'open', expires INTEGER NOT NULL,
 handedOverAt INTEGER, updated INTEGER NOT NULL
);
CREATE INDEX board ON tasks(status,priority DESC,endsAt,id);
CREATE INDEX posted ON tasks(requester,status);
CREATE INDEX fetched ON tasks(volunteer,status);
CREATE INDEX cleanup ON tasks(status,updated);
CREATE TABLE credits (request TEXT PRIMARY KEY, requester TEXT NOT NULL, volunteer TEXT NOT NULL, day TEXT NOT NULL, revoked INTEGER NOT NULL DEFAULT 0);
CREATE INDEX daily ON credits(day,volunteer,requester);
CREATE TABLE reports (id TEXT PRIMARY KEY, task TEXT NOT NULL, target TEXT NOT NULL, reason TEXT NOT NULL, closed INTEGER NOT NULL DEFAULT 0);
CREATE INDEX cases ON reports(closed,task);
CREATE UNIQUE INDEX one_open_case ON reports(task) WHERE closed=0;
