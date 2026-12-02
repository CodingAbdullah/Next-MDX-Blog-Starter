-- Creates a dedicated view_counts table for tracking article view counts.
-- Decoupled from the Article table so both static and dynamic articles
-- can have their views tracked regardless of whether a full Article record exists.
CREATE TABLE view_counts (
  slug VARCHAR PRIMARY KEY,
  count INTEGER DEFAULT 0
);

-- Enable Row-Level Security
ALTER TABLE view_counts ENABLE ROW LEVEL SECURITY;

-- Allow public reads only. Writes go exclusively through the
-- increment_view_count SECURITY DEFINER function, so clients holding the
-- anon key cannot insert arbitrary rows or overwrite counts directly.
CREATE POLICY "Allow select on view_counts"
  ON view_counts
  FOR SELECT
  USING (true);
