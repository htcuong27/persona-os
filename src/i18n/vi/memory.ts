import type { MemoryTranslations } from '../types/memory';

export const VI_MEMORY: MemoryTranslations = {
  memory: {
    heading: 'Story Arcs & Continuity Log',
    subtitle:
      'Gom nhiều hoạt động thành tuyến chuyện dài kỳ và tra cứu toàn bộ ký ức nhân vật theo dòng thời gian.',
    addArcButton: 'Tạo Story Arc',
    addLogButton: 'Thêm cột mốc ký ức',
    arcsSectionTitle: (count) => `Tuyến chuyện dài kỳ (${count})`,
    showAllArcs: 'Tất cả tuyến chuyện',
    emptyArcsTitle: 'Chưa có Story Arc nào',
    emptyArcsDescription:
      'Tạo tuyến chuyện (vd: "30 ngày tự pha cà phê tại nhà", "Cải tạo góc làm việc") để gom các tập nối tiếp nhau.',
    arcStatuses: {
      active: 'Đang diễn ra',
      paused: 'Tạm dừng',
      completed: 'Hoàn thành',
    },
    arcEpisodeCount: (episodes, ready) => `${episodes} tập · ${ready} sẵn sàng`,
    arcEpisodesHeading: (count) => `Các hoạt động thuộc tuyến này (${count})`,
    newArcTitle: 'Tạo Story Arc mới',
    editArcTitle: 'Chỉnh sửa Story Arc',
    arcTitleLabel: 'Tên tuyến chuyện',
    arcTitlePlaceholder: 'vd: Hành trình nâng cấp góc cà phê tại nhà...',
    arcDescLabel: 'Mục tiêu & mạch chuyện',
    arcDescPlaceholder: 'Mô tả điểm mở đầu, cao trào và hướng phát triển của tuyến chuyện này...',
    arcStatusLabel: 'Trạng thái tuyến',
    arcColorLabel: 'Màu nhận diện',
    startDateLabel: 'Ngày bắt đầu',
    endDateLabel: 'Ngày dự kiến kết thúc',
    deleteArcTitle: 'Xóa Story Arc?',
    deleteArcDescription: (title) =>
      `Xóa tuyến chuyện "${title}"? Các hoạt động và ghi chú đã gắn sẽ được giữ nguyên (chỉ bỏ liên kết tuyến).`,
    linkedArcLabel: 'Tuyến chuyện (Story Arc)',
    noArcOption: '— Không gắn tuyến chuyện —',
    continuityLogHeading: (count) => `Dòng thời gian Continuity Log (${count})`,
    searchLogPlaceholder: 'Tìm trong ký ức, sự kiện, ngày...',
    emptyLogTitle: 'Chưa có mục Continuity nào',
    emptyLogDescription:
      'Nhập ghi chú Continuity trên hoạt động hoặc thêm cột mốc ký ức mới để duy trì mạch chuyện xuyên suốt.',
    sourceActivity: 'Từ hoạt động',
    sourceMilestone: 'Cột mốc ký ức',
    newLogTitle: 'Thêm cột mốc vào Continuity Log',
    editLogTitle: 'Chỉnh sửa cột mốc ký ức',
    logTitleLabel: 'Tiêu đề sự kiện / cột mốc',
    logTitlePlaceholder: 'vd: Nhận nuôi bé mèo Mochi, Mua máy pha cà phê mới...',
    logContentLabel: 'Chi tiết cần nhớ xuyên suốt',
    logContentPlaceholder: 'Ghi rõ sự kiện, mốc thời gian, cảm xúc hoặc hệ quả cho các tập sau...',
    deleteLogTitle: 'Xóa cột mốc ký ức?',
    deleteLogDescription: (title) => `Xóa cột mốc "${title}" khỏi Continuity Log?`,
  },
};
