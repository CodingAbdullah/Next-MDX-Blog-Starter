-- User Bookmarks / Reading List for signed-in readers (Supabase Auth). Safe to re-run.
-- Signed-out readers keep their list in localStorage; it is merged into this table on sign-in.

CREATE TABLE IF NOT EXISTS bookmarks (
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  slug VARCHAR NOT NULL CHECK (length(slug) BETWEEN 1 AND 200),
  title VARCHAR NOT NULL CHECK (length(title) BETWEEN 1 AND 300),
  path VARCHAR NOT NULL CHECK (path ~ '^/[A-Za-z0-9/_%.-]*$' AND length(path) <= 400),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, slug)
);

ALTER TABLE bookmarks ENABLE ROW LEVEL SECURITY;

-- Each user can only ever see and change their own bookmarks
DROP POLICY IF EXISTS "Users manage their own bookmarks" ON bookmarks;
CREATE POLICY "Users manage their own bookmarks"
  ON bookmarks
  FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());
