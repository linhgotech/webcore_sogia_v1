import type { PrismaClient } from '@prisma/client';

/**
 * Ensures additive tables sg_crawled_pages and sg_prospect_fishpond (plus RLS)
 * exist on Supabase even on free Render instances without a preDeployCommand hook.
 */
export async function ensureExtendedSgTables(prisma: PrismaClient): Promise<void> {
  const statements = [
    `CREATE TABLE IF NOT EXISTS sg_crawled_pages (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      audit_id UUID NOT NULL REFERENCES sg_security_audits(id) ON DELETE CASCADE,
      target_domain_id UUID NOT NULL REFERENCES sg_target_domains(id) ON DELETE CASCADE,
      url VARCHAR(1024) NOT NULL,
      path VARCHAR(512) NOT NULL,
      page_type VARCHAR(32) NOT NULL DEFAULT 'OTHER',
      http_status INT NOT NULL,
      ttfb_ms INT NOT NULL,
      title VARCHAR(512) NULL,
      meta_description TEXT NULL,
      canonical_url VARCHAR(512) NULL,
      h1_text TEXT NULL,
      has_viewport BOOLEAN NOT NULL DEFAULT FALSE,
      word_count INT NOT NULL DEFAULT 0,
      img_total INT NOT NULL DEFAULT 0,
      img_missing_alt INT NOT NULL DEFAULT 0,
      mixed_content_count INT NOT NULL DEFAULT 0,
      form_count INT NOT NULL DEFAULT 0,
      security_headers_score INT NOT NULL DEFAULT 0,
      ux_score INT NOT NULL DEFAULT 0,
      seo_score INT NOT NULL DEFAULT 0,
      issues JSONB NOT NULL DEFAULT '[]'::jsonb,
      structured_content JSONB NOT NULL DEFAULT '{}'::jsonb,
      crawled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (audit_id, path)
    )`,
    `CREATE INDEX IF NOT EXISTS idx_sg_crawled_pages_domain_time ON sg_crawled_pages(target_domain_id, crawled_at DESC)`,
    `CREATE TABLE IF NOT EXISTS sg_prospect_fishpond (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      domain VARCHAR(253) NOT NULL UNIQUE,
      industry_vertical "SgIndustryVertical" NOT NULL DEFAULT 'CORPORATE',
      discovery_source VARCHAR(32) NOT NULL DEFAULT 'AI_SUGGESTED',
      discovered_from_domain VARCHAR(253) NULL,
      detected_signals JSONB NOT NULL DEFAULT '{}'::jsonb,
      opportunity_score INT NOT NULL DEFAULT 50,
      status VARCHAR(32) NOT NULL DEFAULT 'SUGGESTED',
      audit_slug VARCHAR(180) NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `CREATE INDEX IF NOT EXISTS idx_sg_fishpond_status_score ON sg_prospect_fishpond(status, opportunity_score DESC)`,
    `CREATE INDEX IF NOT EXISTS idx_sg_fishpond_vertical ON sg_prospect_fishpond(industry_vertical)`,
    `CREATE TABLE IF NOT EXISTS sg_user_favorites (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES sg_users(id) ON DELETE CASCADE,
      sandbox_id UUID NOT NULL REFERENCES sg_preview_sandboxes(id) ON DELETE CASCADE,
      template_key VARCHAR(80) NOT NULL,
      custom_label VARCHAR(120) NULL,
      brand_palette_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      CONSTRAINT uq_sg_user_favorites_user_sandbox_tpl UNIQUE (user_id, sandbox_id, template_key)
    )`,
    `CREATE INDEX IF NOT EXISTS idx_sg_user_favorites_user_created ON sg_user_favorites(user_id, created_at DESC)`,
    `ALTER TABLE sg_crawled_pages ENABLE ROW LEVEL SECURITY`,
    `ALTER TABLE sg_prospect_fishpond ENABLE ROW LEVEL SECURITY`,
    `ALTER TABLE sg_user_favorites ENABLE ROW LEVEL SECURITY`,
  ];

  for (const sql of statements) {
    await prisma.$executeRawUnsafe(sql);
  }

  // Harden PostgREST policies idempotently (ignore if anon/authenticated roles differ in local Postgres)
  const securityStatements = [
    `REVOKE ALL ON TABLE sg_crawled_pages, sg_prospect_fishpond, sg_user_favorites FROM anon, authenticated`,
    `DROP POLICY IF EXISTS sg_deny_public_api ON sg_crawled_pages`,
    `CREATE POLICY sg_deny_public_api ON sg_crawled_pages FOR ALL TO anon, authenticated USING (false) WITH CHECK (false)`,
    `DROP POLICY IF EXISTS sg_deny_public_api ON sg_prospect_fishpond`,
    `CREATE POLICY sg_deny_public_api ON sg_prospect_fishpond FOR ALL TO anon, authenticated USING (false) WITH CHECK (false)`,
    `DROP POLICY IF EXISTS sg_deny_public_api ON sg_user_favorites`,
    `CREATE POLICY sg_deny_public_api ON sg_user_favorites FOR ALL TO anon, authenticated USING (false) WITH CHECK (false)`,
  ];

  for (const sql of securityStatements) {
    try {
      await prisma.$executeRawUnsafe(sql);
    } catch {
      // Safe fallback on local Docker Postgres where Supabase anon/authenticated roles may not exist
    }
  }
}
