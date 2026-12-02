-- Creates the increment_view_count RPC function used to atomically upsert
-- and increment the count for a given slug in the view_counts table.
-- Works for both static and dynamic article pages.
-- Run once in the Supabase SQL editor before using the view counter feature.
-- Existing databases: also drop the old write policies with
--   DROP POLICY "Allow insert on view_counts" ON view_counts;
--   DROP POLICY "Allow update on view_counts" ON view_counts;
CREATE OR REPLACE FUNCTION increment_view_count(article_slug TEXT)
RETURNS INTEGER
LANGUAGE plpgsql
-- Runs with the owner's privileges so it can write to view_counts, which has
-- no INSERT/UPDATE policies for the anon role. search_path is pinned to
-- prevent object shadowing.
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_count INTEGER;
BEGIN
  INSERT INTO view_counts (slug, count)
  VALUES (article_slug, 1)
  ON CONFLICT (slug) DO UPDATE
  SET count = view_counts.count + 1
  RETURNING count INTO new_count;
  RETURN new_count;
END;
$$;
