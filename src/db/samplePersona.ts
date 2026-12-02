import { DEFAULT_IMAGE_COMPILER, DEFAULT_VIDEO_COMPILER } from '../constants/persona';
import type {
  Activity,
  ContinuityEntry,
  MediaRecord,
  Persona,
  RoutineTemplate,
  StoryArc,
  VaultItem,
} from '../types/models';
import { getTodayDateString, shiftDateString } from '../utils/format';
import { createId } from '../utils/id';
import { buildSampleActivities } from './sampleActivities';

export interface SamplePersonaBundle {
  persona: Persona;
  vaultItems: VaultItem[];
  activities: Activity[];
  storyArcs: StoryArc[];
  continuityEntries: ContinuityEntry[];
  routineTemplates: RoutineTemplate[];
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
  ctx.fillText('PERSONA OS · SAMPLE REF', 48, height - 56);

  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/webp', 0.85);
  });
}

async function fetchSampleAssetBlob(fileName: string): Promise<Blob | null> {
  if (typeof fetch === 'undefined' || typeof window === 'undefined') return null;
  try {
    const res = await fetch(`/samples/${fileName}`);
    if (!res.ok) return null;
    const blob = await res.blob();
    return blob.size > 0 && blob.type.startsWith('image/') ? blob : null;
  } catch {
    return null;
  }
}

async function makeSampleMedia(
  personaId: string,
  fileName: string,
  title: string,
  subtitle: string,
  bgHex: string,
  accentHex: string,
): Promise<MediaRecord | undefined> {
  const blob =
    (await fetchSampleAssetBlob(fileName)) ??
    (await generatePlaceholderBlob(title, subtitle, bgHex, accentHex));
  if (!blob) return undefined;
  return {
    id: createId('media'),
    personaId,
    blob,
    mimeType: blob.type || 'image/jpeg',
    fileName,
    width: 540,
    height: 960,
    sizeBytes: blob.size,
    createdAt: Date.now(),
  };
}

/**
 * Tạo 1 Persona mẫu hoàn chỉnh phục vụ kiểm thử toàn luồng V2
 * (Story Arcs, Continuity Log, Routine Templates, Multi-Take, Performance Notes).
 */
