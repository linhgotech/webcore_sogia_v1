-- =============================================================================
-- Supabase Security Hardening: Row Level Security (RLS) on 100% of sg_* tables
-- Prevents unauthorized PostgREST (anon / authenticated) access from browser
-- Only Backend API (service_role / postgres via Render) has access.
-- =============================================================================

ALTER TABLE sg_organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE sg_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE sg_target_domains ENABLE ROW LEVEL SECURITY;
ALTER TABLE sg_crawl_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE sg_security_audits ENABLE ROW LEVEL SECURITY;
ALTER TABLE sg_security_findings ENABLE ROW LEVEL SECURITY;
ALTER TABLE sg_ui_audit_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE sg_preview_sandboxes ENABLE ROW LEVEL SECURITY;
ALTER TABLE sg_proxy_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE sg_proxy_routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE sg_dom_transform_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE sg_waf_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE sg_leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE sg_chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE sg_knowledge_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE sg_knowledge_chunks ENABLE ROW LEVEL SECURITY;
ALTER TABLE sg_seo_contents ENABLE ROW LEVEL SECURITY;
ALTER TABLE sg_subscriptions ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE
  sg_organizations,
  sg_users,
  sg_target_domains,
  sg_crawl_snapshots,
  sg_security_audits,
  sg_security_findings,
  sg_ui_audit_reports,
  sg_preview_sandboxes,
  sg_proxy_configs,
  sg_proxy_routes,
  sg_dom_transform_rules,
  sg_waf_logs,
  sg_leads,
  sg_chat_sessions,
  sg_knowledge_documents,
  sg_knowledge_chunks,
  sg_seo_contents,
  sg_subscriptions
FROM anon, authenticated;

DO $$
DECLARE
  tbl TEXT;
  sg_tables TEXT[] := ARRAY[
    'sg_organizations', 'sg_users', 'sg_target_domains', 'sg_crawl_snapshots',
    'sg_security_audits', 'sg_security_findings', 'sg_ui_audit_reports',
    'sg_preview_sandboxes', 'sg_proxy_configs', 'sg_proxy_routes',
    'sg_dom_transform_rules', 'sg_waf_logs', 'sg_leads', 'sg_chat_sessions',
    'sg_knowledge_documents', 'sg_knowledge_chunks', 'sg_seo_contents', 'sg_subscriptions'
  ];
BEGIN
  FOREACH tbl IN ARRAY sg_tables LOOP
    EXECUTE format('DROP POLICY IF EXISTS sg_deny_public_api ON %I;', tbl);
    EXECUTE format('CREATE POLICY sg_deny_public_api ON %I FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);', tbl);
  END LOOP;
END $$;
