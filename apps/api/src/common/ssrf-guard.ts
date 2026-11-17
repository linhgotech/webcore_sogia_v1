import { lookup } from 'node:dns/promises';
import net from 'node:net';

const PRIVATE_IPV4_CIDRS: Array<{ prefix: number; mask: number }> = [
  { prefix: ipToInt('0.0.0.0'), mask: 0xff000000 },       // 0.0.0.0/8
  { prefix: ipToInt('10.0.0.0'), mask: 0xff000000 },      // 10.0.0.0/8
  { prefix: ipToInt('100.64.0.0'), mask: 0xffc00000 },    // 100.64.0.0/10 CGNAT
  { prefix: ipToInt('127.0.0.0'), mask: 0xff000000 },     // 127.0.0.0/8 Loopback
  { prefix: ipToInt('169.254.0.0'), mask: 0xffff0000 },   // 169.254.0.0/16 Link-local & Cloud Metadata
  { prefix: ipToInt('172.16.0.0'), mask: 0xfff00000 },    // 172.16.0.0/12
  { prefix: ipToInt('192.0.0.0'), mask: 0xffffff00 },     // 192.0.0.0/24
  { prefix: ipToInt('192.168.0.0'), mask: 0xffff0000 },   // 192.168.0.0/16
  { prefix: ipToInt('198.18.0.0'), mask: 0xfffe0000 },    // 198.18.0.0/15 Benchmark
  { prefix: ipToInt('224.0.0.0'), mask: 0xe0000000 },     // 224.0.0.0/4 Multicast
  { prefix: ipToInt('240.0.0.0'), mask: 0xf0000000 },     // 240.0.0.0/4 Reserved
];

function ipToInt(ip: string): number {
  return ip
    .split('.')
    .reduce((acc, octet) => ((acc << 8) | Number(octet)) >>> 0, 0);
}

export function isPrivateOrReservedIp(ip: string): boolean {
  const version = net.isIP(ip);
  if (version === 4) {
    const val = ipToInt(ip);
    return PRIVATE_IPV4_CIDRS.some(({ prefix, mask }) => (val & mask) >>> 0 === prefix);
  }
  if (version === 6) {
    const normalized = ip.toLowerCase();
    if (
      normalized === '::1' ||
      normalized === '::' ||
      normalized.startsWith('fc') ||
      normalized.startsWith('fd') ||
      normalized.startsWith('fe80:')
    ) {
      return true;
    }
    if (normalized.startsWith('::ffff:')) {
      return isPrivateOrReservedIp(normalized.slice('::ffff:'.length));
    }
    return false;
  }
  return true;
}

export class SsrfBlockedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SsrfBlockedError';
  }
}

export async function assertSafePublicOrigin(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new SsrfBlockedError('Invalid target URL format.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new SsrfBlockedError(`Protocol "${parsed.protocol}" is forbidden.`);
  }

  const hostname = parsed.hostname.toLowerCase();
  if (
    hostname === 'localhost' ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname.endsWith('.localhost')
  ) {
    throw new SsrfBlockedError(`Internal hostname "${hostname}" is forbidden.`);
  }

  if (net.isIP(hostname) !== 0) {
    if (isPrivateOrReservedIp(hostname)) {
      throw new SsrfBlockedError(`Direct private IP "${hostname}" is forbidden.`);
    }
    return parsed;
  }

  const records = await lookup(hostname, { all: true, verbatim: true });
  if (records.length === 0) {
    throw new SsrfBlockedError(`DNS lookup returned no records for "${hostname}".`);
  }

  for (const record of records) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new SsrfBlockedError(
        `Resolved IP "${record.address}" for "${hostname}" is in a restricted private/metadata range.`
      );
    }
  }

  return parsed;
}
