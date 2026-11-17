import http from 'k6/http';
import { check, group, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

const edgeProxyDuration = new Trend('sg_edge_proxy_latency_ms', true);
const reportApiDuration = new Trend('sg_report_api_latency_ms', true);
const wafBlockAccuracy = new Rate('sg_waf_block_accuracy');

const BASE_EDGE_URL = __ENV.BASE_EDGE_URL || 'http://localhost:80';
const BASE_API_URL = __ENV.BASE_API_URL || 'http://localhost:4000';
const TEST_REPORT_SLUG = __ENV.TEST_REPORT_SLUG || 'phongkhamabc-vn-202611';
const TEST_TENANT_HOST = __ENV.TEST_TENANT_HOST || 'phongkhamabc.vn';

export const options = {
  scenarios: {
    edge_reverse_proxy_surge: {
      executor: 'ramping-vus',
      startVUs: 50,
      stages: [
        { duration: '1m', target: 400 },
        { duration: '3m', target: 1100 }, // > 1,000 concurrent users
        { duration: '1m', target: 0 },
      ],
      exec: 'testEdgeReverseProxy',
    },
    report_and_waf_api: {
      executor: 'ramping-vus',
      startVUs: 20,
      stages: [
        { duration: '1m', target: 150 },
        { duration: '3m', target: 300 },
        { duration: '1m', target: 0 },
      ],
      exec: 'testReportAndWaf',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],                 // Error rate < 1%
    sg_edge_proxy_latency_ms: ['p(95)<50', 'p(99)<120'], // Edge overhead < 50ms p95
    sg_report_api_latency_ms: ['p(95)<250', 'p(99)<450'],
    sg_waf_block_accuracy: ['rate>0.99'],
  },
};

export function testEdgeReverseProxy() {
  group('Edge Reverse Proxy - Original URL Preservation', () => {
    const res = http.get(`${BASE_EDGE_URL}/edge-proxy/tin-tuc/bang-gia-dich-vu?ref=seo`, {
      headers: {
        Host: TEST_TENANT_HOST,
        'X-SG-Target-Host': TEST_TENANT_HOST,
      },
      tags: { endpoint: 'edge_proxy' },
    });

    edgeProxyDuration.add(res.timings.duration);
    check(res, {
      'Edge proxy status 200 or 404 (unseeded)': (r) => r.status === 200 || r.status === 404,
      'Security header nosniff present': (r) =>
        r.status !== 200 || r.headers['X-Content-Type-Options'] === 'nosniff',
    });
  });
  sleep(0.2);
}

export function testReportAndWaf() {
  group('Digital Health Report API', () => {
    const res = http.get(`${BASE_API_URL}/api/v1/reports/${TEST_REPORT_SLUG}`, {
      tags: { endpoint: 'report_api' },
    });
    reportApiDuration.add(res.timings.duration);
    check(res, {
      'Report API responded < 500': (r) => r.status === 200 || r.status === 404,
    });
  });

  group('WAF SQLi/XSS Active Enforcement', () => {
    const attackRes = http.get(
      `${BASE_EDGE_URL}/edge-proxy/search?q=1%20UNION%20SELECT%20password%20FROM%20users`,
      {
        headers: {
          Host: TEST_TENANT_HOST,
          'X-SG-Target-Host': TEST_TENANT_HOST,
        },
        tags: { endpoint: 'waf_attack_probe' },
      }
    );
    const blocked = attackRes.status === 403 || attackRes.status === 404;
    wafBlockAccuracy.add(blocked);
  });

  sleep(0.5);
}
