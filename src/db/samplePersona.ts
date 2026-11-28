import {
  DEFAULT_IMAGE_COMPILER,
  DEFAULT_VIDEO_COMPILER,
  createEmptyPublishingMap,
} from '../constants/persona';
import type { Activity, MediaRecord, Persona, VaultItem } from '../types/models';
import { getTodayDateString, shiftDateString } from '../utils/format';
import { createId } from '../utils/id';

export interface SamplePersonaBundle {
  persona: Persona;
  vaultItems: VaultItem[];
  activities: Activity[];
  mediaRecords: MediaRecord[];
}

async function generatePlaceholderBlob(
  title: string,
  subtitle: string,
  bgHex: string,
  accentHex: string,
  width = 540,
  height = 960,
): Promise<Blob | null> {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, width - 40, height - 40);

  ctx.fillStyle = accentHex;
  ctx.fillRect(48, height * 0.42, 64, 6);

  ctx.fillStyle = '#f4f4f5';
  ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
  ctx.fillText(title, 48, height * 0.48);

  ctx.fillStyle = '#a1a1aa';
  ctx.font = '20px system-ui, -apple-system, sans-serif';
  ctx.fillText(subtitle, 48, height * 0.53);

  ctx.fillStyle = '#71717a';
  ctx.font = '16px monospace';
  ctx.fillText('PERSONA OS · SAMPLE REF v1', 48, height - 56);

  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/webp', 0.85);
  });
}

async function makeSampleMedia(
  personaId: string,
  fileName: string,
  title: string,
  subtitle: string,
  bgHex: string,
  accentHex: string,
): Promise<MediaRecord | undefined> {
  const blob = await generatePlaceholderBlob(title, subtitle, bgHex, accentHex);
  if (!blob) return undefined;
  return {
    id: createId('media'),
    personaId,
    blob,
    mimeType: blob.type || 'image/webp',
    fileName,
    width: 540,
    height: 960,
    sizeBytes: blob.size,
    createdAt: Date.now(),
  };
}

/**
 * Tạo 1 Persona mẫu hoàn chỉnh phục vụ kiểm thử toàn luồng V1
 * (chỉ chạy khi người dùng chủ động bấm nút nạp dữ liệu mẫu).
 */
