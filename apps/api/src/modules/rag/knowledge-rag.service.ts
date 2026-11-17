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

    // Retrieve top-k knowledge chunks from sg_knowledge_chunks joined with sg_knowledge_documents
    const matchedChunks = await this.searchKnowledgeChunks(input.message);
    const reply = this.composeGroundedReply(input.message, matchedChunks);

    const session = await this.prisma.sgChatSession.findUnique({
      where: { id: sessionId },
      include: { lead: true },
    });

    if (!session) {
      throw new Error('CHAT_SESSION_NOT_FOUND');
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
