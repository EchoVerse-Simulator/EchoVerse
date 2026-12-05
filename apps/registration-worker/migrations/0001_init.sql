-- One row per installation. install_id is unique so retries and re-submissions never create duplicates.
CREATE TABLE registration (
  id TEXT PRIMARY KEY,
  install_id TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  university_name TEXT NOT NULL,
  university_number TEXT NOT NULL,
  consent_version TEXT NOT NULL,
  platform TEXT NOT NULL CHECK (platform IN ('windows','android')),
  app_version TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX registration_university_number_idx ON registration (university_number);
CREATE INDEX registration_created_at_idx ON registration (created_at);

-- Rate limiting. The key is a salted hash of the client address plus the hour, never the address itself. Rows are deleted after two hours.
CREATE TABLE rate_limit (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  window_start TEXT NOT NULL
);
