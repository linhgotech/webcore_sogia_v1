-- =============================================================================
-- SG-Shield & Experience Platform: Prisma + Supabase PostgreSQL + pgvector DDL
-- Strict Naming Rule: 100% of tables use lowercase 'sg_' prefix in snake_case
-- =============================================================================

SET search_path TO public, extensions;

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "vector";

-- Enums matching prisma/schema.prisma 1:1
CREATE TYPE "SgOrgType" AS ENUM ('SME', 'HEALTHCARE', 'EDUCATION', 'RETAIL', 'PORTAL', 'AGENCY_PARTNER');
CREATE TYPE "SgPlanTier" AS ENUM ('FREE_AUDIT', 'SHIELD_STARTER', 'EXPERIENCE_PRO', 'ENTERPRISE_EDGE');
CREATE TYPE "SgUserRole" AS ENUM ('SUPER_ADMIN', 'AGENCY_ADMIN', 'CLIENT_OWNER', 'CLIENT_IT', 'SALES_REP');
CREATE TYPE "SgIndustryVertical" AS ENUM ('HEALTHCARE', 'EDUCATION', 'RETAIL', 'CORPORATE', 'PORTAL');
CREATE TYPE "SgDiscoverySource" AS ENUM ('PASSIVE_EASM', 'INBOUND_SCAN', 'AGENCY_IMPORT');
CREATE TYPE "SgDomainStatus" AS ENUM ('DISCOVERED', 'AUDITED', 'PREVIEW_READY', 'DNS_PENDING', 'ACTIVE_PROXY', 'SUSPENDED');
CREATE TYPE "SgRiskLevel" AS ENUM ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW');
CREATE TYPE "SgFindingCategory" AS ENUM ('SSL_TLS', 'SECURITY_HEADERS', 'EXPOSED_ADMIN', 'OUTDATED_TECH', 'MIXED_CONTENT', 'PII_LEAK_RISK', 'OPEN_PORT');
CREATE TYPE "SgFindingSeverity" AS ENUM ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO');
CREATE TYPE "SgSandboxStatus" AS ENUM ('ACTIVE', 'EXPIRED', 'CONVERTED', 'REVOKED');
CREATE TYPE "SgWafMode" AS ENUM ('MONITOR', 'BLOCK');
CREATE TYPE "SgRouteMode" AS ENUM ('TRANSFORM_UI', 'PASSTHROUGH_ORIGIN', 'BLOCK_PUBLIC');
CREATE TYPE "SgWafAction" AS ENUM ('BLOCKED', 'CHALLENGED', 'LOGGED');
CREATE TYPE "SgLeadTier" AS ENUM ('HOT', 'WARM', 'COLD');
CREATE TYPE "SgPipelineStage" AS ENUM ('DISCOVERED', 'OUTREACH_SENT', 'PREVIEW_OPENED', 'AI_ENGAGED', 'HANDOVER_SALES', 'WON', 'LOST');
CREATE TYPE "SgChatChannel" AS ENUM ('PREVIEW_WIDGET', 'REPORT_WIDGET', 'ZALO_OA', 'EMAIL');
CREATE TYPE "SgSentiment" AS ENUM ('POSITIVE', 'NEUTRAL', 'SKEPTICAL', 'URGENT');
CREATE TYPE "SgDocType" AS ENUM ('PRICING', 'DNS_GUIDE', 'SECURITY_POLICY', 'SEO_GUARANTEE', 'FAQ', 'CLIENT_CATALOG');
CREATE TYPE "SgDocStatus" AS ENUM ('ACTIVE', 'ARCHIVED');
CREATE TYPE "SgSiloPillar" AS ENUM ('EDGE_PROXY_SEO', 'WAF_SECURITY', 'VIRTUAL_PATCHING', 'PHISHING_DEFENSE');
CREATE TYPE "SgBillingCycle" AS ENUM ('MONTHLY', 'ANNUAL');
CREATE TYPE "SgSubscriptionStatus" AS ENUM ('PENDING_SETUP', 'ACTIVE', 'PAST_DUE', 'CANCELLED');

CREATE TABLE IF NOT EXISTS sg_organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(200) NOT NULL,
    slug VARCHAR(120) NOT NULL UNIQUE,
    type "SgOrgType" NOT NULL DEFAULT 'SME',
    parent_agency_id UUID NULL REFERENCES sg_organizations(id) ON DELETE SET NULL,
    plan_tier "SgPlanTier" NOT NULL DEFAULT 'FREE_AUDIT',
    tax_code VARCHAR(32) NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sg_organizations_parent ON sg_organizations(parent_agency_id);

