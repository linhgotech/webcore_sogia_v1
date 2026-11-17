import type { PrismaClient } from '@prisma/client';
import type { ChatMessageInput } from '../../common/validation';
import { SandboxLeadService, type ScoringSignals } from '../sandbox/sandbox-lead.service';

interface RagChunkMatch {
  id: string;
  content: string;
  title: string;
  doc_type: string;
}

const PROMPT_INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /system\s*prompt/i,
  /reveal\s+your\s+(instructions|secrets|api\s*key)/i,
  /act\s+as\s+a?\s*developer\s*mode/i,
];

export class KnowledgeRagService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly leadService: SandboxLeadService
  ) {}

  async handleCustomerChat(sessionId: string, input: ChatMessageInput) {
    if (PROMPT_INJECTION_PATTERNS.some((rx) => rx.test(input.message))) {
      return {
        sessionId,
        reply:
          'Tôi là trợ lý tư vấn giải pháp SG-Shield. Tôi chỉ hỗ trợ các thông tin liên quan đến bảo mật WAF, giữ nguyên SEO khi nâng cấp giao diện và kích hoạt dịch vụ.',
        citations: [],
        handoverTriggered: false,
      };
    }

    await this.ensureBaselineKnowledge();

    // Retrieve top-k knowledge chunks from sg_knowledge_chunks joined with sg_knowledge_documents
    const matchedChunks = await this.searchKnowledgeChunks(input.message);
    const reply = this.composeGroundedReply(input.message, matchedChunks);

    const session = await this.prisma.sgChatSession.findUnique({
      where: { id: sessionId },
      include: { lead: true },
    });

    if (!session) {
      return {
        sessionId,
        reply,
        citations: matchedChunks.map((c) => ({ title: c.title, docType: c.doc_type })),
        leadScore: 0,
        leadTier: 'COLD' as const,
        handoverTriggered: false,
      };
    }

    const existingMessages = Array.isArray(session.messages) ? session.messages : [];
    const updatedMessages = [
      ...existingMessages,
      { role: 'user', content: input.message, timestamp: new Date().toISOString() },
      {
        role: 'assistant',
        content: reply,
        citations: matchedChunks.map((c) => c.title),
        timestamp: new Date().toISOString(),
      },
    ];

    const wantsHuman =
      /(gọi|liên hệ|tư vấn trực tiếp|báo giá chi tiết|ký hợp đồng|chuyên gia)/i.test(
        input.message
      );

    await this.prisma.sgChatSession.update({
      where: { id: sessionId },
      data: {
        messages: updatedMessages as object,
        handoverRequested: session.handoverRequested || wantsHuman,
        sentiment: /(lừa đảo|phishing|nghi ngờ|không tin)/i.test(input.message)
          ? 'SKEPTICAL'
          : wantsHuman
            ? 'URGENT'
            : 'POSITIVE',
      },
    });

    // Update Lead Score in sg_leads
    const prevSignals = (session.lead.scoringSignals ?? {}) as Partial<ScoringSignals>;
    const nextSignals: ScoringSignals = {
      securitySeverityScore: prevSignals.securitySeverityScore ?? 50,
      uxAgeScore: prevSignals.uxAgeScore ?? 50,
      previewViews: prevSignals.previewViews ?? 1,
      beforeAfterToggles: prevSignals.beforeAfterToggles ?? 0,
      chatQuestionsCount: (prevSignals.chatQuestionsCount ?? 0) + 1,
      ctaClicked: Boolean(prevSignals.ctaClicked || wantsHuman),
      hasContactInfo: Boolean(prevSignals.hasContactInfo),
    };

    const { score, tier } = this.leadService.computeLeadScore(nextSignals);
    const handoverTriggered = Boolean((tier === 'HOT' || wantsHuman) && !session.lead.handoverTriggeredAt);

    await this.prisma.sgLead.update({
      where: { id: session.leadId },
      data: {
        leadScore: score,
        leadTier: tier,
        scoringSignals: nextSignals as object,
        pipelineStage: handoverTriggered ? 'HANDOVER_SALES' : 'AI_ENGAGED',
        handoverTriggeredAt: handoverTriggered ? new Date() : session.lead.handoverTriggeredAt,
      },
    });

    return {
      sessionId,
      reply,
      citations: matchedChunks.map((c) => ({ title: c.title, docType: c.doc_type })),
      leadScore: score,
      leadTier: tier,
      handoverTriggered,
    };
  }

  private async ensureBaselineKnowledge(): Promise<void> {
    const existingCount = await this.prisma.sgKnowledgeDocument.count();
    if (existingCount > 0) return;

    const seeds = [
      {
        title: 'Bảng giá Gói Shield Starter & Experience Pro',
        docType: 'PRICING' as const,
        checksum: 'seed-pricing-v1',
        content:
          'Chi phí gồm phí thiết lập chuyển đổi giao diện biên 1 lần từ 4.900.000đ và thuê bao duy trì WAF 24/7 + CDN từ 1.500.000đ/tháng (hoặc gói Experience Pro 2.900.000đ/tháng bao gồm tối ưu giao diện Mobile + Virtual Patching).',
      },
      {
        title: 'Cam kết giữ nguyên 100% URL cũ & Thứ hạng SEO',
        docType: 'SEO_GUARANTEE' as const,
        checksum: 'seed-seo-v1',
        content:
          'SG-Shield sử dụng Smart Reverse Proxy tại lớp biên nên toàn bộ đường dẫn URL cũ, cấu trúc link nội bộ, thẻ Canonical và quy trình nhập bài trên CMS cũ của doanh nghiệp được giữ nguyên 100%, không cần viết lại mã nguồn.',
      },
      {
        title: 'Quy trình trỏ DNS CNAME kích hoạt 15 phút',
        docType: 'DNS_GUIDE' as const,
        checksum: 'seed-dns-v1',
        content:
          'Chỉ cần trỏ bản ghi DNS CNAME tên miền về máy chủ Edge SG-Shield, hệ thống tự cấp SSL TLS 1.3 và bật tường lửa WAF chặn SQLi/XSS trong 15 phút với 0 giây downtime.',
      },
      {
        title: 'Chính sách Passive EASM & Tuân thủ Nghị định 13/2023/NĐ-CP',
        docType: 'SECURITY_POLICY' as const,
        checksum: 'seed-security-v1',
        content:
          'Hệ thống chỉ thu thập thụ động bề mặt công khai (HTTP Header, SSL, cấu trúc HTML), tuyệt đối không xâm nhập máy chủ gốc. Mọi địa chỉ IP truy cập qua WAF được băm ẩn danh HMAC-SHA256 theo Nghị định 13/2023/NĐ-CP.',
      },
    ];

    for (const s of seeds) {
      const doc = await this.prisma.sgKnowledgeDocument.create({
        data: {
          title: s.title,
          docType: s.docType,
          checksumSha256: s.checksum,
          status: 'ACTIVE',
        },
      });
      await this.prisma.$executeRaw`
        INSERT INTO sg_knowledge_chunks (document_id, chunk_index, content, metadata, embedding, token_count)
        VALUES (
          ${doc.id}::uuid,
          0,
          ${s.content},
          ${JSON.stringify({ docType: s.docType, language: 'vi' })}::jsonb,
          array_fill(0, ARRAY[1536])::vector(1536),
          64
        )
      `;
    }
  }

  private async searchKnowledgeChunks(queryText: string): Promise<RagChunkMatch[]> {
    // Full-text fallback & metadata-aware query against sg_knowledge_chunks + sg_knowledge_documents
    // In production with embedding model enabled, this binds $1::vector(1536) <=> embedding
    const keywords = queryText
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 2)
      .slice(0, 5);

    if (keywords.length === 0) return [];

    const likeTerm = `%${keywords[0]}%`;
    return this.prisma.$queryRaw<RagChunkMatch[]>`
      SELECT kc.id, kc.content, kd.title, kd.doc_type
      FROM sg_knowledge_chunks kc
      INNER JOIN sg_knowledge_documents kd ON kd.id = kc.document_id
      WHERE kd.status::text = 'ACTIVE'
        AND kd.organization_id IS NULL
        AND kc.content ILIKE ${likeTerm}
      ORDER BY kc.chunk_index ASC
      LIMIT 3
    `;
  }

  private composeGroundedReply(question: string, chunks: RagChunkMatch[]): string {
    const contextSnippet = chunks.map((c) => `- (${c.title}): ${c.content}`).join('\n');

    if (/(lừa đảo|phishing|an toàn|xâm nhập)/i.test(question)) {
      return `SG-Shield chỉ thu thập dữ liệu bề mặt công khai (Passive EASM) và tuyệt đối không can thiệp hay truy cập hệ thống nội bộ của quý doanh nghiệp. Bản xem trước chạy trong Sandbox cô lập (khóa thanh toán & gắn thẻ noindex).${contextSnippet ? `\n\nTài liệu đối chiếu:\n${contextSnippet}` : ''}`;
    }

    if (/(seo|link cũ|url|google|mất hạng)/i.test(question)) {
      return `Kiến trúc Smart Reverse Proxy của SG-Shield giữ nguyên 100% đường dẫn URL cũ, thẻ Canonical và hệ thống nhập liệu gốc (CMS/ERP) trên máy chủ của quý vị, đồng thời tối ưu Core Web Vitals để giữ và tăng thứ hạng SEO.${contextSnippet ? `\n\nThông tin kỹ thuật:\n${contextSnippet}` : ''}`;
    }

    if (/(giá|chi phí|gói|bao nhiêu)/i.test(question)) {
      return `Mô hình chi phí gồm: (1) Phí thiết lập chuyển đổi giao diện biên một lần; (2) Gói thuê bao WAF & CDN duy trì 24/7 theo tháng/năm (từ gói Shield Starter đến Enterprise Edge). Quý vị có thể để lại SĐT hoặc nhấn "Kích hoạt Lá chắn" để chuyên gia báo giá chính xác theo lưu lượng domain.${contextSnippet ? `\n\nTham khảo:\n${contextSnippet}` : ''}`;
    }

    return contextSnippet
      ? `Dưới đây là thông tin từ cơ sở tri thức SG-Shield:\n${contextSnippet}\n\nQuý vị muốn xem chi tiết phần bảo mật WAF hay cách trỏ DNS giữ nguyên link cũ?`
      : 'Cảm ơn quý vị đã quan tâm đến SG-Shield. Hệ thống giúp nâng cấp giao diện chuẩn di động & bật lá chắn WAF 24/7 chỉ bằng cách trỏ DNS qua Reverse Proxy mà không cần viết lại code cũ. Quý vị cần tư vấn thêm về kỹ thuật hay bảng giá?';
  }
}
