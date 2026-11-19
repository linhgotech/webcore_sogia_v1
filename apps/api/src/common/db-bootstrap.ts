import type { PrismaClient } from '@prisma/client';

/**
 * Ensures additive tables (plus Supabase RLS policies) exist idempotently
 * even on Render Free tier without a preDeployCommand hook.
 */
export async function ensureExtendedSgTables(prisma: PrismaClient): Promise<void> {
  const statements = [
    `DO $$
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'SgTemplateStatus') THEN
        CREATE TYPE "SgTemplateStatus" AS ENUM ('DRAFT', 'APPROVED', 'PUBLISHED');
      END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'SgSyncProjectStatus') THEN
        CREATE TYPE "SgSyncProjectStatus" AS ENUM ('SYNCED', 'SENT', 'ACTIVE');
      END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'SgSyncRequestStatus') THEN
        CREATE TYPE "SgSyncRequestStatus" AS ENUM ('PENDING', 'SCANNING', 'COMPLETED');
      END IF;
    END $$`,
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
    `CREATE TABLE IF NOT EXISTS sg_ui_templates (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      code VARCHAR(40) NOT NULL UNIQUE,
      name VARCHAR(120) NOT NULL,
      story_title VARCHAR(120) NOT NULL,
      description TEXT NOT NULL,
      industry_category "SgIndustryVertical" NOT NULL DEFAULT 'CORPORATE',
      layout_mode VARCHAR(40) NOT NULL DEFAULT 'classic-split',
      preview_thumbnail VARCHAR(512) NULL,
      component_schema JSONB NOT NULL DEFAULT '{}'::jsonb,
      tier VARCHAR(32) NOT NULL DEFAULT 'FREE',
      status "SgTemplateStatus" NOT NULL DEFAULT 'DRAFT',
      created_by_agent VARCHAR(80) NOT NULL DEFAULT 'UI_UX_FRONTEND_AGENT',
      published_at TIMESTAMPTZ NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `CREATE INDEX IF NOT EXISTS idx_sg_ui_templates_status_industry ON sg_ui_templates(status, industry_category)`,
    `CREATE TABLE IF NOT EXISTS sg_crawled_assets (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      target_domain_id UUID NULL REFERENCES sg_target_domains(id) ON DELETE SET NULL,
      domain VARCHAR(253) NOT NULL,
      origin_url VARCHAR(512) NOT NULL,
      brand_name VARCHAR(160) NOT NULL,
      logo_url VARCHAR(512) NULL,
      favicon_url VARCHAR(512) NULL,
      brand_palette JSONB NOT NULL DEFAULT '{}'::jsonb,
      hero_data JSONB NOT NULL DEFAULT '{}'::jsonb,
      raw_menus JSONB NOT NULL DEFAULT '[]'::jsonb,
      raw_products_services JSONB NOT NULL DEFAULT '[]'::jsonb,
      raw_articles JSONB NOT NULL DEFAULT '[]'::jsonb,
      raw_highlights JSONB NOT NULL DEFAULT '[]'::jsonb,
      contact_info JSONB NOT NULL DEFAULT '{}'::jsonb,
      url_mapping_table JSONB NOT NULL DEFAULT '[]'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `CREATE INDEX IF NOT EXISTS idx_sg_crawled_assets_domain_created ON sg_crawled_assets(domain, created_at DESC)`,
    `CREATE TABLE IF NOT EXISTS sg_url_mappings (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      crawled_asset_id UUID NOT NULL REFERENCES sg_crawled_assets(id) ON DELETE CASCADE,
      domain VARCHAR(253) NOT NULL,
      original_href VARCHAR(1000) NOT NULL,
      canonical_url VARCHAR(1000) NOT NULL,
      link_type VARCHAR(32) NOT NULL DEFAULT 'INTERNAL',
      link_label VARCHAR(200) NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `CREATE INDEX IF NOT EXISTS idx_sg_url_mappings_asset_type ON sg_url_mappings(crawled_asset_id, link_type)`,
    `CREATE INDEX IF NOT EXISTS idx_sg_url_mappings_domain ON sg_url_mappings(domain)`,
    `CREATE TABLE IF NOT EXISTS sg_sync_projects (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      unique_code VARCHAR(32) NOT NULL UNIQUE,
      target_domain VARCHAR(253) NOT NULL,
      target_domain_id UUID NULL REFERENCES sg_target_domains(id) ON DELETE SET NULL,
      template_id UUID NOT NULL REFERENCES sg_ui_templates(id) ON DELETE RESTRICT,
      crawled_asset_id UUID NOT NULL REFERENCES sg_crawled_assets(id) ON DELETE CASCADE,
      security_report_id UUID NULL REFERENCES sg_security_audits(id) ON DELETE SET NULL,
      preview_url VARCHAR(512) NOT NULL,
      status "SgSyncProjectStatus" NOT NULL DEFAULT 'SYNCED',
      view_count INT NOT NULL DEFAULT 0,
      last_viewed_at TIMESTAMPTZ NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `CREATE INDEX IF NOT EXISTS idx_sg_sync_projects_status_created ON sg_sync_projects(status, created_at DESC)`,
    `CREATE INDEX IF NOT EXISTS idx_sg_sync_projects_domain ON sg_sync_projects(target_domain)`,
    `CREATE TABLE IF NOT EXISTS sg_sync_requests (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES sg_users(id) ON DELETE CASCADE,
      customer_domain VARCHAR(253) NOT NULL,
      selected_template_id UUID NOT NULL REFERENCES sg_ui_templates(id) ON DELETE RESTRICT,
      customer_phone VARCHAR(32) NULL,
      note TEXT NULL,
      request_status "SgSyncRequestStatus" NOT NULL DEFAULT 'PENDING',
      sync_project_id UUID NULL REFERENCES sg_sync_projects(id) ON DELETE SET NULL,
      scan_error TEXT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `CREATE INDEX IF NOT EXISTS idx_sg_sync_requests_status_created ON sg_sync_requests(request_status, created_at DESC)`,
    `CREATE INDEX IF NOT EXISTS idx_sg_sync_requests_user_created ON sg_sync_requests(user_id, created_at DESC)`,
  ];

  const rlsTables = [
    'sg_crawled_pages',
    'sg_prospect_fishpond',
    'sg_user_favorites',
    'sg_ui_templates',
    'sg_crawled_assets',
    'sg_url_mappings',
    'sg_sync_projects',
    'sg_sync_requests',
  ];

  for (const sql of statements) {
    await prisma.$executeRawUnsafe(sql);
  }

  for (const tbl of rlsTables) {
    await prisma.$executeRawUnsafe(`ALTER TABLE ${tbl} ENABLE ROW LEVEL SECURITY`);
  }

  for (const tbl of rlsTables) {
    const policies = [
      `REVOKE ALL ON TABLE ${tbl} FROM anon, authenticated`,
      `DROP POLICY IF EXISTS sg_deny_public_api ON ${tbl}`,
      `CREATE POLICY sg_deny_public_api ON ${tbl} FOR ALL TO anon, authenticated USING (false) WITH CHECK (false)`,
    ];
    for (const sql of policies) {
      try {
        await prisma.$executeRawUnsafe(sql);
      } catch {
        // Safe fallback on local Docker Postgres where Supabase anon/authenticated roles may not exist
      }
    }
  }
}
