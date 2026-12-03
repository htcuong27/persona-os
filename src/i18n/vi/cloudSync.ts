import type { CloudSyncTranslations } from '../types/cloudSync';

export const VI_CLOUD_SYNC: CloudSyncTranslations = {
  toastSyncTestSuccess: 'Kết nối Cloud Sync thành công!',
  toastSyncPushSuccess: 'Đã đẩy bản sao lưu Persona lên Cloud!',
  toastSyncPullSuccess: 'Đã kéo và khôi phục Persona từ Cloud!',
  sync: {
    topBarLabel: 'Cloud Sync',
    topBarLocal: 'Local',
    topBarRemote: 'Remote',
    topBarAutoPush: 'Auto-Push',
    modalTitle: 'Cloud Sync — Đồng bộ Studio theo tài khoản Google',
    subtitle:
      'Chọn chế độ Local (lưu hoàn toàn trên trình duyệt) hoặc Remote để đồng bộ dữ liệu nén Gzip theo từng Persona lên tài khoản Google của bạn.',
    accountScopedHint: (email) => `Đang kết nối tới Studio riêng của ${email} (tối đa 1 thiết bị hoạt động cùng lúc).`,
    modes: {
      local: 'Local (Chỉ trên trình duyệt)',
      remote: 'Remote (Đồng bộ Cloud)',
    },
    modeDescs: {
      local: 'Không đồng bộ ra ngoài. Mọi thao tác lưu trên IndexedDB của máy này.',
      remote: 'Cho phép Pull bản cũ từ Cloud hoặc bật Push tự động theo chu kỳ thời gian.',
    },
    localRestoreHint:
      'Bạn đang ở chế độ Local. Khi cần khôi phục dữ liệu cũ từ Cloud, hãy chuyển sang chế độ Remote và bấm Pull.',
    autoPushTitle: 'Tự động Push lên Cloud (Auto-Push)',
    autoPushDesc:
      'Chỉ tải lên những Persona có thay đổi (so sánh hash + nén Gzip). Khi bật Auto-Push, nút Pull sẽ tự động khóa để tránh ghi đè ngược.',
    autoPushDisablesPullHint: 'Tắt Auto-Push nếu bạn muốn bấm Pull để lấy bản cũ từ Cloud.',
    scheduleLabel: 'Chu kỳ tự động Push',
    intervals: {
      0: 'Chỉ Push thủ công',
      5: 'Mỗi 5 phút',
      15: 'Mỗi 15 phút',
      30: 'Mỗi 30 phút',
      60: 'Mỗi 1 giờ',
    },
    realtimeTitle: 'Đồng bộ thời gian thực (Realtime Sync)',
    realtimeBadge: 'PRO · Sắp ra mắt',
    realtimeDesc:
      'Đồng bộ tức thì từng thay đổi nhỏ qua WebSocket. Tính năng thuộc gói trả phí (sẽ cập nhật cổng thanh toán sau).',
    includeMediaLabel:
      'Đính kèm ảnh tham chiếu khi đồng bộ (tắt để đồng bộ siêu nhẹ chỉ vài chục KB)',
    lastSynced: (time) => `Đồng bộ gần nhất: ${time}`,
    neverSynced: 'Chưa đồng bộ lần nào',
    testButton: 'Kiểm tra kết nối',
    pullButton: 'Kéo bản cũ (Pull)',
    pushButton: 'Đẩy lên Cloud (Push)',
    logsTitle: 'Nhật ký đồng bộ gần nhất',
  },
};
