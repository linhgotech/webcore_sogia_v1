-- SO GIA Curated Template Library + Deterministic Content Mapping ETL Tables (100% sg_ + Supabase RLS)

DO $$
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
END $$;

CREATE TABLE IF NOT EXISTS sg_ui_templates (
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
);
CREATE INDEX IF NOT EXISTS idx_sg_ui_templates_status_industry ON sg_ui_templates(status, industry_category);

CREATE TABLE IF NOT EXISTS sg_crawled_assets (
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
);
CREATE INDEX IF NOT EXISTS idx_sg_crawled_assets_domain_created ON sg_crawled_assets(domain, created_at DESC);

CREATE TABLE IF NOT EXISTS sg_url_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  crawled_asset_id UUID NOT NULL REFERENCES sg_crawled_assets(id) ON DELETE CASCADE,
  domain VARCHAR(253) NOT NULL,
  original_href VARCHAR(1000) NOT NULL,
  canonical_url VARCHAR(1000) NOT NULL,
  link_type VARCHAR(32) NOT NULL DEFAULT 'INTERNAL',
  link_label VARCHAR(200) NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sg_url_mappings_asset_type ON sg_url_mappings(crawled_asset_id, link_type);
CREATE INDEX IF NOT EXISTS idx_sg_url_mappings_domain ON sg_url_mappings(domain);

CREATE TABLE IF NOT EXISTS sg_sync_projects (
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
);
CREATE INDEX IF NOT EXISTS idx_sg_sync_projects_status_created ON sg_sync_projects(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sg_sync_projects_domain ON sg_sync_projects(target_domain);

CREATE TABLE IF NOT EXISTS sg_sync_requests (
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
);
CREATE INDEX IF NOT EXISTS idx_sg_sync_requests_status_created ON sg_sync_requests(request_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sg_sync_requests_user_created ON sg_sync_requests(user_id, created_at DESC);

ALTER TABLE sg_ui_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE sg_crawled_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE sg_url_mappings ENABLE ROW LEVEL SECURITY;
ALTER TABLE sg_sync_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE sg_sync_requests ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    FOREACH tbl IN ARRAY ARRAY[
      'sg_ui_templates',
      'sg_crawled_assets',
      'sg_url_mappings',
      'sg_sync_projects',
      'sg_sync_requests'
    ]
    LOOP
      EXECUTE format('REVOKE ALL ON TABLE %I FROM anon, authenticated', tbl);
      EXECUTE format('DROP POLICY IF EXISTS sg_deny_public_api ON %I', tbl);
      EXECUTE format('CREATE POLICY sg_deny_public_api ON %I FOR ALL TO anon, authenticated USING (false) WITH CHECK (false)', tbl);
    END LOOP;
  END IF;
END $$;
