import { z } from 'zod';

const DOMAIN_REGEX =
  /^(?=.{3,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i;

export const ScanDomainSchema = z.object({
  domain: z
    .string()
    .trim()
    .toLowerCase()
    .transform((v) => v.replace(/^https?:\/\//, '').replace(/\/.*$/, ''))
    .refine((v) => DOMAIN_REGEX.test(v), {
      message: 'Tên miền không hợp lệ. Vui lòng nhập dạng example.vn.',
    }),
  industryVertical: z
    .enum(['HEALTHCARE', 'EDUCATION', 'RETAIL', 'CORPORATE', 'PORTAL'])
    .default('CORPORATE'),
  discoverySource: z
    .enum(['PASSIVE_EASM', 'INBOUND_SCAN', 'AGENCY_IMPORT'])
    .default('INBOUND_SCAN'),
});

export const CreateSandboxSchema = z.object({
  auditId: z.string().uuid(),
  templateKey: z
    .string()
    .regex(/^[a-z0-9-]{3,80}$/)
    .default('modern-corporate-v1'),
  ttlHours: z.number().int().min(1).max(720).default(168),
  themeTokens: z
    .object({
      primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#0A1628'),
      accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#10B981'),
      brandName: z.string().min(1).max(120).optional(),
    })
    .default({ primaryColor: '#0A1628', accentColor: '#10B981' }),
});

export const SandboxEventSchema = z.object({
  token: z.string().min(32).max(128),
  eventType: z.enum([
    'PREVIEW_OPENED',
    'BEFORE_AFTER_TOGGLED',
    'VIEWPORT_SWITCHED',
    'CHAT_OPENED',
    'CTA_ACTIVATE_CLICKED',
  ]),
  contactName: z.string().trim().min(2).max(150).optional(),
  contactEmail: z.string().trim().email().optional(),
  contactPhone: z
    .string()
    .trim()
    .regex(/^(0|\+84)[0-9]{8,10}$/)
    .optional(),
});

export const ChatMessageSchema = z.object({
  sandboxSlug: z.string().min(3).max(180).optional(),
  token: z.string().min(32).max(128).optional(),
  message: z
    .string()
    .trim()
    .min(1)
    .max(1500)
    .refine((m) => !/<script|javascript:|onerror=/i.test(m), {
      message: 'Nội dung chứa ký tự không hợp lệ.',
    }),
  channel: z
    .enum(['PREVIEW_WIDGET', 'REPORT_WIDGET', 'ZALO_OA', 'EMAIL'])
    .default('PREVIEW_WIDGET'),
});

export const ExtractionSelectorsSchema = z.object({
  title: z.string().min(1).max(120).default('title'),
  navItems: z.string().min(1).max(120).default('nav a, header ul li a'),
  mainContent: z.string().min(1).max(120).default('main, #content, .main-content, article'),
  heroImage: z.string().min(1).max(120).default('img'),
  footerContacts: z.string().min(1).max(120).default('footer'),
  canonical: z.string().min(1).max(120).default('link[rel="canonical"]'),
  metaDescription: z.string().min(1).max(120).default('meta[name="description"]'),
});

export const RegisterEmailSchema = z.object({
  email: z.string().trim().toLowerCase().email('Email không hợp lệ.'),
  password: z.string().min(8, 'Mật khẩu tối thiểu 8 ký tự.').max(128),
  fullName: z.string().trim().min(2, 'Họ tên tối thiểu 2 ký tự.').max(150),
  previewSlug: z.string().trim().min(3).max(180).optional(),
  previewToken: z.string().trim().min(16).max(128).optional(),
});

export const LoginEmailSchema = z.object({
  email: z.string().trim().toLowerCase().email('Email không hợp lệ.'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu.').max(128),
  previewSlug: z.string().trim().min(3).max(180).optional(),
  previewToken: z.string().trim().min(16).max(128).optional(),
});

export const BootstrapRootSchema = z.object({
  email: z.string().trim().toLowerCase().email('Email Root Admin không hợp lệ.'),
  password: z.string().min(10, 'Mật khẩu Root Admin tối thiểu 10 ký tự.').max(128),
  fullName: z.string().trim().min(2).max(150).default('Root Admin SO GIÁ'),
});

export const BindSandboxSchema = z.object({
  previewSlug: z.string().trim().min(3).max(180),
  previewToken: z.string().trim().min(16).max(128),
});

export const AddFavoriteSchema = z.object({
  sandboxSlug: z.string().trim().min(3).max(180),
  templateKey: z.string().regex(/^[a-z0-9-]{3,80}$/),
  customLabel: z.string().trim().min(1).max(120).optional(),
  previewToken: z.string().trim().min(16).max(128).optional(),
});

export type ScanDomainInput = z.infer<typeof ScanDomainSchema>;
export type CreateSandboxInput = z.infer<typeof CreateSandboxSchema>;
export type SandboxEventInput = z.infer<typeof SandboxEventSchema>;
export type ChatMessageInput = z.infer<typeof ChatMessageSchema>;
export type ExtractionSelectors = z.infer<typeof ExtractionSelectorsSchema>;
export type RegisterEmailInput = z.infer<typeof RegisterEmailSchema>;
export type LoginEmailInput = z.infer<typeof LoginEmailSchema>;
export type BootstrapRootInput = z.infer<typeof BootstrapRootSchema>;
export type BindSandboxInput = z.infer<typeof BindSandboxSchema>;
export type AddFavoriteInput = z.infer<typeof AddFavoriteSchema>;
