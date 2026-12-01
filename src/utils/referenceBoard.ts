import { getMediaRecord } from '../db/mediaService';
import { getShotTakes, resolveEffectiveVaultItems } from '../store/helpers';
import type { Activity, ActivityShot, Persona, VaultItem, VaultItemType } from '../types/models';
import { buildCompilerReferenceSlots } from './compilers/helpers';

export type ReferenceBoardSource = 'persona-default' | 'activity' | 'shot-override';

export interface ReferenceBoardSlot {
  slot: string;
  item: VaultItem;
  source: ReferenceBoardSource;
}

export interface VideoWebhookGateResult {
  ready: boolean;
  sourceImageUrl: string | null;
  missing: Array<'image' | 'prompt' | 'action' | 'negativePrompt'>;
}

export interface ImageWebhookGateResult {
  ready: boolean;
  missing: Array<'prompt' | 'negativePrompt'>;
}

export interface CompositeBoardPayload {
  kind: 'composite-board';
  mimeType: 'image/jpeg';
  dataUrl: string;
  url: null;
  slots: Array<{
    slot: string;
    type: VaultItemType;
    name: string;
  }>;
}

/** Xây danh sách slot @Ref1..@RefN đang hiệu lực cho một Shot kèm nguồn gắn */
export function buildReferenceBoardSlots(
  persona: Persona,
  activity: Activity,
  shot: ActivityShot,
  vaultItems: VaultItem[],
): ReferenceBoardSlot[] {
  const effective = resolveEffectiveVaultItems(persona, activity, shot, vaultItems);
  const orderedSlots = buildCompilerReferenceSlots(effective);
  const activitySet = new Set(activity.attachedVaultItemIds);
  const shotCustomSheets = new Set(shot.characterSheetIds);
  const hasCustomSheets = shot.characterSheetIds.length > 0;

  return orderedSlots.map(({ slot, item }) => {
    let source: ReferenceBoardSource = 'activity';
    if (item.type === 'character-sheet') {
      source = hasCustomSheets && shotCustomSheets.has(item.id)
        ? 'shot-override'
        : 'persona-default';
    } else if (activitySet.has(item.id)) {
      source = 'activity';
    } else {
      source = 'shot-override';
    }
    return { slot, item, source };
  });
}

