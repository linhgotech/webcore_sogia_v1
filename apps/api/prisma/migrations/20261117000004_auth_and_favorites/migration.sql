-- SO GIA Authentication Favorites Table (100% sg_ prefix + RLS)

CREATE TABLE IF NOT EXISTS sg_user_favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES sg_users(id) ON DELETE CASCADE,
  sandbox_id UUID NOT NULL REFERENCES sg_preview_sandboxes(id) ON DELETE CASCADE,
  template_key VARCHAR(80) NOT NULL,
  custom_label VARCHAR(120) NULL,
  brand_palette_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_sg_user_favorites_user_sandbox_tpl UNIQUE (user_id, sandbox_id, template_key)
);

CREATE INDEX IF NOT EXISTS idx_sg_user_favorites_user_created
  ON sg_user_favorites(user_id, created_at DESC);

ALTER TABLE sg_user_favorites ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE ALL ON TABLE sg_user_favorites FROM anon, authenticated';
    EXECUTE 'DROP POLICY IF EXISTS sg_deny_public_api ON sg_user_favorites';
    EXECUTE 'CREATE POLICY sg_deny_public_api ON sg_user_favorites FOR ALL TO anon, authenticated USING (false) WITH CHECK (false)';
  END IF;
END $$;
