-- The plan box (Cloudflare D1). The tables have no extra row id: the key is the table, so one plan costs fewer database writes.
-- latest: one row for each browser in each city: its latest plan. client = a random code made by the browser (not a person).
CREATE TABLE IF NOT EXISTS latest (
  city TEXT NOT NULL, client TEXT NOT NULL,
  ts INTEGER NOT NULL,          -- time, milliseconds
  lines TEXT NOT NULL,          -- line ids, joined with commas
  world TEXT,                   -- JSON: the World settings that were not at their default
  stats TEXT,                   -- JSON: what the model said about the plan
  mode TEXT, area TEXT,         -- two optional answers
  v INTEGER, build TEXT,        -- version of the plan format, date of the site data
  PRIMARY KEY (city, client)
) WITHOUT ROWID;
-- tally: the public count. key: n (plans), sum (lines in all plans), l:<line>, m:<mode>, a:<area>, x:<mode>:<line>, ts (time of the last plan)
CREATE TABLE IF NOT EXISTS tally (city TEXT NOT NULL, key TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (city, key)) WITHOUT ROWID;
-- hits: how many plans came today from one network address (a scrambled code, never the address) and from one browser.
-- Rows of earlier days are deleted with each new plan and once a day by the scheduled job.
CREATE TABLE IF NOT EXISTS hits (day TEXT NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, k)) WITHOUT ROWID;
-- traffic: live road speeds, one row for each main road each hour (TomTom Flow Segment Data; server/traffic.js). Speeds in km/h.
CREATE TABLE IF NOT EXISTS traffic (city TEXT NOT NULL, road TEXT NOT NULL, ts INTEGER NOT NULL, speed INTEGER NOT NULL, free INTEGER NOT NULL, conf REAL, closed INTEGER, PRIMARY KEY (city, road, ts)) WITHOUT ROWID;
-- traffic_calls: TomTom calls made in each month (YYYY-MM), to stay inside the free allowance
CREATE TABLE IF NOT EXISTS traffic_calls (month TEXT NOT NULL PRIMARY KEY, n INTEGER NOT NULL) WITHOUT ROWID;