CREATE TABLE IF NOT EXISTS sg_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES sg_organizations(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    role "SgUserRole" NOT NULL DEFAULT 'CLIENT_OWNER',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    last_login_at TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sg_users_org_role ON sg_users(organization_id, role);

CREATE TABLE IF NOT EXISTS sg_target_domains (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NULL REFERENCES sg_organizations(id) ON DELETE SET NULL,
    domain VARCHAR(253) NOT NULL UNIQUE,
    canonical_origin_url VARCHAR(512) NOT NULL,
    industry_vertical "SgIndustryVertical" NOT NULL DEFAULT 'CORPORATE',
    discovery_source "SgDiscoverySource" NOT NULL DEFAULT 'PASSIVE_EASM',
    status "SgDomainStatus" NOT NULL DEFAULT 'DISCOVERED',
    dns_verified BOOLEAN NOT NULL DEFAULT FALSE,
    cname_target VARCHAR(255) NOT NULL,
    edge_hostname VARCHAR(255) NULL,
    ssl_status VARCHAR(40) NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sg_target_domains_status_vertical ON sg_target_domains(status, industry_vertical);
CREATE INDEX IF NOT EXISTS idx_sg_target_domains_org ON sg_target_domains(organization_id);

CREATE TABLE IF NOT EXISTS sg_crawl_snapshots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    target_domain_id UUID NOT NULL REFERENCES sg_target_domains(id) ON DELETE CASCADE,
    http_status INT NOT NULL,
    ip_address VARCHAR(64) NULL,
    ssl_issuer VARCHAR(255) NULL,
    ssl_expires_at TIMESTAMPTZ NULL,
    open_ports JSONB NOT NULL DEFAULT '[]'::jsonb,
    tech_stack JSONB NOT NULL DEFAULT '{}'::jsonb,
    dom_metrics JSONB NOT NULL DEFAULT '{}'::jsonb,
    cwv_baseline JSONB NOT NULL DEFAULT '{}'::jsonb,
    raw_html_hash VARCHAR(64) NOT NULL,
    screenshot_before_url VARCHAR(512) NULL,
    crawled_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sg_crawl_snapshots_domain_time ON sg_crawl_snapshots(target_domain_id, crawled_at DESC);

CREATE TABLE IF NOT EXISTS sg_security_audits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    target_domain_id UUID NOT NULL REFERENCES sg_target_domains(id) ON DELETE CASCADE,
    snapshot_id UUID NOT NULL REFERENCES sg_crawl_snapshots(id) ON DELETE CASCADE,
    public_slug VARCHAR(180) NOT NULL UNIQUE,
    security_score INT NOT NULL CHECK (security_score BETWEEN 0 AND 100),
    ux_score INT NOT NULL CHECK (ux_score BETWEEN 0 AND 100),
    seo_score INT NOT NULL CHECK (seo_score BETWEEN 0 AND 100),
    overall_risk_level "SgRiskLevel" NOT NULL,
    executive_summary TEXT NOT NULL,
    is_public_report BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sg_security_audits_domain_time ON sg_security_audits(target_domain_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sg_security_audits_risk_public ON sg_security_audits(overall_risk_level, is_public_report);

CREATE TABLE IF NOT EXISTS sg_security_findings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    audit_id UUID NOT NULL REFERENCES sg_security_audits(id) ON DELETE CASCADE,
    category "SgFindingCategory" NOT NULL,
    severity "SgFindingSeverity" NOT NULL,
    title VARCHAR(255) NOT NULL,
    evidence_snippet TEXT NOT NULL,
    business_impact TEXT NOT NULL,
    virtual_patch_available BOOLEAN NOT NULL DEFAULT TRUE,
    remediation_summary TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sg_security_findings_audit_sev ON sg_security_findings(audit_id, severity);

CREATE TABLE IF NOT EXISTS sg_ui_audit_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    audit_id UUID NOT NULL UNIQUE REFERENCES sg_security_audits(id) ON DELETE CASCADE,
    mobile_readiness_score INT NOT NULL CHECK (mobile_readiness_score BETWEEN 0 AND 100),
    accessibility_score INT NOT NULL CHECK (accessibility_score BETWEEN 0 AND 100),
    conversion_friction_points JSONB NOT NULL DEFAULT '[]'::jsonb,
    recommended_template_id VARCHAR(80) NOT NULL,
    ai_redesign_rationale TEXT NOT NULL,
    estimated_conversion_lift DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sg_preview_sandboxes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    target_domain_id UUID NOT NULL REFERENCES sg_target_domains(id) ON DELETE CASCADE,
    audit_id UUID NOT NULL REFERENCES sg_security_audits(id) ON DELETE CASCADE,
    access_token_hash VARCHAR(64) NOT NULL UNIQUE,
    preview_slug VARCHAR(180) NOT NULL UNIQUE,
    template_key VARCHAR(80) NOT NULL,
    theme_tokens JSONB NOT NULL DEFAULT '{}'::jsonb,
    transformed_html_cache_key VARCHAR(255) NOT NULL,
    disable_mutations BOOLEAN NOT NULL DEFAULT TRUE,
    expires_at TIMESTAMPTZ NOT NULL,
    view_count INT NOT NULL DEFAULT 0,
    last_viewed_at TIMESTAMPTZ NULL,
    status "SgSandboxStatus" NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sg_preview_sandboxes_status_exp ON sg_preview_sandboxes(status, expires_at);

CREATE TABLE IF NOT EXISTS sg_proxy_configs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    target_domain_id UUID NOT NULL UNIQUE REFERENCES sg_target_domains(id) ON DELETE CASCADE,
    origin_host VARCHAR(255) NOT NULL,
    origin_port INT NOT NULL DEFAULT 443,
    origin_protocol VARCHAR(10) NOT NULL DEFAULT 'https',
    preserve_host_header BOOLEAN NOT NULL DEFAULT TRUE,
    waf_mode "SgWafMode" NOT NULL DEFAULT 'BLOCK',
    waf_paranoia_level INT NOT NULL DEFAULT 2,
    rate_limit_rpm INT NOT NULL DEFAULT 120,
    cache_ttl_seconds INT NOT NULL DEFAULT 300,
    anti_phishing_badge BOOLEAN NOT NULL DEFAULT TRUE,
    is_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sg_proxy_configs_enabled ON sg_proxy_configs(is_enabled);

CREATE TABLE IF NOT EXISTS sg_proxy_routes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    proxy_config_id UUID NOT NULL REFERENCES sg_proxy_configs(id) ON DELETE CASCADE,
    path_pattern VARCHAR(255) NOT NULL,
    route_mode "SgRouteMode" NOT NULL DEFAULT 'TRANSFORM_UI',
    preserve_query_string BOOLEAN NOT NULL DEFAULT TRUE,
    cache_bypass BOOLEAN NOT NULL DEFAULT FALSE,
    priority INT NOT NULL DEFAULT 100,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sg_proxy_routes_cfg_prio ON sg_proxy_routes(proxy_config_id, priority);

CREATE TABLE IF NOT EXISTS sg_dom_transform_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    proxy_config_id UUID NOT NULL REFERENCES sg_proxy_configs(id) ON DELETE CASCADE,
    rule_name VARCHAR(120) NOT NULL,
    target_path_regex VARCHAR(255) NOT NULL,
    extraction_selectors JSONB NOT NULL,
    injection_template_key VARCHAR(80) NOT NULL,
    custom_css TEXT NULL,
    strip_scripts_regex VARCHAR(500) NULL,
    inject_schema_jsonld BOOLEAN NOT NULL DEFAULT TRUE,
    version INT NOT NULL DEFAULT 1,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sg_dom_transform_rules_cfg_active ON sg_dom_transform_rules(proxy_config_id, is_active);

CREATE TABLE IF NOT EXISTS sg_waf_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    target_domain_id UUID NOT NULL REFERENCES sg_target_domains(id) ON DELETE CASCADE,
    client_ip_hash VARCHAR(64) NOT NULL,
    request_method VARCHAR(10) NOT NULL,
    request_path VARCHAR(1024) NOT NULL,
    rule_id VARCHAR(64) NOT NULL,
    action_taken "SgWafAction" NOT NULL,
    risk_score INT NOT NULL,
    user_agent VARCHAR(512) NULL,
    country_code VARCHAR(8) NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sg_waf_logs_domain_time ON sg_waf_logs(target_domain_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sg_waf_logs_rule_action ON sg_waf_logs(rule_id, action_taken);

CREATE TABLE IF NOT EXISTS sg_leads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    target_domain_id UUID NOT NULL REFERENCES sg_target_domains(id) ON DELETE CASCADE,
    audit_id UUID NOT NULL REFERENCES sg_security_audits(id) ON DELETE CASCADE,
    sandbox_id UUID NULL REFERENCES sg_preview_sandboxes(id) ON DELETE SET NULL,
    contact_name VARCHAR(150) NULL,
    contact_email VARCHAR(255) NULL,
    contact_phone VARCHAR(32) NULL,
    company_name VARCHAR(200) NULL,
    lead_score INT NOT NULL DEFAULT 0 CHECK (lead_score BETWEEN 0 AND 100),
    lead_tier "SgLeadTier" NOT NULL DEFAULT 'COLD',
    scoring_signals JSONB NOT NULL DEFAULT '{}'::jsonb,
    pipeline_stage "SgPipelineStage" NOT NULL DEFAULT 'DISCOVERED',
    assigned_sales_user_id UUID NULL REFERENCES sg_users(id) ON DELETE SET NULL,
    handover_triggered_at TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sg_leads_tier_stage ON sg_leads(lead_tier, pipeline_stage);
CREATE INDEX IF NOT EXISTS idx_sg_leads_domain ON sg_leads(target_domain_id);

CREATE TABLE IF NOT EXISTS sg_chat_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lead_id UUID NOT NULL REFERENCES sg_leads(id) ON DELETE CASCADE,
    sandbox_id UUID NULL REFERENCES sg_preview_sandboxes(id) ON DELETE SET NULL,
    channel "SgChatChannel" NOT NULL DEFAULT 'PREVIEW_WIDGET',
    intent_summary VARCHAR(255) NULL,
    sentiment "SgSentiment" NOT NULL DEFAULT 'NEUTRAL',
    handover_requested BOOLEAN NOT NULL DEFAULT FALSE,
    messages JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sg_chat_sessions_lead_time ON sg_chat_sessions(lead_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS sg_knowledge_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NULL REFERENCES sg_organizations(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    doc_type "SgDocType" NOT NULL,
    source_url VARCHAR(512) NULL,
    checksum_sha256 VARCHAR(64) NOT NULL,
    status "SgDocStatus" NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sg_knowledge_docs_type_status ON sg_knowledge_documents(doc_type, status, organization_id);

CREATE TABLE IF NOT EXISTS sg_knowledge_chunks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES sg_knowledge_documents(id) ON DELETE CASCADE,
    chunk_index INT NOT NULL,
    content TEXT NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    embedding vector(1536) NOT NULL,
    token_count INT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (document_id, chunk_index)
);
CREATE INDEX IF NOT EXISTS idx_sg_knowledge_chunks_hnsw ON sg_knowledge_chunks USING hnsw (embedding vector_cosine_ops);
CREATE INDEX IF NOT EXISTS idx_sg_knowledge_chunks_meta_gin ON sg_knowledge_chunks USING gin (metadata);

CREATE TABLE IF NOT EXISTS sg_seo_contents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug VARCHAR(200) NOT NULL UNIQUE,
    silo_pillar "SgSiloPillar" NOT NULL,
    title VARCHAR(255) NOT NULL,
    meta_description VARCHAR(320) NOT NULL,
    canonical_url VARCHAR(512) NOT NULL,
    schema_jsonld JSONB NOT NULL,
    body_mdx TEXT NOT NULL,
    author_expert_name VARCHAR(120) NOT NULL,
    author_credentials VARCHAR(255) NOT NULL,
    internal_links JSONB NOT NULL DEFAULT '[]'::jsonb,
    published_at TIMESTAMPTZ NULL,
    is_published BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sg_seo_contents_silo_pub ON sg_seo_contents(silo_pillar, is_published);

CREATE TABLE IF NOT EXISTS sg_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES sg_organizations(id) ON DELETE CASCADE,
    target_domain_id UUID NOT NULL REFERENCES sg_target_domains(id) ON DELETE CASCADE,
    plan_tier "SgPlanTier" NOT NULL,
    setup_fee_vnd BIGINT NOT NULL,
    monthly_arr_vnd BIGINT NOT NULL,
    billing_cycle "SgBillingCycle" NOT NULL DEFAULT 'ANNUAL',
    upsell_addons JSONB NOT NULL DEFAULT '[]'::jsonb,
    status "SgSubscriptionStatus" NOT NULL DEFAULT 'PENDING_SETUP',
    current_period_end TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sg_subscriptions_org_status ON sg_subscriptions(organization_id, status);