export async function buildSamplePersonaBundle(): Promise<SamplePersonaBundle> {
  const now = Date.now();
  const today = getTodayDateString();
  const yesterday = shiftDateString(today, -1);
  const personaId = createId('persona');

  const mediaRecords: MediaRecord[] = [];
  const register = async (
    fileName: string,
    title: string,
    subtitle: string,
    bgHex: string,
    accentHex: string,
  ): Promise<string | undefined> => {
    const rec = await makeSampleMedia(personaId, fileName, title, subtitle, bgHex, accentHex);
    if (rec) {
      mediaRecords.push(rec);
      return rec.id;
    }
    return undefined;
  };

  const [avatarId, sheetFrontId, sheetSmileId, outfitId, kitchenId, coffeePropId, takeThumbId] =
    await Promise.all([
      register('linh-avatar.webp', 'Linh An', 'AI Lifestyle Creator', '#18181b', '#6366f1'),
      register('sheet-front.webp', 'Character Sheet', 'Front Neutral · v1', '#1e1b4b', '#818cf8'),
      register('sheet-happy.webp', 'Character Sheet', 'Warm Smile 3/4 · v1', '#172554', '#38bdf8'),
      register('outfit-linen.webp', 'Wardrobe', 'Cream Linen Set · v1', '#27272a', '#f59e0b'),
      register('loc-kitchen.webp', 'Location', 'Sunlit Minimalist Kitchen', '#1c1917', '#10b981'),
      register('prop-espresso.webp', 'Prop / Product', 'Matte Black Espresso Maker', '#18181b', '#ec4899'),
      register('take-sample.webp', 'Saved Take #1', 'Kling 3.0 · 9:16 Result', '#09090b', '#34d399'),
    ]);

  const sheetFrontItemId = createId('vault');
  const sheetSmileItemId = createId('vault');
  const outfitItemId = createId('vault');
  const kitchenItemId = createId('vault');
  const coffeePropItemId = createId('vault');
  const catItemId = createId('vault');

  const identity = {
    ageRange: '24-year-old Vietnamese woman',
    faceAndHair:
      'soft oval face, warm dark brown eyes, subtle natural freckles, shoulder-length dark chestnut layered hair with wispy bangs, natural light makeup',
    bodyAndBuild: 'slender 165cm build, relaxed natural posture',
    voiceAndPacing: 'warm conversational Vietnamese voice, calm unhurried morning pacing, gentle smile in tone',
    personality: 'Warm, grounded, observant minimalist lifestyle creator who shares realistic daily habits',
    catchphrases: 'Chào buổi sáng mọi người nha · Nhỏ thôi nhưng làm ngày mới nhẹ hẳn',
    filmingStyle: 'natural handheld smartphone vlog aesthetic, soft window daylight, authentic candid framing',
  };

  const persona: Persona = {
    id: personaId,
    name: 'Linh An (Sample)',
    niche: 'Lifestyle & Slow Morning',
    bio: 'Nhân vật mẫu để kiểm thử trọn luồng Persona OS V1: Identity DNA → Media Vault → Daily Timeline → Studio 9:16 → Publishing Matrix.',
    avatarMediaId: avatarId,
    identity,
    defaultCharacterSheetIds: [sheetFrontItemId],
    defaultImageCompiler: DEFAULT_IMAGE_COMPILER,
    defaultVideoCompiler: DEFAULT_VIDEO_COMPILER,
    createdAt: now,
    updatedAt: now,
  };

  const vaultItems: VaultItem[] = [
    {
      id: sheetFrontItemId,
      personaId,
      type: 'character-sheet',
      sheetTag: 'front',
      name: 'Chính diện — Ánh sáng tự nhiên',
      promptDescription: 'front-facing eye-level portrait, relaxed authentic expression, natural daylight skin texture',
      notes: 'Ảnh chuẩn mặc định cho mặt nhân vật',
      referenceImageId: sheetFrontId,
      version: 1,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: sheetSmileItemId,
      personaId,
      type: 'character-sheet',
      sheetTag: 'happy',
      name: 'Biểu cảm vui — Góc 3/4',
      promptDescription: 'three-quarter angle warm candid smile, crinkled eyes, bright approachable energy',
      notes: 'Dùng cho shot Hook hoặc CTA thân thiện',
      referenceImageId: sheetSmileId,
      version: 1,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: outfitItemId,
      personaId,
      type: 'wardrobe',
      name: 'Set Linen Kem Sáng',
      promptDescription: 'relaxed cream oversized linen button-up shirt over white ribbed tank top, minimal gold hoop earrings',
      notes: 'Tủ đồ buổi sáng ở nhà',
      referenceImageId: outfitId,
      version: 1,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: kitchenItemId,
      personaId,
      type: 'location',
      name: 'Góc Bếp Căn Hộ Nắng Sáng',
      promptDescription: 'sunlit minimalist apartment kitchen counter with warm oak wood cabinets, ceramic mugs, potted pothos plant, morning sunlight rays through sheer curtains',
      notes: 'Bối cảnh cố định của căn hộ nhân vật',
      referenceImageId: kitchenId,
      version: 1,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: coffeePropItemId,
      personaId,
      type: 'prop',
      name: 'Máy Pha Cà Phê Espresso Đen Nhám',
      promptDescription: 'compact matte black stainless espresso machine pouring rich golden crema into a clear glass cup',
      notes: 'Sản phẩm affiliate — mới mua ở tập trước',
      referenceImageId: coffeePropId,
      version: 1,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: catItemId,
      personaId,
      type: 'supporting-cast',
      name: 'Mèo Mochi (Anh lông ngắn)',
      promptDescription: 'fluffy cream British Shorthair cat sitting curiously near the sunlit balcony window',
      notes: 'Thú cưng xuất hiện xuyên suốt các vlog ở nhà',
      version: 1,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const yesterdayPublishing = createEmptyPublishingMap();
  yesterdayPublishing.tiktok = {
    status: 'published',
    hook: 'Vừa săn được chiếc máy pha cà phê gọn nhất phòng bếp!',
    caption: 'Tối qua mới unbox xong, sáng mai sẽ test ly espresso đầu tiên cùng mọi người.',
    hashtags: '#slowmorning #unboxing #gocbep',
    postUrl: 'https://www.tiktok.com/@linhan.sample/video/001',
  };
  yesterdayPublishing.instagram = {
    status: 'published',
    hook: 'Góc cà phê tại gia chính thức nâng cấp',
    caption: 'Sáng mai thử pha ly đầu tiên trên chiếc máy đen nhám mới về.',
    hashtags: '#minimalhome #coffeecorner',
    postUrl: 'https://instagram.com/p/sample001',
  };

  const todayMorningPublishing = createEmptyPublishingMap();
  todayMorningPublishing.tiktok = {
    status: 'scheduled',
    hook: 'Ly cà phê đầu tiên từ chiếc máy mới mua hôm qua!',
    caption: 'Thử ngay công thức iced latte 2 phút trước khi bắt đầu ngày làm việc.',
    hashtags: '#morningroutine #icedlatte #linhan',
    scheduledAt: `${today}T08:30`,
  };
  todayMorningPublishing.instagram = {
    status: 'pending',
    hook: 'Morning routine 07:30 cùng góc bếp nắng sớm',
    caption: 'Nhỏ thôi nhưng làm ngày mới nhẹ hẳn. Mọi người uống gì sáng nay?',
    hashtags: '#slowliving #morningcoffee',
  };

  const actYesterday: Activity = {
    id: createId('act'),
    personaId,
    date: yesterday,
    timeSlot: '19:30',
    title: 'Unbox máy pha cà phê mới cho góc bếp',
    summary: 'Mở hộp và đặt máy vào góc bếp gỗ sồi.',
    productionStatus: 'ready',
    aspectRatio: '9:16',
    attachedVaultItemIds: [outfitItemId, kitchenItemId, coffeePropItemId],
    continuityNote:
      'Hôm qua đã unbox máy pha cà phê đen nhám mới. Tập sáng hôm sau sẽ test pha ly espresso đầu tiên tại nhà.',
    shots: [
      {
        id: createId('shot'),
        order: 0,
        role: 'hook',
        title: 'Mở hộp máy pha cà phê trên bàn bếp',
        durationSec: 4,
        characterSheetIds: [sheetSmileItemId],
        vaultItemIds: [],
        cameraAngle: 'medium-shot',
        cameraMotion: 'handheld',
        lighting: 'candlelight-warm',
        action: 'Unboxes the compact matte black espresso machine onto the oak kitchen counter with an excited smile',
        audioDialogue: 'Cuối cùng chiếc máy pha cà phê mình đặt cả tuần cũng về tới nhà rồi!',
        promptOverrides: {},
        createdAt: now - 86_400_000,
        updatedAt: now - 86_400_000,
      },
    ],
    publishing: yesterdayPublishing,
    createdAt: now - 86_400_000,
    updatedAt: now - 86_400_000,
  };

  const actTodayMorning: Activity = {
    id: createId('act'),
    personaId,
    date: today,
    timeSlot: '07:30',
    title: 'Pha ly espresso đầu tiên bằng máy mới',
    summary: 'Nối tiếp tập unbox hôm qua — trải nghiệm pha cà phê sáng bên nắng cửa sổ.',
    productionStatus: 'storyboarding',
    aspectRatio: '9:16',
    attachedVaultItemIds: [outfitItemId, kitchenItemId, coffeePropItemId, catItemId],
    continuityNote:
      'Đã thử pha ly iced latte đầu tiên khá ổn; lần sau sẽ mua thêm hạt rang vừa để test vị chua nhẹ.',
    shots: [
      {
        id: createId('shot'),
        order: 0,
        role: 'hook',
        title: 'Cận cảnh chiết xuất espresso & nụ cười sáng',
        durationSec: 4,
        characterSheetIds: [],
        vaultItemIds: [],
        cameraAngle: 'close-up',
        cameraMotion: 'dolly-in',
        lighting: 'golden-hour',
        lightingNotes: 'warm morning sunbeams across steam rising from the espresso cup',
        action:
          'Presses the espresso button as golden crema pours into the glass cup, then looks up toward the camera with a calm morning smile',
        audioDialogue: 'Chào buổi sáng mọi người nha, hôm nay thử chiếc máy pha cà phê mới unbox hôm qua xem có ổn không!',
        promptOverrides: {},
        selectedTake: {
          id: createId('take'),
          savedAt: now - 3600_000,
          mode: 'video',
          target: DEFAULT_VIDEO_COMPILER,
          promptText:
            '[Subject] Linh An (24-year-old Vietnamese woman, soft oval face, warm dark brown eyes, shoulder-length dark chestnut layered hair), wearing relaxed cream oversized linen button-up shirt over white ribbed tank top.\n[Action & Motion] Presses the espresso button as golden crema pours into the glass cup, then looks up toward the camera with a calm morning smile. Smooth natural handheld motion over 4s.',
          negativePrompt: 'morphing faces, warped anatomy, extra limbs, jittery camera, watermark',
          resultThumbnailMediaId: takeThumbId,
          notes: 'Take mẫu đã khóa tham chiếu v1 — thử đổi ảnh trong Vault để kiểm tra bất biến.',
          snapshot: {
            capturedAt: now - 3600_000,
            personaName: persona.name,
            identity: { ...identity },
            usedVaultItems: [
              {
                itemId: sheetFrontItemId,
                version: 1,
                type: 'character-sheet',
                sheetTag: 'front',
                name: 'Chính diện — Ánh sáng tự nhiên',
                promptDescription:
                  'front-facing eye-level portrait, relaxed authentic expression, natural daylight skin texture',
                referenceImageId: sheetFrontId,
              },
              {
                itemId: outfitItemId,
                version: 1,
                type: 'wardrobe',
                name: 'Set Linen Kem Sáng',
                promptDescription:
                  'relaxed cream oversized linen button-up shirt over white ribbed tank top, minimal gold hoop earrings',
                referenceImageId: outfitId,
              },
              {
                itemId: kitchenItemId,
                version: 1,
                type: 'location',
                name: 'Góc Bếp Căn Hộ Nắng Sáng',
                promptDescription:
                  'sunlit minimalist apartment kitchen counter with warm oak wood cabinets, ceramic mugs, potted pothos plant, morning sunlight rays through sheer curtains',
                referenceImageId: kitchenId,
              },
              {
                itemId: coffeePropItemId,
                version: 1,
                type: 'prop',
                name: 'Máy Pha Cà Phê Espresso Đen Nhám',
                promptDescription:
                  'compact matte black stainless espresso machine pouring rich golden crema into a clear glass cup',
                referenceImageId: coffeePropId,
              },
            ],
          },
        },
        createdAt: now,
        updatedAt: now,
      },
      {
        id: createId('shot'),
        order: 1,
        role: 'body',
        title: 'Đổ sữa yến mạch & Mèo Mochi quan sát',
        durationSec: 5,
        characterSheetIds: [],
        vaultItemIds: [],
        cameraAngle: 'medium-shot',
        cameraMotion: 'handheld',
        lighting: 'natural-daylight',
        action:
          'Pours oat milk slowly into the iced espresso glass creating swirling layers while Mochi the cream British Shorthair cat watches from the windowsill',
        audioDialogue: 'Tiếng đá lách cách nhẹ, mùi cà phê thơm cả góc bếp luôn.',
        promptOverrides: {},
        createdAt: now,
        updatedAt: now,
      },
      {
        id: createId('shot'),
        order: 2,
        role: 'cta',
        title: 'Nhấp ngụm đầu tiên & hỏi khán giả',
        durationSec: 4,
        characterSheetIds: [sheetSmileItemId],
        vaultItemIds: [],
        cameraAngle: 'eye-level',
        cameraMotion: 'static',
        lighting: 'golden-hour',
        action:
          'Takes the first sip of iced latte, nods approvingly with a warm smile directly into the smartphone camera',
        audioDialogue: 'Nhỏ thôi nhưng làm ngày mới nhẹ hẳn. Mọi người thích uống cà phê đậm hay nhiều sữa?',
        promptOverrides: {},
        createdAt: now,
        updatedAt: now,
      },
    ],
    publishing: todayMorningPublishing,
    createdAt: now,
    updatedAt: now,
  };

  const actTodayEvening: Activity = {
    id: createId('act'),
    personaId,
    date: today,
    timeSlot: '19:00',
    title: 'Tâm sự cuối ngày: 3 thói quen giúp bớt quá tải',
    summary: 'Chia sẻ ngắn góc nhìn nhẹ nhàng trước khi ngủ.',
    productionStatus: 'idea',
    aspectRatio: '9:16',
    attachedVaultItemIds: [outfitItemId, kitchenItemId],
    continuityNote: '',
    shots: [
      {
        id: createId('shot'),
        order: 0,
        role: 'hook',
        title: 'Mở đầu hỏi cảm giác cuối ngày',
        durationSec: 4,
        characterSheetIds: [],
        vaultItemIds: [],
        cameraAngle: 'eye-level',
        cameraMotion: 'handheld',
        lighting: 'candlelight-warm',
        action: 'Leans casually at the table holding a warm herbal tea mug, speaking softly to camera',
        audioDialogue: 'Có hôm nào bạn làm rất nhiều việc nhưng tối về vẫn thấy chưa đủ không?',
        promptOverrides: {},
        createdAt: now,
        updatedAt: now,
      },
    ],
    publishing: createEmptyPublishingMap(),
    createdAt: now,
    updatedAt: now,
  };

  return {
    persona,
    vaultItems,
    activities: [actYesterday, actTodayMorning, actTodayEvening],
    mediaRecords,
  };
}
