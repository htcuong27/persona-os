import type { AuthTranslations } from '../types/auth';

export const VI_AUTH: AuthTranslations = {
  auth: {
    badge: 'Studio video AI',
    heroTitle: 'Một nhân vật.',
    heroHighlight: 'Nhiều câu chuyện.',
    heroSubtitle: 'Giữ hình ảnh nhân vật nhất quán qua từng tập. Lên lịch, viết prompt cho từng cảnh và theo dõi bài đăng trên bốn kênh.',
    ctaGoogle: 'Đăng nhập bằng Google',
    ctaLocalDev: 'Dùng trên máy này',
    singleSessionNote: 'Mỗi tài khoản chỉ đăng nhập trên một thiết bị tại một thời điểm.',
    oauthNotConfiguredWarning:
      'Google OAuth chưa được gắn Client ID/Secret trên Cloudflare Worker. Hãy cấu hình GOOGLE_CLIENT_ID và GOOGLE_CLIENT_SECRET để kích hoạt đăng nhập Google.',
    sessionRevokedBanner:
      'Phiên làm việc đã kết thúc vì tài khoản của bạn vừa đăng nhập trên một thiết bị khác (giới hạn tối đa 1 thiết bị hoạt động cùng lúc).',
    sessionRevokedToast: 'Tài khoản vừa đăng nhập ở thiết bị khác — đã dừng đồng bộ.',
    authErrorGeneric: (code) => `Đăng nhập Google không thành công (${code}). Vui lòng thử lại.`,
    signOut: 'Đăng xuất',
    localNote: 'Dữ liệu được lưu trong trình duyệt trên thiết bị này.',
    frames: ['Nhân vật · Linh An', 'Bối cảnh · Góc bếp', 'Đạo cụ · Máy pha cà phê', 'Cảnh mẫu · Cà phê sáng'],
  },
};
