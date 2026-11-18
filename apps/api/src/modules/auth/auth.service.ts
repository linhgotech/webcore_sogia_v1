import crypto from 'node:crypto';
import type { PrismaClient, SgUserRole } from '@prisma/client';
import { buildPaginationMeta, type AllowedPageSize } from '../../common/pagination';
import type {
  AddFavoriteInput,
  BootstrapRootInput,
  LoginEmailInput,
  RegisterEmailInput,
} from '../../common/validation';

export interface AuthTokenPayload {
  sub: string;
  email: string;
  fullName: string;
  role: SgUserRole;
  orgId: string;
  iat: number;
  exp: number;
}

export interface SafeUserView {
  id: string;
  email: string;
  fullName: string;
  role: SgUserRole;
  isAdmin: boolean;
  organizationId: string;
  boundDomains: string[];
}

export class AuthError extends Error {
  constructor(
    public readonly code: string,
    public readonly statusCode: number,
    message: string
  ) {
    super(message);
  }
}

export function isAdminRole(role?: string | null): boolean {
  return role === 'SUPER_ADMIN' || role === 'AGENCY_ADMIN';
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }
  const [, salt, hexExpected] = parts;
  if (!salt || !hexExpected) return false;
  const expectedBuf = Buffer.from(hexExpected, 'hex');
  const actualBuf = crypto.scryptSync(password, salt, 64);
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

function resolveSigningSecret(): string {
  const configured = process.env.AUTH_JWT_SECRET ?? process.env.ADMIN_JWT_SECRET;
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (process.env.DATABASE_URL) {
    return crypto
      .createHmac('sha256', 'sg-sogia-derived-secret-v1')
      .update(process.env.DATABASE_URL)
      .digest('hex');
  }
  return crypto.createHash('sha256').update(`sogia-dev-${process.cwd()}`).digest('hex');
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}

