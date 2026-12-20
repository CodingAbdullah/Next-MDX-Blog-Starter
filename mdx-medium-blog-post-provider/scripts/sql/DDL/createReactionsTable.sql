-- Reactions / Likes per article. Safe to re-run.
-- Counts live in article_reactions; anonymous readers may only read them.
-- Every write goes through the react_to_article SECURITY DEFINER function, which
-- whitelists reaction types, only moves a count by exactly one, and never lets it go negative.
-- (Which reactions a reader has given is remembered client-side in localStorage.)

CREATE TABLE IF NOT EXISTS article_reactions (
  slug VARCHAR NOT NULL,
  reaction VARCHAR NOT NULL CHECK (reaction IN ('like', 'love', 'insightful', 'celebrate')),
  count INTEGER NOT NULL DEFAULT 0 CHECK (count >= 0),
  PRIMARY KEY (slug, reaction)
);

ALTER TABLE article_reactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read reactions" ON article_reactions;
CREATE POLICY "Public can read reactions"
  ON article_reactions
  FOR SELECT
  USING (true);

CREATE OR REPLACE FUNCTION react_to_article(article_slug TEXT, reaction_type TEXT, delta INTEGER)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_count INTEGER;
BEGIN
  IF delta NOT IN (-1, 1) THEN
    RAISE EXCEPTION 'delta must be 1 or -1';
  END IF;

  IF reaction_type NOT IN ('like', 'love', 'insightful', 'celebrate') THEN
    RAISE EXCEPTION 'Unknown reaction type: %', reaction_type;
  END IF;

  IF length(article_slug) = 0 OR length(article_slug) > 200 THEN
    RAISE EXCEPTION 'Invalid slug';
  END IF;

  INSERT INTO article_reactions (slug, reaction, count)
  VALUES (article_slug, reaction_type, GREATEST(delta, 0))
  ON CONFLICT (slug, reaction) DO UPDATE
  SET count = GREATEST(article_reactions.count + delta, 0)
  RETURNING count INTO new_count;

  RETURN new_count;
END;
$$;

GRANT EXECUTE ON FUNCTION react_to_article(TEXT, TEXT, INTEGER) TO anon, authenticated;
