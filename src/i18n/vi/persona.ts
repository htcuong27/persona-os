import type { PersonaTranslations } from '../types/persona';

export const VI_PERSONA: PersonaTranslations = {
  persona: {
    profileHeading: 'Hồ sơ Persona',
    identityHeading: 'Identity DNA',
    identitySubtitle:
      'Ngoại hình, giọng nói, tính cách và phong cách quay cố định sẽ tự động đưa vào Dual Prompt Compiler.',
    avatarLabel: 'Ảnh đại diện',
    nameLabel: 'Tên nhân vật',
    nicheLabel: 'Ngách nội dung',
    bioLabel: 'Tiểu sử ngắn',
    ageRange: 'Độ tuổi & giới tính',
    faceAndHair: 'Khuôn mặt & tóc',
    bodyAndBuild: 'Vóc dáng',
    voiceAndPacing: 'Giọng nói & nhịp nói',
    personality: 'Tính cách',
    catchphrases: 'Câu cửa miệng',
    filmingStyle: 'Phong cách quay',
    placeholders: {
      ageRange: 'vd: 24-year-old Vietnamese woman',
      faceAndHair: 'vd: oval face, dark brown eyes, layered chestnut hair with wispy bangs',
      bodyAndBuild: 'vd: slender 165cm build, relaxed natural posture',
      voiceAndPacing: 'vd: warm conversational Vietnamese voice, calm morning pacing',
      personality: 'vd: Warm, grounded minimalist lifestyle creator',
      catchphrases: 'vd: Chào buổi sáng mọi người nha...',
      filmingStyle: 'vd: selfie handheld smartphone vlog, soft natural window light',
    },
    defaultSheetSummary: (count) =>
      count > 0
        ? `Đang chọn ${count} ảnh Character Sheet mặc định`
        : 'Chưa chọn Character Sheet mặc định',
  },
  vault: {
    heading: (count) => `Media Vault (${count})`,
    addItem: 'Thêm tài nguyên',
    typeLabels: {
      'character-sheet': 'Character Sheet',
      wardrobe: 'Tủ đồ (Wardrobe)',
      location: 'Không gian (World)',
      prop: 'Đạo cụ & Sản phẩm',
      'supporting-cast': 'Nhân vật phụ',
    },
    typeShortLabels: {
      'character-sheet': 'Sheet',
      wardrobe: 'Đồ',
      location: 'Bối cảnh',
      prop: 'Đạo cụ',
      'supporting-cast': 'NV phụ',
    },
    sheetTagLabels: {
      front: 'Chính diện',
      'three-quarter': 'Góc 3/4',
      profile: 'Góc nghiêng',
      'full-body': 'Toàn thân',
      happy: 'Biểu cảm vui',
      surprised: 'Bất ngờ',
      focused: 'Tập trung',
      other: 'Khác',
    },
    defaultSheetBadge: 'Mặc định',
    setAsDefaultSheet: 'Đặt làm bộ ảnh mặc định',
    unsetDefaultSheet: 'Bỏ chọn ảnh mặc định',
    versionBadge: (version) => `v${version}`,
    emptyTitle: 'Chưa có tài nguyên trong nhóm này',
    emptyDescription:
      'Thêm Character Sheet, Tủ đồ, Bối cảnh hoặc Đạo cụ để gắn nhanh vào các hoạt động trong ngày.',
    modalNewTitle: 'Thêm tài nguyên vào Media Vault',
    modalEditTitle: 'Chỉnh sửa tài nguyên',
    typeLabel: 'Phân loại',
    sheetTagLabel: 'Góc mặt / Biểu cảm',
    nameLabel: 'Tên tài nguyên',
    namePlaceholder: 'vd: Set Linen Kem, Góc Bếp Nắng Sáng, Máy Pha Cà Phê...',
    promptDescLabel: 'Mô tả Prompt (Tiếng Anh cố định)',
    promptDescPlaceholder:
      'vd: relaxed cream linen shirt over white tank top, minimal gold hoop earrings...',
    notesLabel: 'Ghi chú nội bộ / Nguồn ảnh / Link affiliate',
    notesPlaceholder: 'Ghi chú riêng cho creator (không đưa vào prompt)...',
    imageLabel: 'Ảnh tham chiếu',
    versionNoteHint:
      'Đổi ảnh hoặc sửa mô tả sẽ tự động tăng phiên bản (v+1). Các Take đã lưu trước đó vẫn giữ nguyên ảnh và mô tả cũ.',
    deleteTitle: 'Xóa tài nguyên khỏi Media Vault?',
    deleteDescription: (name) =>
      `Gỡ "${name}" khỏi Media Vault và các hoạt động đang gắn? Các Take đã lưu trước đó vẫn bảo toàn bản chụp tham chiếu cũ.`,
    validationRequired: 'Tên và mô tả Prompt là bắt buộc.',
    saveFailed: 'Không thể lưu tài nguyên.',
  },
};