function base64UrlDecode(input: string): string {
  const normalized = input.replaceAll('-', '+').replaceAll('_', '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  return Buffer.from(normalized + '='.repeat(padLen), 'base64').toString('utf8');
}

export function signAuthJwt(
  claims: Omit<AuthTokenPayload, 'iat' | 'exp'>,
  ttlSeconds = 60 * 60 * 24 * 7,
  secretOverride?: string
): string {
  const secret = secretOverride ?? resolveSigningSecret();
  const now = Math.floor(Date.now() / 1000);
  const payload: AuthTokenPayload = {
    ...claims,
    iat: now,
    exp: now + ttlSeconds,
  };
  const headerB64 = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadB64 = base64UrlEncode(JSON.stringify(payload));
  const data = `${headerB64}.${payloadB64}`;
  const sigB64 = base64UrlEncode(crypto.createHmac('sha256', secret).update(data).digest());
  return `${data}.${sigB64}`;
}

export function verifyAuthJwt(token: string, secretOverride?: string): AuthTokenPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [headerB64, payloadB64, sigB64] = parts;
    if (!headerB64 || !payloadB64 || !sigB64) return null;

    const secret = secretOverride ?? resolveSigningSecret();
    const expectedSig = base64UrlEncode(
      crypto.createHmac('sha256', secret).update(`${headerB64}.${payloadB64}`).digest()
    );
    const sigBuf = Buffer.from(sigB64);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }

    const payload = JSON.parse(base64UrlDecode(payloadB64)) as AuthTokenPayload;
    if (!payload.sub || !payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export class AuthService {
  constructor(private readonly prisma: PrismaClient) {}

  async getAuthStatus(): Promise<{ rootInitialized: boolean }> {
    const rootCount = await this.prisma.sgUser.count({
      where: { role: 'SUPER_ADMIN', isActive: true },
    });
    return { rootInitialized: rootCount > 0 };
  }

  async ensureRootAdminFromEnv(): Promise<void> {
    const envEmail = process.env.ROOT_ADMIN_EMAIL?.trim().toLowerCase();
    const envPassword = process.env.ROOT_ADMIN_PASSWORD?.trim();
    if (!envEmail || !envPassword || envPassword.length < 8) {
      return;
    }

    const existingRoot = await this.prisma.sgUser.count({
      where: { role: 'SUPER_ADMIN' },
    });
    if (existingRoot > 0) return;

    const existingUser = await this.prisma.sgUser.findUnique({ where: { email: envEmail } });
    if (existingUser) {
      await this.prisma.sgUser.update({
        where: { id: existingUser.id },
        data: { role: 'SUPER_ADMIN', isActive: true },
      });
      return;
    }

    const org = await this.prisma.sgOrganization.upsert({
      where: { slug: 'so-gia-root-platform' },
      create: {
        name: 'SO GIÁ Root Platform',
        slug: 'so-gia-root-platform',
        planTier: 'ENTERPRISE_EDGE',
      },
      update: {},
    });

    await this.prisma.sgUser.create({
      data: {
        organizationId: org.id,
        email: envEmail,
        passwordHash: hashPassword(envPassword),
        fullName: process.env.ROOT_ADMIN_NAME?.trim() || 'Root Admin SO GIÁ',
        role: 'SUPER_ADMIN',
        isActive: true,
      },
    });
  }

  async bootstrapRootAdmin(input: BootstrapRootInput) {
    const existingRoot = await this.prisma.sgUser.count({
      where: { role: 'SUPER_ADMIN' },
    });
    if (existingRoot > 0) {
      throw new AuthError(
        'ROOT_ALREADY_INITIALIZED',
        409,
        'Hệ thống đã có Root Admin. Vui lòng đăng nhập bằng tài khoản quản trị.'
      );
    }

    const existingEmail = await this.prisma.sgUser.findUnique({
      where: { email: input.email },
    });
    if (existingEmail) {
      throw new AuthError('EMAIL_EXISTS', 409, 'Email này đã tồn tại trong hệ thống.');
    }

    const org = await this.prisma.sgOrganization.upsert({
      where: { slug: 'so-gia-root-platform' },
      create: {
        name: 'SO GIÁ Root Platform',
        slug: 'so-gia-root-platform',
        planTier: 'ENTERPRISE_EDGE',
      },
      update: {},
    });

    const user = await this.prisma.sgUser.create({
      data: {
        organizationId: org.id,
        email: input.email,
        passwordHash: hashPassword(input.password),
        fullName: input.fullName,
        role: 'SUPER_ADMIN',
        isActive: true,
        lastLoginAt: new Date(),
      },
    });

    const safeUser = await this.buildSafeUser(user.id);
    const token = signAuthJwt({
      sub: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      orgId: user.organizationId,
    });
    return { token, user: safeUser };
  }

  async registerWithEmail(input: RegisterEmailInput) {
    const existing = await this.prisma.sgUser.findUnique({
      where: { email: input.email },
    });
    if (existing) {
      throw new AuthError(
        'EMAIL_ALREADY_REGISTERED',
        409,
        'Email này đã được đăng ký. Vui lòng chuyển sang tab Đăng nhập.'
      );
    }

    let orgId = await this.resolveOrCreateClientOrg(input.fullName, input.previewSlug, input.previewToken);

    if (!orgId) {
      const personalSlug = `client-${crypto.randomBytes(6).toString('hex')}`;
      const org = await this.prisma.sgOrganization.create({
        data: {
          name: input.fullName,
          slug: personalSlug,
          planTier: 'FREE_AUDIT',
        },
      });
      orgId = org.id;
    }

    const user = await this.prisma.sgUser.create({
      data: {
        organizationId: orgId,
        email: input.email,
        passwordHash: hashPassword(input.password),
        fullName: input.fullName,
        role: 'CLIENT_OWNER',
        isActive: true,
        lastLoginAt: new Date(),
      },
    });

    const safeUser = await this.buildSafeUser(user.id);
    const token = signAuthJwt({
      sub: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      orgId: user.organizationId,
    });
    return { token, user: safeUser };
  }

  async loginWithEmail(input: LoginEmailInput) {
    const user = await this.prisma.sgUser.findUnique({
      where: { email: input.email },
    });

    if (!user || !user.isActive || !verifyPassword(input.password, user.passwordHash)) {
      throw new AuthError(
        'INVALID_CREDENTIALS',
        401,
        'Email hoặc mật khẩu chưa chính xác.'
      );
    }

    // Bind sandbox to client's empty personal org if they logged in directly from a sandbox preview
    if (input.previewSlug && input.previewToken && !isAdminRole(user.role)) {
      await this.tryBindSandboxToUser(user.id, input.previewSlug, input.previewToken);
    }

    await this.prisma.sgUser.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const safeUser = await this.buildSafeUser(user.id);
    const token = signAuthJwt({
      sub: safeUser.id,
      email: safeUser.email,
      fullName: safeUser.fullName,
      role: safeUser.role,
      orgId: safeUser.organizationId,
    });
    return { token, user: safeUser };
  }

  async tryBindSandboxToUser(userId: string, previewSlug: string, previewToken: string) {
    const user = await this.prisma.sgUser.findUnique({ where: { id: userId } });
    if (!user || isAdminRole(user.role)) return null;

    const tokenHash = crypto.createHash('sha256').update(previewToken).digest('hex');
    const sandbox = await this.prisma.sgPreviewSandbox.findUnique({
      where: { previewSlug },
      include: { targetDomain: true },
    });
    if (!sandbox || sandbox.accessTokenHash !== tokenHash || sandbox.status !== 'ACTIVE') {
      return null;
    }

    if (!sandbox.targetDomain.organizationId) {
      await this.prisma.sgTargetDomain.update({
        where: { id: sandbox.targetDomainId },
        data: { organizationId: user.organizationId },
      });
      return sandbox.targetDomain.domain;
    }

    if (sandbox.targetDomain.organizationId === user.organizationId) {
      return sandbox.targetDomain.domain;
    }

    // Only allow attaching user to the sandbox's org if their current personal org owns zero domains
    const ownedDomainsCount = await this.prisma.sgTargetDomain.count({
      where: { organizationId: user.organizationId },
    });
    if (ownedDomainsCount === 0) {
      await this.prisma.sgUser.update({
        where: { id: user.id },
        data: { organizationId: sandbox.targetDomain.organizationId },
      });
      return sandbox.targetDomain.domain;
    }

    return null;
  }

  async getSessionUserFromAuthHeader(authHeader?: string): Promise<SafeUserView | null> {
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    const rawJwt = authHeader.slice(7).trim();
    if (!rawJwt) return null;
    const payload = verifyAuthJwt(rawJwt);
    if (!payload) return null;

    const dbUser = await this.prisma.sgUser.findUnique({ where: { id: payload.sub } });
    if (!dbUser || !dbUser.isActive) return null;
    return this.buildSafeUser(dbUser.id);
  }

  async buildSafeUser(userId: string): Promise<SafeUserView> {
    const user = await this.prisma.sgUser.findUniqueOrThrow({
      where: { id: userId },
      include: {
        organization: {
          include: {
            domains: {
              select: { domain: true },
              orderBy: { updatedAt: 'desc' },
            },
          },
        },
      },
    });

    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      isAdmin: isAdminRole(user.role),
      organizationId: user.organizationId,
      boundDomains: user.organization.domains.map((d) => d.domain),
    };
  }

  async listFavorites(params: {
    userId: string;
    sandboxSlug?: string;
    page: number;
    limit: AllowedPageSize;
  }) {
    const where: { userId: string; sandbox?: { previewSlug: string } } = {
      userId: params.userId,
    };
    if (params.sandboxSlug) {
      where.sandbox = { previewSlug: params.sandboxSlug };
    }

    const totalItems = await this.prisma.sgUserFavorite.count({ where });
    const meta = buildPaginationMeta(params.page, params.limit, totalItems);
    const skip = (meta.page - 1) * meta.limit;

    const rows = await this.prisma.sgUserFavorite.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: meta.limit,
      include: {
        sandbox: {
          select: {
            previewSlug: true,
            targetDomain: { select: { domain: true, industryVertical: true } },
          },
        },
      },
    });

    return {
      pagination: meta,
      items: rows.map((r) => ({
        id: r.id,
        sandboxSlug: r.sandbox.previewSlug,
        domain: r.sandbox.targetDomain.domain,
        industryVertical: r.sandbox.targetDomain.industryVertical,
        templateKey: r.templateKey,
        customLabel: r.customLabel,
        brandPaletteSnapshot: r.brandPaletteSnapshot,
        createdAt: r.createdAt,
      })),
    };
  }

  async addFavorite(user: SafeUserView, input: AddFavoriteInput) {
    const sandbox = await this.prisma.sgPreviewSandbox.findUnique({
      where: { previewSlug: input.sandboxSlug },
      include: { targetDomain: true },
    });
    if (!sandbox) {
      throw new AuthError('SANDBOX_NOT_FOUND', 404, 'Không tìm thấy Sandbox tương ứng.');
    }

    const tokenMatches =
      Boolean(input.previewToken) &&
      crypto.createHash('sha256').update(input.previewToken!).digest('hex') === sandbox.accessTokenHash;
    const ownsOrg = sandbox.targetDomain.organizationId === user.organizationId;

    if (!user.isAdmin && !ownsOrg && !tokenMatches) {
      throw new AuthError(
        'FORBIDDEN_SANDBOX_FAVORITE',
        403,
        'Bạn chỉ có quyền lưu giao diện ưa thích cho website của chính mình.'
      );
    }

    // Bind unclaimed domain automatically when user holds valid sandbox token
    if (!user.isAdmin && tokenMatches && !sandbox.targetDomain.organizationId) {
      await this.prisma.sgTargetDomain.update({
        where: { id: sandbox.targetDomainId },
        data: { organizationId: user.organizationId },
      });
    }

    const favorite = await this.prisma.sgUserFavorite.upsert({
      where: {
        userId_sandboxId_templateKey: {
          userId: user.id,
          sandboxId: sandbox.id,
          templateKey: input.templateKey,
        },
      },
      create: {
        userId: user.id,
        sandboxId: sandbox.id,
        templateKey: input.templateKey,
        customLabel: input.customLabel ?? null,
        brandPaletteSnapshot: sandbox.themeTokens ?? {},
      },
      update: {
        customLabel: input.customLabel ?? undefined,
        brandPaletteSnapshot: sandbox.themeTokens ?? {},
      },
    });

    return {
      id: favorite.id,
      sandboxSlug: sandbox.previewSlug,
      templateKey: favorite.templateKey,
      customLabel: favorite.customLabel,
      brandPaletteSnapshot: favorite.brandPaletteSnapshot,
      createdAt: favorite.createdAt,
    };
  }

  async removeFavorite(userId: string, favoriteId: string) {
    const existing = await this.prisma.sgUserFavorite.findUnique({
      where: { id: favoriteId },
    });
    if (!existing || existing.userId !== userId) {
      throw new AuthError('FAVORITE_NOT_FOUND', 404, 'Không tìm thấy giao diện đã lưu.');
    }
    await this.prisma.sgUserFavorite.delete({ where: { id: favoriteId } });
    return { deleted: true, id: favoriteId };
  }

  private async resolveOrCreateClientOrg(
    fullName: string,
    previewSlug?: string,
    previewToken?: string
  ): Promise<string | null> {
    if (!previewSlug || !previewToken) return null;
    const tokenHash = crypto.createHash('sha256').update(previewToken).digest('hex');
    const sandbox = await this.prisma.sgPreviewSandbox.findUnique({
      where: { previewSlug },
      include: { targetDomain: true },
    });
    if (!sandbox || sandbox.accessTokenHash !== tokenHash || sandbox.status !== 'ACTIVE') {
      return null;
    }

    if (sandbox.targetDomain.organizationId) {
      return sandbox.targetDomain.organizationId;
    }

    const cleanSlug = sandbox.targetDomain.domain.replaceAll(/[^a-z0-9]+/gi, '-').toLowerCase();
    const org = await this.prisma.sgOrganization.create({
      data: {
        name: fullName || sandbox.targetDomain.domain,
        slug: `${cleanSlug}-${crypto.randomBytes(3).toString('hex')}`,
        planTier: 'FREE_AUDIT',
      },
    });
    await this.prisma.sgTargetDomain.update({
      where: { id: sandbox.targetDomainId },
      data: { organizationId: org.id },
    });
    return org.id;
  }
}