export async function buildSamplePersonaBundle(): Promise<SamplePersonaBundle> {
  const now = Date.now();
  const today = getTodayDateString();
  const yesterday = shiftDateString(today, -1);
  const tomorrow = shiftDateString(today, 1);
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

  const [
    avatarId,
    sheetFrontId,
    sheetSmileId,
    outfitId,
    kitchenId,
    coffeePropId,
    castMochiId,
    take1ThumbId,
    take2ThumbId,
  ] = await Promise.all([
    register('linh-avatar.jpg', 'Linh An', 'AI Lifestyle Creator', '#18181b', '#06b6d4'),
    register('sheet-front.jpg', 'Character Sheet', 'Front Neutral · v1', '#083344', '#22d3ee'),
    register('sheet-happy.jpg', 'Character Sheet', 'Warm Smile 3/4 · v1', '#172554', '#38bdf8'),
    register('outfit-linen.jpg', 'Wardrobe', 'Cream Linen Set · v1', '#27272a', '#f59e0b'),
    register('loc-kitchen.jpg', 'Location', 'Sunlit Minimalist Kitchen', '#1c1917', '#10b981'),
    register('prop-espresso.jpg', 'Prop / Product', 'Matte Black Espresso Maker', '#18181b', '#ec4899'),
    register('cast-mochi.jpg', 'Supporting Cast', 'Mochi · British Shorthair', '#18181b', '#a855f7'),
    register('take-1-draft.jpg', 'Take 1 · Draft', 'Kling 3.0 · Test Lighting', '#18181b', '#f59e0b'),
    register('take-2-final.jpg', 'Take 2 · Final', 'Kling 3.0 · 9:16 Approved', '#09090b', '#34d399'),
  ]);

  const sheetFrontItemId = createId('vault');
  const sheetSmileItemId = createId('vault');
  const outfitItemId = createId('vault');
  const kitchenItemId = createId('vault');
  const coffeePropItemId = createId('vault');
  const catItemId = createId('vault');

  const coffeeArcId = createId('arc');
  const slowEveningArcId = createId('arc');

  const identity = {
    ageRange: '24-year-old Vietnamese woman',
    faceAndHair:
      'soft oval face, warm dark brown eyes, subtle natural freckles, shoulder-length dark chestnut layered hair with wispy bangs, natural light makeup',
    bodyAndBuild: 'slender 165cm build, relaxed natural posture',
    voiceAndPacing:
      'warm conversational Vietnamese voice, calm unhurried morning pacing, gentle smile in tone',
    personality:
      'Warm, grounded, observant minimalist lifestyle creator who shares realistic daily habits',
    catchphrases: 'Chào buổi sáng mọi người nha · Nhỏ thôi nhưng làm ngày mới nhẹ hẳn',
    filmingStyle:
      'natural handheld smartphone vlog aesthetic, soft window daylight, authentic candid framing',
  };

  const persona: Persona = {
    id: personaId,
    name: 'Linh An (Sample)',
    niche: 'Lifestyle & Slow Morning',
    bio: 'Nhân vật mẫu trọn luồng: Identity DNA → Story Arcs & Continuity Log → Calendar/Kanban/Routines → Multi-Take Studio → AI Copilot & Team Workflow → Performance Insights.',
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
      promptDescription:
        'front-facing eye-level portrait, relaxed authentic expression, natural daylight skin texture',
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
      promptDescription:
        'three-quarter angle warm candid smile, crinkled eyes, bright approachable energy',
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
      promptDescription:
        'relaxed cream oversized linen button-up shirt over white ribbed tank top, minimal gold hoop earrings',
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
      promptDescription:
        'sunlit minimalist apartment kitchen counter with warm oak wood cabinets, ceramic mugs, potted pothos plant, morning sunlight rays through sheer curtains',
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
      promptDescription:
        'compact matte black stainless espresso machine pouring rich golden crema into a clear glass cup',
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
      promptDescription:
        'fluffy cream British Shorthair cat sitting curiously near the sunlit balcony window',
      notes: 'Thú cưng xuất hiện xuyên suốt các vlog ở nhà',
      referenceImageId: castMochiId,
      version: 1,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const storyArcs: StoryArc[] = [
    {
      id: coffeeArcId,
      personaId,
      title: '14 Ngày Tự Pha Cà Phê Tại Nhà',
      description:
        'Tuyến chuyện từ lúc unbox máy pha cà phê đen nhám đến lúc thử 5 công thức iced latte và review thật kèm link affiliate.',
      status: 'active',
      color: 'amber',
      startDate: yesterday,
      createdAt: now - 86_400_000,
      updatedAt: now,
    },
    {
      id: slowEveningArcId,
      personaId,
      title: 'Nhật Ký Tối Chậm & Cân Bằng',
      description:
        'Chuỗi chia sẻ nhẹ nhàng 19:00 hàng tuần giúp khán giả trẻ giảm quá tải cuối ngày.',
      status: 'active',
      color: 'indigo',
      startDate: today,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const continuityEntries: ContinuityEntry[] = [
    {
      id: createId('mem'),
      personaId,
      date: shiftDateString(today, -3),
      storyArcId: coffeeArcId,
      title: 'Đặt mua máy pha espresso mini cho góc bếp',
      content:
        'Linh An quyết định bỏ thói quen mua cà phê ngoài mỗi sáng và đặt một chiếc máy pha espresso đen nhám nhỏ gọn về tự pha.',
      createdAt: now - 3 * 86_400_000,
      updatedAt: now - 3 * 86_400_000,
    },
  ];

  const routineTemplates: RoutineTemplate[] = [
    {
      id: createId('routine'),
      personaId,
      title: 'Morning Coffee & Slow Check-in',
      summary: 'Khung 07:30 cố định T2/T4/T6 tại góc bếp nắng sáng cùng mèo Mochi.',
      timeSlot: '07:30',
      weekdays: [1, 3, 5],
      aspectRatio: '9:16',
      storyArcId: coffeeArcId,
      attachedVaultItemIds: [outfitItemId, kitchenItemId, coffeePropItemId, catItemId],
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: createId('routine'),
      personaId,
      title: 'Tâm sự tối chậm 19:00',
      summary: 'Chia sẻ thói quen buổi tối nhẹ nhàng thứ 3 & thứ 7.',
      timeSlot: '19:00',
      weekdays: [2, 6],
      aspectRatio: '9:16',
      storyArcId: slowEveningArcId,
      attachedVaultItemIds: [outfitItemId, kitchenItemId],
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const activities = buildSampleActivities({
    personaId,
    personaName: persona.name,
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
  });

  return {
    persona,
    vaultItems,
    activities,
    storyArcs,
    continuityEntries,
    routineTemplates,
    mediaRecords,
  };
}
