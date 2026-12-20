-- Version History: every UPDATE or DELETE on Article snapshots the previous row into
-- article_versions, so the admin dashboard can list and roll back to any earlier version.
-- Requires createAdminAndPublishingWorkflow.sql (for is_admin()). Safe to re-run.

CREATE TABLE IF NOT EXISTS article_versions (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug VARCHAR NOT NULL,
  snapshot JSONB NOT NULL,
  operation VARCHAR NOT NULL CHECK (operation IN ('UPDATE', 'DELETE')),
  changed_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS article_versions_slug_idx ON article_versions (slug, created_at DESC);

ALTER TABLE article_versions ENABLE ROW LEVEL SECURITY;

-- History contains drafts, so only admins may read it; rows are written by the trigger only
DROP POLICY IF EXISTS "Admins can read article versions" ON article_versions;
CREATE POLICY "Admins can read article versions"
  ON article_versions
  FOR SELECT
  TO authenticated
  USING (is_admin());

CREATE OR REPLACE FUNCTION record_article_version()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Skip no-op updates (e.g. only updated_at changed)
  IF TG_OP = 'UPDATE'
     AND (to_jsonb(OLD) - 'updated_at') = (to_jsonb(NEW) - 'updated_at') THEN
    RETURN NEW;
  END IF;

  INSERT INTO article_versions (slug, snapshot, operation, changed_by)
  VALUES (OLD.slug, to_jsonb(OLD), TG_OP, auth.uid());

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS article_record_version ON "Article";
CREATE TRIGGER article_record_version
  BEFORE UPDATE OR DELETE ON "Article"
  FOR EACH ROW
  EXECUTE FUNCTION record_article_version();
