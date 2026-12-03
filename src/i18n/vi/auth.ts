import type { AuthTranslations } from '../types/auth';

export const VI_AUTH: AuthTranslations = {
  auth: {
    badge: 'AI Persona Studio · 9:16 Production OS',
    heroTitle: 'Xây dựng & vận hành',
    heroHighlight: 'AI Persona nhất quán như một Studio thật',
    heroSubtitle:
      'Quản lý Identity DNA, Media Vault, Story Arcs, Ký ức liên tục, 9:16 Multi-Take Prompt Compiler (Flux, Kling, Veo) và Lịch đăng 4 kênh — mỗi tài khoản Google có Studio riêng biệt.',
    ctaGoogle: 'Đăng nhập bằng Google để mở Studio',
    ctaLocalDev: 'Vào nhanh chế độ Local Dev (localhost)',
    singleSessionNote:
      'Mỗi tài khoản chỉ duy trì tối đa 1 phiên đăng nhập cùng lúc để chống xung đột dữ liệu giữa các thiết bị.',
    oauthNotConfiguredWarning:
      'Google OAuth chưa được gắn Client ID/Secret trên Cloudflare Worker. Hãy cấu hình GOOGLE_CLIENT_ID và GOOGLE_CLIENT_SECRET để kích hoạt đăng nhập Google.',
    sessionRevokedBanner:
      'Phiên làm việc đã kết thúc vì tài khoản của bạn vừa đăng nhập trên một thiết bị khác (giới hạn tối đa 1 thiết bị hoạt động cùng lúc).',
    sessionRevokedToast: 'Tài khoản vừa đăng nhập ở thiết bị khác — đã dừng đồng bộ.',
    authErrorGeneric: (code) => `Đăng nhập Google không thành công (${code}). Vui lòng thử lại.`,
    signOut: 'Đăng xuất',
    feature1Title: 'Identity DNA & Media Vault',
    feature1Desc: 'Khóa nhất quán khuôn mặt, trang phục, bối cảnh và phiên bản hóa ảnh tham chiếu.',
    feature2Title: '9:16 Multi-Take Studio',
    feature2Desc: 'Biên dịch prompt tự động cho Flux, Midjourney, Kling, Veo, Runway kèm lịch sử Take.',
    feature3Title: 'Story Arcs & Ký ức sống',
    feature3Desc: 'Theo dõi tuyến truyện, nhật ký liên tục và AI Copilot lên kịch bản theo ký ức.',
    feature4Title: 'Hybrid Local / Remote Sync',
    feature4Desc: 'Lưu cục bộ siêu nhanh, nén Gzip & chỉ đẩy Persona có thay đổi lên Cloud theo lịch.',
    landing: {
      navFeatures: 'Tính năng',
      navPipeline: 'Quy trình 3 bước',
      navStudio: 'Studio 9:16',
      scrollHint: 'Cuộn để khám phá kiến trúc Studio',
      stageLiveBadge: 'LIVE 9:16 STAGE',
      stagePersonaName: 'Linh Đan · AI Idol',
      stageShotLabel: 'SHOT 01 · HOOK 3S',
      stageDnaTitle: 'Identity DNA',
      stageDnaLock: 'Khóa khuôn mặt 99.4%',
      stageTakeTitle: 'Multi-Take Snapshot',
      stageTakeFinal: 'Take #3 · FINAL',
      stageCompilerLabel: 'Dual Prompt Compiler',
      stageInteractiveHint: 'Chọn model để đổi bản xem trước',
      marqueeLabel: 'Tối ưu cho hệ sinh thái sáng tạo AI',
      featuresEyebrow: 'Kiến trúc cốt lõi',
      featuresHeading: 'Mọi mảnh ghép để vận hành một AI Persona sống động',
      featuresSubheading:
        'Từ khóa DNA nhân vật, biên dịch prompt đa model đến lưu trữ cục bộ siêu nhanh và đồng bộ Cloud an toàn.',
      pipelineEyebrow: 'Quy trình Studio khép kín',
      pipelineHeading: 'Ba công đoạn mượt mà từ ý tưởng đến 4 kênh triệu view',
      pipelineSubheading:
        'Chuyển giao dữ liệu không đứt gãy giữa Kịch bản, Sản xuất AI và Đăng kênh — hoạt động chuẩn cho cả solo creator lẫn team.',
      pipelineStep1Tag: 'CÔNG ĐOẠN 01',
      pipelineStep1Title: 'Kịch bản & Ký ức sống',
      pipelineStep1Desc:
        'Xây dựng tuyến truyện dài kỳ, gắn sẵn Outfit/Bối cảnh từ Media Vault và để AI Copilot gợi ý tập tiếp theo dựa trên Continuity Log.',
      pipelineStep1Bullets: [
        'Story Arcs & Nhật ký liên tục không bao giờ lệch tuyến',
        'Planner 5 chế độ xem: Lịch, Kanban, Bảng, Ma trận, Timeline',
        'AI Copilot BYOK / Offline tự đọc DNA & Vault',
      ],
      pipelineStep2Tag: 'CÔNG ĐOẠN 02',
      pipelineStep2Title: '9:16 Multi-Take Gen AI',
      pipelineStep2Desc:
        'Biên dịch prompt tức thì cho Flux, Midjourney, Kling, Veo, Runway. Mỗi lần thử được đóng băng thành Take bất biến kèm snapshot ảnh gốc.',
      pipelineStep2Bullets: [
        'Dual Prompt Compiler tách bạch Ảnh & Chuyển động Video',
        'Multi-Take Snapshot bất biến — không bao giờ mất prompt cũ',
        'Liên kết file MP4 cục bộ nhẹ nhàng, không làm phình trình duyệt',
      ],
      pipelineStep3Tag: 'CÔNG ĐOẠN 03',
      pipelineStep3Title: 'Content Pack & Đăng 4 kênh',
      pipelineStep3Desc:
        'Chuẩn hóa Hook, Caption, Hashtags cho TikTok, Reels, YouTube Shorts và Facebook. Theo dõi hiệu quả từng tập và tự đồng bộ lên Cloud.',
      pipelineStep3Bullets: [
        'Ma trận phát hành 4 nền tảng trên cùng một màn hình',
        'Ghi nhận Views, Retention, CTR để vòng lặp tối ưu kịch bản',
        'Hybrid Local-First + Auto-Push nén Gzip theo tài khoản Google',
      ],
      ctaSectionEyebrow: 'Sẵn sàng khởi chạy Studio của bạn?',
      ctaSectionTitle: 'Biến ý tưởng thành AI Persona có chiều sâu ngay hôm nay',
      ctaSectionSubtitle:
        'Khởi tạo miễn phí trên trình duyệt với IndexedDB siêu tốc. Đăng nhập Google để sở hữu không gian đồng bộ riêng biệt.',
      footerTagline: 'Local-First AI Persona Production OS · Thiết kế cho định dạng 9:16.',
    },
  },
};
