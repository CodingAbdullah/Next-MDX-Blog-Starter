-- Article Series Support: link posts into ordered series ("React Deep Dive, Part 1 of 5").
-- Requires createAdminAndPublishingWorkflow.sql (for is_admin()). Safe to re-run.
--
-- Assign an article to a series either from the admin dashboard or with frontmatter:
--   series: "react-deep-dive"   # series slug
--   seriesOrder: 1
-- An unknown series slug in frontmatter is created on insert by the CLI/bulk import.

CREATE TABLE IF NOT EXISTS series (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR NOT NULL UNIQUE,
  title VARCHAR NOT NULL,
  description VARCHAR NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE series ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read series" ON series;
CREATE POLICY "Public can read series"
  ON series
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admins can manage series" ON series;
CREATE POLICY "Admins can manage series"
  ON series
  FOR ALL
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

ALTER TABLE "Article" ADD COLUMN IF NOT EXISTS series_id UUID REFERENCES series (id) ON DELETE SET NULL;
ALTER TABLE "Article" ADD COLUMN IF NOT EXISTS series_order INTEGER CHECK (series_order IS NULL OR series_order > 0);

CREATE INDEX IF NOT EXISTS article_series_idx ON "Article" (series_id, series_order);

-- Lets the anon-key CLI register a series referenced in frontmatter (title defaults to the slug)
CREATE OR REPLACE FUNCTION ensure_series(series_slug TEXT, series_title TEXT DEFAULT NULL)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  resolved_id UUID;
  clean_slug TEXT := lower(trim(series_slug));
BEGIN
  IF clean_slug !~ '^[a-z0-9][a-z0-9-]{0,199}$' THEN
    RAISE EXCEPTION 'Invalid series slug: %', series_slug;
  END IF;

  INSERT INTO series (slug, title)
  VALUES (clean_slug, coalesce(nullif(trim(series_title), ''), initcap(replace(clean_slug, '-', ' '))))
  ON CONFLICT (slug) DO UPDATE SET slug = EXCLUDED.slug
  RETURNING id INTO resolved_id;

  RETURN resolved_id;
END;
$$;

GRANT EXECUTE ON FUNCTION ensure_series(TEXT, TEXT) TO anon, authenticated;
