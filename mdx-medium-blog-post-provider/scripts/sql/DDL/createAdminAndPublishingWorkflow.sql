-- Admin access, Draft / Published toggle and Scheduled Publishing for the Article table.
-- Run once in the Supabase SQL editor (safe to re-run), after createUpdatedAtTrigger.sql and
-- BEFORE the other feature migrations: they reuse the is_admin() function defined here.
--
-- What it does:
--   0. Adds Article.github_gists if an older database is missing it
--   1. admin_users  — lists the Supabase Auth users allowed into /admin
--   2. is_admin()   — SECURITY DEFINER helper used by every admin RLS policy
--   3. Article.published (boolean) and Article.publish_at (timestamptz)
--   4. Replaces the public SELECT policy so anonymous readers only ever see rows that are
--      published AND whose publish_at is null or already in the past. Drafts and
--      scheduled posts stay invisible to the site, RSS feed, sitemap and search
--      (search_articles is SECURITY INVOKER, so it inherits this policy).
--   5. Grants admins full read/write access to Article.
--
-- Grant admin access to a user (after they sign up at /login):
--   INSERT INTO admin_users (user_id)
--   SELECT id FROM auth.users WHERE email = 'you@example.com';

-- 0. Bring Article in line with createTable.sql: the CLI, bulk import and admin editor
--    write github_gists, which older databases were created without.
ALTER TABLE "Article" ADD COLUMN IF NOT EXISTS github_gists TEXT[];

-- 1. Admin allow-list
CREATE TABLE IF NOT EXISTS admin_users (
  user_id UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;

-- A signed-in user may check whether they themselves are an admin; nobody can write via the API
DROP POLICY IF EXISTS "Users can read their own admin row" ON admin_users;
CREATE POLICY "Users can read their own admin row"
  ON admin_users
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- 2. is_admin() — SECURITY DEFINER so policies can consult admin_users without recursion
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid());
$$;

REVOKE ALL ON FUNCTION is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION is_admin() TO anon, authenticated;

-- 3. Publishing columns. Existing rows stay published so nothing disappears from the site.
ALTER TABLE "Article" ADD COLUMN IF NOT EXISTS published BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Article" ADD COLUMN IF NOT EXISTS publish_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS article_visibility_idx ON "Article" (published, publish_at);

-- 4. Replace every existing SELECT policy on Article with the visibility rule.
-- Permissive policies are OR-ed together, so an old "USING (true)" policy would
-- otherwise keep exposing drafts.
DO $$
DECLARE
  policy_record RECORD;
BEGIN
  FOR policy_record IN
    SELECT policyname FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'Article' AND cmd = 'SELECT'
  LOOP
    EXECUTE format('DROP POLICY %I ON "Article"', policy_record.policyname);
  END LOOP;
END;
$$;

ALTER TABLE "Article" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read published articles"
  ON "Article"
  FOR SELECT
  USING (
    (published = true AND (publish_at IS NULL OR publish_at <= now()))
    OR is_admin()
  );

-- 5. Admin write access (additive to any existing insert/update/delete policies)
DROP POLICY IF EXISTS "Admins can insert articles" ON "Article";
CREATE POLICY "Admins can insert articles"
  ON "Article"
  FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "Admins can update articles" ON "Article";
CREATE POLICY "Admins can update articles"
  ON "Article"
  FOR UPDATE
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

DROP POLICY IF EXISTS "Admins can delete articles" ON "Article";
CREATE POLICY "Admins can delete articles"
  ON "Article"
  FOR DELETE
  TO authenticated
  USING (is_admin());
