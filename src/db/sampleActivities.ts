import { DEFAULT_VIDEO_COMPILER, createEmptyPublishingMap } from '../constants/persona';
import type { Activity, IdentityDNA, SavedTake } from '../types/models';
import { createId } from '../utils/id';

export interface SampleActivitiesParams {
  personaId: string;
  personaName: string;
  identity: IdentityDNA;
  now: number;
  today: string;
  yesterday: string;
  tomorrow: string;
  coffeeArcId: string;
  slowEveningArcId: string;
  sheetFrontItemId: string;
  sheetSmileItemId: string;
  outfitItemId: string;
  kitchenItemId: string;
  coffeePropItemId: string;
  catItemId: string;
  sheetFrontId?: string;
  outfitId?: string;
  kitchenId?: string;
  coffeePropId?: string;
  castMochiId?: string;
  take1ThumbId?: string;
  take2ThumbId?: string;
}

export function buildSampleActivities(params: SampleActivitiesParams): Activity[] {
  const {
    personaId,
    personaName,
    identity,
    now,
    today,
    yesterday,
    tomorrow,
    coffeeArcId,
    slowEveningArcId,
    sheetFrontItemId,
    sheetSmileItemId,
    outfitItemId,
    kitchenItemId,
    coffeePropItemId,
    catItemId,
    sheetFrontId,
    outfitId,
    kitchenId,
    coffeePropId,
    castMochiId,
    take1ThumbId,
    take2ThumbId,
  } = params;

  const yesterdayPublishing = createEmptyPublishingMap();
  yesterdayPublishing.tiktok = {
    status: 'published',
    hook: 'Vừa săn được chiếc máy pha cà phê gọn nhất phòng bếp!',
    caption: 'Tối qua mới unbox xong, sáng mai sẽ test ly espresso đầu tiên cùng mọi người.',
    hashtags: '#slowmorning #unboxing #gocbep',
    postUrl: 'https://www.tiktok.com/@linhan.sample/video/001',
    performance: {
      views: 48200,
      likes: 3420,
      comments: 148,
      shares: 215,
      saves: 890,
      affiliateOrders: 19,
      revenueNote: '1.140k hoa hồng TikTok Shop',
      notes: 'Góc quay cận cảnh lúc bóc máy + ánh đèn ấm kéo retention 3s đầu đạt 71%.',
      updatedAt: now - 40_000_000,
    },
  };
  yesterdayPublishing.instagram = {
    status: 'published',
    hook: 'Góc cà phê tại gia chính thức nâng cấp',
    caption: 'Sáng mai thử pha ly đầu tiên trên chiếc máy đen nhám mới về.',
    hashtags: '#minimalhome #coffeecorner',
    postUrl: 'https://instagram.com/p/sample001',
    performance: {
      views: 16400,
      likes: 1210,
      comments: 42,
      shares: 95,
      saves: 410,
      affiliateOrders: 6,
      notes: 'Tỉ lệ Save cao nhờ set Linen kem hài hòa với tông bếp gỗ sồi.',
      updatedAt: now - 36_000_000,
    },
  };

  const todayMorningPublishing = createEmptyPublishingMap();
  todayMorningPublishing.tiktok = {
    status: 'pending',
    hook: 'Ly cà phê đầu tiên từ chiếc máy mới mua hôm qua!',
    caption: 'Thử ngay công thức iced latte 2 phút trước khi bắt đầu ngày làm việc.',
    hashtags: '#morningroutine #icedlatte #linhan',
    scheduledAt: new Date(today + 'T08:30').toISOString(),
  };
  todayMorningPublishing.instagram = {
    status: 'pending',
    hook: 'Morning routine 07:30 cùng góc bếp nắng sớm',
    caption: 'Nhỏ thôi nhưng làm ngày mới nhẹ hẳn. Mọi người uống gì sáng nay?',
    hashtags: '#slowliving #morningcoffee',
  };

  const sampleSnapshot = {
    capturedAt: now - 3600_000,
    personaName,
    identity: { ...identity },
    usedVaultItems: [
      {
        itemId: sheetFrontItemId,
        version: 1,
        type: 'character-sheet' as const,
        sheetTag: 'front' as const,
        name: 'Chính diện — Ánh sáng tự nhiên',
        promptDescription:
          'front-facing eye-level portrait, relaxed authentic expression, natural daylight skin texture',
        referenceImageId: sheetFrontId,
      },
      {
        itemId: outfitItemId,
        version: 1,
        type: 'wardrobe' as const,
        name: 'Set Linen Kem Sáng',
        promptDescription:
          'relaxed cream oversized linen button-up shirt over white ribbed tank top, minimal gold hoop earrings',
        referenceImageId: outfitId,
      },
      {
        itemId: kitchenItemId,
        version: 1,
        type: 'location' as const,
        name: 'Góc Bếp Căn Hộ Nắng Sáng',
        promptDescription:
          'sunlit minimalist apartment kitchen counter with warm oak wood cabinets, ceramic mugs, potted pothos plant, morning sunlight rays through sheer curtains',
        referenceImageId: kitchenId,
      },
      {
        itemId: coffeePropItemId,
        version: 1,
        type: 'prop' as const,
        name: 'Máy Pha Cà Phê Espresso Đen Nhám',
        promptDescription:
          'compact matte black stainless espresso machine pouring rich golden crema into a clear glass cup',
        referenceImageId: coffeePropId,
      },
    ],
  };

  const take1: SavedTake = {
    id: createId('take'),
    label: 'Take 1',
    isFinal: false,
    savedAt: now - 7200_000,
    mode: 'video',
    target: DEFAULT_VIDEO_COMPILER,
    promptText:
      '[Subject] Linh An (24-year-old Vietnamese woman), wearing cream linen set.\n[Action & Motion] Presses espresso button in morning kitchen, soft handheld drift.',
    negativePrompt: 'morphing faces, warped anatomy, watermark',
    resultThumbnailMediaId: take1ThumbId,
    notes: 'Ánh sáng hơi gắt ở nền cửa sổ — giữ làm bản so sánh.',
    snapshot: sampleSnapshot,
  };

  const take2Final: SavedTake = {
    id: createId('take'),
    label: 'Take 2',
    isFinal: true,
    savedAt: now - 3600_000,
    mode: 'video',
    target: DEFAULT_VIDEO_COMPILER,
    promptText:
      '[Subject] Linh An (24-year-old Vietnamese woman, soft oval face, warm dark brown eyes, shoulder-length dark chestnut layered hair), wearing relaxed cream oversized linen button-up shirt over white ribbed tank top.\n[Action & Motion] Presses the espresso button as golden crema pours into the glass cup, then looks up toward the camera with a calm morning smile. Smooth natural handheld motion over 4s.',
    negativePrompt: 'morphing faces, warped anatomy, extra limbs, jittery camera, watermark',
    resultThumbnailMediaId: take2ThumbId,
    notes: 'Bản chốt Final — mặt nhất quán, hơi nước ngược nắng rất tự nhiên.',
    snapshot: sampleSnapshot,
  };

  const actYesterday: Activity = {
    id: createId('act'),
    personaId,
    date: yesterday,
    timeSlot: '19:30',
    title: 'Unbox máy pha cà phê mới cho góc bếp',
    summary: 'Mở hộp và đặt máy vào góc bếp gỗ sồi.',
    storyArcId: coffeeArcId,
    productionStatus: 'post-production',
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
        keyframeImageId: coffeePropId,
        characterSheetIds: [sheetSmileItemId],
        vaultItemIds: [],
        cameraAngle: 'medium-shot',
        cameraMotion: 'handheld',
        lighting: 'candlelight-warm',
        action:
          'Unboxes the compact matte black espresso machine onto the oak kitchen counter with an excited smile',
        audioDialogue:
          'Cuối cùng chiếc máy pha cà phê mình đặt cả tuần cũng về tới nhà rồi!',
        promptOverrides: {},
        takes: [],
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
    storyArcId: coffeeArcId,
    productionStatus: 'generating',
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
        keyframeImageId: take1ThumbId,
        characterSheetIds: [],
        vaultItemIds: [],
        cameraAngle: 'close-up',
        cameraMotion: 'dolly-in',
        lighting: 'golden-hour',
        lightingNotes: 'warm morning sunbeams across steam rising from the espresso cup',
        action:
          'Presses the espresso button as golden crema pours into the glass cup, then looks up toward the camera with a calm morning smile',
        audioDialogue:
          'Chào buổi sáng mọi người nha, hôm nay thử chiếc máy pha cà phê mới unbox hôm qua xem có ổn không!',
        promptOverrides: {},
        takes: [take1, take2Final],
        selectedTake: take2Final,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: createId('shot'),
        order: 1,
        role: 'body',
        title: 'Đổ sữa yến mạch & Mèo Mochi quan sát',
        durationSec: 5,
        keyframeImageId: castMochiId,
        characterSheetIds: [],
        vaultItemIds: [],
        cameraAngle: 'medium-shot',
        cameraMotion: 'handheld',
        lighting: 'natural-daylight',
        action:
          'Pours oat milk slowly into the iced espresso glass creating swirling layers while Mochi the cream British Shorthair cat watches from the windowsill',
        audioDialogue: 'Tiếng đá lách cách nhẹ, mùi cà phê thơm cả góc bếp luôn.',
        promptOverrides: {},
        takes: [],
        createdAt: now,
        updatedAt: now,
      },
      {
        id: createId('shot'),
        order: 2,
        role: 'cta',
        title: 'Nhấp ngụm đầu tiên & hỏi khán giả',
        durationSec: 4,
        keyframeImageId: take2ThumbId,
        characterSheetIds: [sheetSmileItemId],
        vaultItemIds: [],
        cameraAngle: 'eye-level',
        cameraMotion: 'static',
        lighting: 'golden-hour',
        action:
          'Takes the first sip of iced latte, nods approvingly with a warm smile directly into the smartphone camera',
        audioDialogue:
          'Nhỏ thôi nhưng làm ngày mới nhẹ hẳn. Mọi người thích uống cà phê đậm hay nhiều sữa?',
        promptOverrides: {},
        takes: [],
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
    storyArcId: slowEveningArcId,
    productionStatus: 'storyboarding',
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
        keyframeImageId: sheetFrontId,
        characterSheetIds: [],
        vaultItemIds: [],
        cameraAngle: 'eye-level',
        cameraMotion: 'handheld',
        lighting: 'candlelight-warm',
        action:
          'Leans casually at the table holding a warm herbal tea mug, speaking softly to camera',
        audioDialogue:
          'Có hôm nào bạn làm rất nhiều việc nhưng tối về vẫn thấy chưa đủ không?',
        promptOverrides: {},
        takes: [],
        createdAt: now,
        updatedAt: now,
      },
    ],
    publishing: createEmptyPublishingMap(),
    createdAt: now,
    updatedAt: now,
  };

  const actTomorrow: Activity = {
    id: createId('act'),
    personaId,
    date: tomorrow,
    timeSlot: '08:00',
    title: 'Test hạt rang vừa + công thức Cold Foam 30 giây',
    summary: 'Nối tiếp ghi chú continuity từ tập thử espresso đầu tiên.',
    storyArcId: coffeeArcId,
    productionStatus: 'idea',
    aspectRatio: '9:16',
    attachedVaultItemIds: [outfitItemId, kitchenItemId, coffeePropItemId],
    continuityNote: '',
    shots: [
      {
        id: createId('shot'),
        order: 0,
        role: 'hook',
        title: 'Mở gói hạt rang vừa & đánh bọt lạnh',
        durationSec: 4,
        keyframeImageId: coffeePropId,
        characterSheetIds: [],
        vaultItemIds: [],
        cameraAngle: 'close-up',
        cameraMotion: 'handheld',
        lighting: 'natural-daylight',
        action: 'Opens a fresh bag of medium-roast coffee beans on the sunlit oak counter',
        audioDialogue: 'Hôm qua hứa test hạt rang vừa, sáng nay thử luôn món cold foam 30 giây nhé!',
        promptOverrides: {},
        takes: [],
        createdAt: now,
        updatedAt: now,
      },
    ],
    publishing: createEmptyPublishingMap(),
    createdAt: now,
    updatedAt: now,
  };

  return [actYesterday, actTodayMorning, actTodayEvening, actTomorrow];
}