/** Tìm URL ảnh R2 đã lưu & ưu tiên bản Final trên Shot */
export function resolveApprovedRemoteImageUrl(shot: ActivityShot): string | null {
  if (shot.remoteKeyframeUrl && /^https?:\/\//i.test(shot.remoteKeyframeUrl.trim())) {
    return shot.remoteKeyframeUrl.trim();
  }
  const takes = getShotTakes(shot);
  const finalImageTake = takes.find(
    (t) => t.mode === 'image' && t.isFinal && t.remoteMediaUrl && /^https?:\/\//i.test(t.remoteMediaUrl),
  );
  if (finalImageTake?.remoteMediaUrl) {
    return finalImageTake.remoteMediaUrl.trim();
  }
  const latestImageTake = [...takes]
    .reverse()
    .find((t) => t.mode === 'image' && t.remoteMediaUrl && /^https?:\/\//i.test(t.remoteMediaUrl));
  return latestImageTake?.remoteMediaUrl?.trim() ?? null;
}

/** Gate 1: Kiểm tra script ảnh trước khi gọi GPT Image Webhook */
export function validateShotForImageWebhook(
  compiledPrompt: string,
  negativePrompt?: string,
): ImageWebhookGateResult {
  const missing: ImageWebhookGateResult['missing'] = [];
  if (!compiledPrompt.trim()) missing.push('prompt');
  if (!negativePrompt?.trim()) missing.push('negativePrompt');
  return {
    ready: missing.length === 0,
    missing,
  };
}

/**
 * Gate 2 (Hard Gate): Chỉ cho phép gọi Meta AI Video Webhook khi Shot có:
 * 1. Đúng 1 ảnh R2 đã lưu ở app (từ GPT), VÀ
 * 2. Script đầy đủ (compiledPrompt + action + negativePrompt bắt buộc).
 */
export function validateShotForVideoWebhook(
  shot: ActivityShot,
  compiledVideoPrompt: string,
  negativePrompt?: string,
): VideoWebhookGateResult {
  const sourceImageUrl = resolveApprovedRemoteImageUrl(shot);
  const missing: VideoWebhookGateResult['missing'] = [];

  if (!sourceImageUrl) missing.push('image');
  if (!compiledVideoPrompt.trim()) missing.push('prompt');
  if (!shot.action.trim()) missing.push('action');
  if (!negativePrompt?.trim()) missing.push('negativePrompt');

  return {
    ready: missing.length === 0,
    sourceImageUrl,
    missing,
  };
}

const TYPE_BADGE_COLORS: Record<VaultItemType, string> = {
  'character-sheet': '#4f46e5',
  wardrobe: '#059669',
  location: '#0284c7',
  prop: '#d97706',
  'supporting-cast': '#9333ea',
};

const TYPE_SHORT_BADGE_LABELS: Record<VaultItemType, string> = {
  'character-sheet': 'CHARACTER',
  wardrobe: 'OUTFIT',
  location: 'LOCATION',
  prop: 'PROP',
  'supporting-cast': 'CAST',
};

async function loadImageFromBlob(blob: Blob): Promise<HTMLImageElement | null> {
  if (typeof Image === 'undefined') return null;
  const objectUrl = URL.createObjectURL(blob);
  try {
    return await new Promise<HTMLImageElement | null>((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = objectUrl;
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = w / Math.max(1, h);
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (imgRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / boxRatio;
    sy = (img.naturalHeight - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

/**
 * Kết xuất đúng 1 ảnh Composite Reference Sheet (1280×720 JPEG) từ các slot có ảnh
 * bằng Canvas 2D thuần (0 thư viện ngoài) để tải về hoặc gửi sang GPT Image Webhook.
 */
export async function buildCompositeReferenceBoardPayload(params: {
  persona: Persona;
  activity: Activity;
  shot: ActivityShot;
  shotCode: string;
  slots: ReferenceBoardSlot[];
}): Promise<CompositeBoardPayload | null> {
  if (typeof document === 'undefined') return null;

  const visualSlots = params.slots
    .filter((s) => Boolean(s.item.referenceImageId))
    .slice(0, 6);
  if (visualSlots.length === 0) return null;

  const loaded: Array<{ slot: ReferenceBoardSlot; img: HTMLImageElement }> = [];
  for (const slot of visualSlots) {
    const mediaId = slot.item.referenceImageId;
    if (!mediaId) continue;
    const record = await getMediaRecord(mediaId);
    if (!record) continue;
    const img = await loadImageFromBlob(record.blob);
    if (img) {
      loaded.push({ slot, img });
    }
  }
  if (loaded.length === 0) return null;

  const width = 1280;
  const height = 720;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Dark studio background
  ctx.fillStyle = '#09090b';
  ctx.fillRect(0, 0, width, height);

  // Header bar
  const pad = 28;
  const headerH = 44;
  const footerH = 38;
  ctx.fillStyle = '#18181b';
  drawRoundedRect(ctx, pad, pad, width - pad * 2, headerH, 10);
  ctx.fill();
  ctx.strokeStyle = '#27272a';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#f4f4f5';
  ctx.font = '600 15px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    `PERSONA OS · REFERENCE BOARD · ${params.persona.name.toUpperCase()}`,
    pad + 16,
    pad + headerH / 2,
  );

  const metaRight = `${params.shotCode} · ${params.activity.aspectRatio} · ${loaded.length} REF${loaded.length > 1 ? 'S' : ''}`;
  ctx.fillStyle = '#a1a1aa';
  ctx.font = '500 13px ui-monospace, SFMono-Regular, Menlo, monospace';
  const rightW = ctx.measureText(metaRight).width;
  ctx.fillText(metaRight, width - pad - 16 - rightW, pad + headerH / 2);

  // Main grid area
  const gridTop = pad + headerH + 16;
  const gridHeight = height - gridTop - footerH - pad - 14;
  const gridWidth = width - pad * 2;
  const gap = 14;

  const count = loaded.length;
  const cols = count === 1 ? 1 : count <= 4 ? 2 : 3;
  const rows = Math.ceil(count / cols);
  const cellW = (gridWidth - gap * (cols - 1)) / cols;
  const cellH = (gridHeight - gap * (rows - 1)) / rows;

  loaded.forEach(({ slot, img }, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    const x = pad + col * (cellW + gap);
    const y = gridTop + row * (cellH + gap);

    ctx.save();
    drawRoundedRect(ctx, x, y, cellW, cellH, 12);
    ctx.clip();
    ctx.fillStyle = '#18181b';
    ctx.fillRect(x, y, cellW, cellH);
    drawImageCover(ctx, img, x, y, cellW, cellH);

    // Subtle bottom gradient for item name legibility
    const grad = ctx.createLinearGradient(x, y + cellH - 54, x, y + cellH);
    grad.addColorStop(0, 'rgba(9, 9, 11, 0)');
    grad.addColorStop(1, 'rgba(9, 9, 11, 0.86)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y + cellH - 54, cellW, 54);

    // Top-left @Ref pill badge
    const badgeText = `${slot.slot} · ${TYPE_SHORT_BADGE_LABELS[slot.item.type]}`;
    ctx.font = '700 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    const badgeW = ctx.measureText(badgeText).width + 20;
    const badgeH = 26;
    ctx.fillStyle = TYPE_BADGE_COLORS[slot.item.type];
    drawRoundedRect(ctx, x + 12, y + 12, badgeW, badgeH, 999);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, x + 22, y + 12 + badgeH / 2);

    // Bottom item name
    ctx.fillStyle = '#f4f4f5';
    ctx.font = '600 13px system-ui, -apple-system, sans-serif';
    ctx.fillText(slot.item.name.slice(0, 44), x + 14, y + cellH - 18);
    ctx.restore();

    // Crisp tile border
    drawRoundedRect(ctx, x, y, cellW, cellH, 12);
    ctx.strokeStyle = '#3f3f46';
    ctx.lineWidth = 1;
    ctx.stroke();
  });

  // Footer strip
  const footerY = height - pad - footerH;
  ctx.fillStyle = '#18181b';
  drawRoundedRect(ctx, pad, footerY, width - pad * 2, footerH, 8);
  ctx.fill();
  ctx.strokeStyle = '#27272a';
  ctx.stroke();

  const footerText = `${params.activity.title} · ${params.shot.title} · ${params.shot.lighting}`;
  ctx.fillStyle = '#d4d4d8';
  ctx.font = '500 12px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textBaseline = 'middle';
  ctx.fillText(footerText.slice(0, 110), pad + 14, footerY + footerH / 2);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
  return {
    kind: 'composite-board',
    mimeType: 'image/jpeg',
    dataUrl,
    url: null,
    slots: loaded.map(({ slot }) => ({
      slot: slot.slot,
      type: slot.item.type,
      name: slot.item.name,
    })),
  };
}

export function triggerDataUrlDownload(dataUrl: string, fileName: string): void {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
