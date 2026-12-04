-- Where the order is collected. Existing pickups were all collected at the main gate.
ALTER TABLE tasks ADD COLUMN source TEXT NOT NULL DEFAULT 'Main Gate / Entrance';
