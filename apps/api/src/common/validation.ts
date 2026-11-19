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

const VN_PHONE_REGEX = /^(?:\+84|0)[0-9\s.-]{8,14}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const AccountEmailOrPhoneSchema = z
  .string()
  .trim()
  .toLowerCase()
  .transform((raw) => {
    if (EMAIL_REGEX.test(raw)) return raw;
    if (VN_PHONE_REGEX.test(raw)) {
      const digits = raw.replace(/[^\d]/g, '').replace(/^84/, '0');
      return `${digits}@phone.sogia.vn`;
    }
    return raw;
  })
  .refine((v) => EMAIL_REGEX.test(v), {
    message: 'Vui lòng nhập Email hợp lệ hoặc Số điện thoại Việt Nam (vd: 0912345678).',
  });

export const RegisterEmailSchema = z.object({
  email: AccountEmailOrPhoneSchema,
  password: z.string().min(8, 'Mật khẩu tối thiểu 8 ký tự.').max(128),
  fullName: z.string().trim().min(2, 'Họ tên tối thiểu 2 ký tự.').max(150),
  previewSlug: z.string().trim().min(3).max(180).optional(),
  previewToken: z.string().trim().min(16).max(128).optional(),
});

export const LoginEmailSchema = z.object({
  email: AccountEmailOrPhoneSchema,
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

const ALLOWED_LAYOUT_MODES = [
  'classic-split',
  'care-sanctuary',
  'commerce-spotlight',
  'academy-story',
  'editorial-pulse',
  'soft-neumorph',
  'executive-split',
  'luxury-atelier',
  'concierge-journey',
  'bento-mosaic',
  'nordic-minimal',
  'aurora-aura',
] as const;

export const GenerateDraftTemplateSchema = z.object({
  industryCategory: z.enum(['HEALTHCARE', 'EDUCATION', 'RETAIL', 'CORPORATE', 'PORTAL']),
  name: z.string().trim().min(3, 'Tên mẫu tối thiểu 3 ký tự.').max(120),
  storyTitle: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().min(10, 'Mô tả mẫu tối thiểu 10 ký tự.').max(800),
  layoutMode: z.enum(ALLOWED_LAYOUT_MODES).default('classic-split'),
  tier: z.enum(['FREE', 'EMAIL_UNLOCKED']).default('FREE'),
  designBrief: z.string().trim().max(1000).optional(),
  code: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9-]{4,40}$/, 'Mã mẫu chỉ gồm chữ, số và dấu gạch ngang.')
    .optional(),
});

export const UpdateTemplateSchema = z.object({
  name: z.string().trim().min(3).max(120).optional(),
  storyTitle: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().min(10).max(800).optional(),
  layoutMode: z.enum(ALLOWED_LAYOUT_MODES).optional(),
  tier: z.enum(['FREE', 'EMAIL_UNLOCKED']).optional(),
  status: z.enum(['DRAFT', 'APPROVED', 'PUBLISHED']).optional(),
});

export const CreateSyncProjectSchema = z.object({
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
  templateId: z.string().uuid().optional(),
});

export const UpdateSyncProjectSchema = z.object({
  templateId: z.string().uuid().optional(),
  status: z.enum(['SYNCED', 'SENT', 'ACTIVE']).optional(),
});

export const CreateSyncRequestSchema = z.object({
  customerDomain: z
    .string()
    .trim()
    .toLowerCase()
    .transform((v) => v.replace(/^https?:\/\//, '').replace(/\/.*$/, ''))
    .refine((v) => DOMAIN_REGEX.test(v), {
      message: 'Tên miền website chưa hợp lệ. Vui lòng nhập dạng doanhnghiep.vn.',
    }),
  selectedTemplateId: z.string().uuid('Mẫu giao diện đã chọn không hợp lệ.'),
  customerPhone: z
    .string()
    .trim()
    .regex(/^(0|\+84)[0-9\s.-]{8,14}$/, 'Số điện thoại không hợp lệ.')
    .optional()
    .or(z.literal('')),
  note: z.string().trim().max(500).optional(),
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
