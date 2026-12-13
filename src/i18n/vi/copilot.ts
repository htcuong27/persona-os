import type { CopilotTranslations } from '../types/copilot';

export const VI_COPILOT: CopilotTranslations = {
  toastCopilotSuccess: (count) => `AI Copilot đã tạo ${count} gợi ý từ ký ức Persona`,
  toastCopilotFailed: 'AI Copilot gặp lỗi khi tạo gợi ý.',
  toastAppliedSuggestion: (title) => `Đã đưa "${title}" vào Planner & Studio`,
  copilot: {
    heading: 'AI Copilot — Trợ lý sản xuất theo ký ức',
    subtitle:
      'Tự động đọc Identity DNA, Story Arcs, Continuity Log và Media Vault để gợi ý lịch sinh hoạt, storyboard 9:16 và Content Pack.',
    contextLoaded: 'Ngữ cảnh đang nạp',
    contextArcs: (count) => `${count} Story Arc đang chạy`,
    contextMemories: (count) => `${count} ký ức Continuity`,
    contextVault: (count) => `${count} tài nguyên Vault`,
    settingsTitle: 'Cấu hình nhà cung cấp AI (BYOK / Offline)',
    localKeyHint: 'API key chỉ lưu cục bộ trong IndexedDB, không bao giờ xuất ra file JSON.',
    qwen35: {
      available: 'Soạn kịch bản 4 cảnh và nội dung đăng trên máy, không cần API key.',
      memory: 'Không đủ RAM cho Qwen3.5 4B.',
      offline: 'Mở Ollama rồi mở lại Cài đặt.',
      missing: 'Chạy ollama pull qwen3.5:4b rồi mở lại Cài đặt.',
      checking: 'Đang kiểm tra Ollama…',
    },
    qwen4: {
      available: 'Đã tìm thấy Qwen4 trong Ollama. Chưa kiểm tra chất lượng đầu ra.',
      memory: 'Không đủ RAM cho bản Ollama 36–37 GB. Dùng chế độ Offline và sao chép prompt từ Studio.',
      offline: 'Cần chạy Ollama và Vite trên localhost. Không tự chuyển sang API khác.',
      missing: 'Chưa có model. Chạy ollama pull qwen4:35b-a3b trên máy đủ RAM.',
      checking: 'Đang kiểm tra Ollama…',
    },
    providers: {
      'qwen35-local': 'Qwen3.5 4B · Ollama',
      'qwen4-local': 'Qwen4 · Ollama',
      'offline-heuristic': 'Offline Heuristic (Miễn phí)',
      gemini: 'Google Gemini API (BYOK)',
      groq: 'Groq Cloud API (BYOK)',
      'openai-compatible': 'OpenAI-Compatible (BYOK)',
    },
    providerDescs: {
      'qwen35-local': 'Soạn kịch bản 4 cảnh và nội dung đăng trên máy, không cần API key.',
      'qwen4-local': 'Soạn nội dung bằng Ollama trên máy. Không dùng API key.',
      'offline-heuristic': 'Chạy tức thì không cần API key, tự ghép DNA + Ký ức + Vault.',
      gemini: 'Gọi trực tiếp Gemini API (vd: gemini-3.5-flash-lite) bằng key của bạn.',
      groq: 'Suy luận siêu nhanh qua Groq (vd: openai/gpt-oss-120b) bằng API key gsk_.',
      'openai-compatible': 'Hỗ trợ OpenAI, OpenRouter hoặc Ollama cục bộ qua Base URL tùy chỉnh.',
    },
    apiKeyLabel: 'API Key',
    modelLabel: 'Tên Model',
    baseUrlLabel: 'Base URL',
    kinds: {
      'daily-plan': 'Gợi ý lịch sinh hoạt ngày',
      'episode-script': 'Kịch bản & Storyboard 9:16',
      'content-pack': 'Content Pack 4 kênh',
    },
    kindDescs: {
      'daily-plan': 'Đề xuất 3 khung giờ Sáng / Trưa / Tối bám sát tuyến chuyện.',
      'episode-script': 'Dựng 1 tập hoàn chỉnh gồm 4 shot: Hook 3s → Diễn biến → Twist → CTA.',
      'content-pack': 'Soạn Hook, Caption, Hashtags đồng bộ đa nền tảng kèm kịch bản.',
    },
    promptPlaceholder:
      'Nhập chủ đề, tình huống hoặc sản phẩm muốn đưa vào tập này (có thể để trống để AI tự đề xuất theo ký ức)...',
    memoryAutoInjectHint: 'Tự động đính kèm Identity DNA, Story Arcs & Continuity Log gần nhất.',
    generateButton: 'Tạo gợi ý ngay',
    generating: 'Đang tổng hợp từ ký ức...',
    emptyTitle: 'Chưa có phiên gợi ý AI Copilot nào',
    emptyDesc:
      'Chọn chế độ bên trên và bấm "Tạo gợi ý ngay" — hỗ trợ chạy tức thì cả khi chưa nhập API key.',
    applyButton: 'Áp dụng vào Planner & Studio',
    deleteRunTitle: 'Xóa lịch sử gợi ý?',
    deleteRunDesc: 'Xóa bản ghi gợi ý này khỏi lịch sử AI Copilot?',
  },
};
