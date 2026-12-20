-- Multi-Author Support: an authors table with an author_id foreign key on Article.
-- Requires createAdminAndPublishingWorkflow.sql (for is_admin()). Safe to re-run.
--
-- The denormalised articleAuthor* columns on Article are kept for backwards compatibility
-- (the CLI and existing rows still write them). A trigger links every inserted or updated
-- article to its author row automatically, creating the author on first sight, so the
-- article-manager CLI keeps working unchanged.

CREATE TABLE IF NOT EXISTS authors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR NOT NULL UNIQUE,
  name VARCHAR NOT NULL UNIQUE,
  bio VARCHAR NOT NULL DEFAULT '',
  profile_image_url VARCHAR NOT NULL DEFAULT '',
  website_url VARCHAR,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE authors ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read authors" ON authors;
CREATE POLICY "Public can read authors"
  ON authors
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admins can manage authors" ON authors;
CREATE POLICY "Admins can manage authors"
  ON authors
  FOR ALL
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

ALTER TABLE "Article" ADD COLUMN IF NOT EXISTS author_id UUID REFERENCES authors (id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS article_author_id_idx ON "Article" (author_id);

-- Same rules as src/utils/functions/authors/slugifyAuthorName.ts
CREATE OR REPLACE FUNCTION slugify_author_name(author_name TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT regexp_replace(
           regexp_replace(
             regexp_replace(lower(trim(author_name)), '[^a-z0-9\s-]', '', 'g'),
             '\s+', '-', 'g'),
           '-+', '-', 'g');
$$;

-- An author is identified by their exact name ("Jane Doe" and "Jane Doe." are different authors).
-- Slugs must still be unique: a name whose slug is already taken gets a short stable hash suffix,
-- and names with no usable characters get a hashed slug.
CREATE OR REPLACE FUNCTION author_slug(author_name TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE
    WHEN slugify_author_name(author_name) IN ('', '-') THEN 'author-' || left(md5(trim(author_name)), 8)
    ELSE slugify_author_name(author_name)
  END;
$$;

-- Resolve (or create) the author row for a name. SECURITY DEFINER because the
-- anon-key CLI has no INSERT rights on authors.
CREATE OR REPLACE FUNCTION ensure_author(author_name TEXT, author_bio TEXT, author_image TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  clean_name TEXT := trim(author_name);
  candidate_slug TEXT;
  resolved_id UUID;
BEGIN
  SELECT id INTO resolved_id FROM authors WHERE name = clean_name;

  IF resolved_id IS NOT NULL THEN
    RETURN resolved_id;
  END IF;

  candidate_slug := author_slug(clean_name);

  IF EXISTS (SELECT 1 FROM authors WHERE slug = candidate_slug) THEN
    candidate_slug := candidate_slug || '-' || left(md5(clean_name), 6);
  END IF;

  INSERT INTO authors (slug, name, bio, profile_image_url)
  VALUES (candidate_slug, clean_name, coalesce(author_bio, ''), coalesce(author_image, ''))
  ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO resolved_id;

  RETURN resolved_id;
END;
$$;

REVOKE ALL ON FUNCTION ensure_author(TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION link_article_author()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW."articleAuthorName" IS NULL OR trim(NEW."articleAuthorName") = '' THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE'
     AND NEW.author_id IS NOT NULL
     AND NEW."articleAuthorName" IS NOT DISTINCT FROM OLD."articleAuthorName" THEN
    RETURN NEW;
  END IF;

  NEW.author_id := ensure_author(NEW."articleAuthorName", NEW."articleAuthorDescription", NEW."articleAuthorProfileImageURL");
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS article_link_author ON "Article";
CREATE TRIGGER article_link_author
  BEFORE INSERT OR UPDATE ON "Article"
  FOR EACH ROW
  EXECUTE FUNCTION link_article_author();

-- Backfill: one author per distinct name (oldest author first; profile from their latest article),
-- then link every existing article to the author with exactly its name
DO $$
DECLARE
  author_record RECORD;
BEGIN
  FOR author_record IN
    SELECT name, bio, image FROM (
      SELECT DISTINCT ON (trim("articleAuthorName"))
        trim("articleAuthorName") AS name,
        "articleAuthorDescription" AS bio,
        "articleAuthorProfileImageURL" AS image,
        min(date) OVER (PARTITION BY trim("articleAuthorName")) AS first_date
      FROM "Article"
      WHERE "articleAuthorName" IS NOT NULL AND trim("articleAuthorName") <> ''
      ORDER BY trim("articleAuthorName"), date DESC
    ) latest
    ORDER BY first_date, name
  LOOP
    PERFORM ensure_author(author_record.name, author_record.bio, author_record.image);
  END LOOP;
END;
$$;

UPDATE "Article" a
SET author_id = au.id
FROM authors au
WHERE au.name = trim(a."articleAuthorName") AND a.author_id IS DISTINCT FROM au.id;
