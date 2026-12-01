import type { ActivityShot, AspectRatio, LightingStyle } from '../../types/models';

const LIGHTING_PALETTES: Record<LightingStyle, [string, string, string]> = {
  'natural-daylight': ['#0f172a', '#1e3a5f', '#38bdf8'],
  'golden-hour': ['#27160c', '#7c2d12', '#f59e0b'],
  'blue-hour': ['#090d24', '#1e1b4b', '#6366f1'],
  'neon-cyberpunk': ['#120524', '#4c1d95', '#ec4899'],
  'moody-chiaroscuro': ['#09090b', '#27272a', '#a1a1aa'],
  'soft-overcast': ['#111827', '#334155', '#94a3b8'],
  'studio-three-point': ['#09090b', '#1e1b4b', '#818cf8'],
  'backlit-silhouette': ['#1c1917', '#57534e', '#fbbf24'],
  'candlelight-warm': ['#1f1008', '#78350f', '#fb923c'],
  'harsh-noir': ['#030712', '#18181b', '#e4e4e7'],
};

function resolveDimensions(aspectRatio: AspectRatio): { width: number; height: number } {
  if (aspectRatio === '16:9') return { width: 960, height: 540 };
  if (aspectRatio === '1:1') return { width: 720, height: 720 };
  if (aspectRatio === '2.39:1') return { width: 960, height: 402 };
  return { width: 540, height: 960 };
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

/**
 * Generates a stylized procedural storyboard WebP frame locally (0-key sandbox mode)
 * so the entire Autonomous Studio pipeline can run and freeze real ReferenceSnapshots offline.
 */
export async function renderMockStoryboardFrame(params: {
  personaName: string;
  activityTitle: string;
  shot: ActivityShot;
  aspectRatio: AspectRatio;
  mode: 'image' | 'video';
  assetNames: string[];
}): Promise<{ blob: Blob; width: number; height: number; fileName: string }> {
  const { width, height } = resolveDimensions(params.aspectRatio);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('Canvas 2D context unavailable for mock storyboard renderer.');
  }

  const [bgStart, bgMid, accent] =
    LIGHTING_PALETTES[params.shot.lighting] ?? LIGHTING_PALETTES['natural-daylight'];

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, bgStart);
  grad.addColorStop(0.55, bgMid);
  grad.addColorStop(1, '#09090b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle rule-of-thirds composition grid
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  for (let i = 1; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo((width / 3) * i, 0);
    ctx.lineTo((width / 3) * i, height);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, (height / 3) * i);
    ctx.lineTo(width, (height / 3) * i);
    ctx.stroke();
  }

  // Framing corner brackets
  const pad = 28;
  const corner = 24;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.5;
  const corners: Array<[number, number, number, number]> = [
    [pad, pad, 1, 1],
    [width - pad, pad, -1, 1],
    [pad, height - pad, 1, -1],
    [width - pad, height - pad, -1, -1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * corner, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + dy * corner);
    ctx.stroke();
  }

  // Top HUD Badge
  ctx.fillStyle = 'rgba(9, 9, 11, 0.72)';
  ctx.fillRect(pad + 10, pad + 14, width - (pad + 10) * 2, 54);
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  ctx.strokeRect(pad + 10, pad + 14, width - (pad + 10) * 2, 54);

  ctx.fillStyle = accent;
  ctx.font = 'bold 13px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(
    `${params.mode.toUpperCase()} AUTO-TAKE · ${params.shot.role.toUpperCase()} · ${params.shot.durationSec}s`,
    pad + 24,
    pad + 37,
  );
  ctx.fillStyle = '#e4e4e7';
  ctx.font = '600 13px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    `${params.personaName} — ${params.activityTitle.slice(0, 34)}`,
    pad + 24,
    pad + 57,
  );

  // Center silhouette ring representing subject framing
  const centerX = width / 2;
  const centerY = height * 0.44;
  ctx.beginPath();
  ctx.arc(centerX, centerY, Math.min(width, height) * 0.16, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
  ctx.fillText(`SHOT ${params.shot.order + 1}`, centerX, centerY - 6);
  ctx.fillStyle = '#d4d4d8';
  ctx.font = '500 13px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(`${params.shot.cameraAngle} / ${params.shot.cameraMotion}`, centerX, centerY + 18);
  ctx.textAlign = 'left';

  // Bottom Storyboard Card
  const cardHeight = 220;
  const cardY = height - pad - cardHeight - 10;
  ctx.fillStyle = 'rgba(9, 9, 11, 0.84)';
  ctx.fillRect(pad + 10, cardY, width - (pad + 10) * 2, cardHeight);
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.strokeRect(pad + 10, cardY, width - (pad + 10) * 2, cardHeight);

  const textX = pad + 26;
  const maxTextWidth = width - (pad + 26) * 2;
  let y = cardY + 30;

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
  ctx.fillText(params.shot.title.slice(0, 42), textX, y);
  y += 26;

  ctx.fillStyle = '#d4d4d8';
  ctx.font = '400 13px system-ui, -apple-system, sans-serif';
  const actionLines = wrapCanvasText(
    ctx,
    params.shot.action || 'Autonomous storyboard composition.',
    maxTextWidth,
    3,
  );
  for (const line of actionLines) {
    ctx.fillText(line, textX, y);
    y += 19;
  }

  if (params.shot.audioDialogue.trim()) {
    y += 8;
    ctx.fillStyle = accent;
    ctx.font = 'italic 12px system-ui, -apple-system, sans-serif';
    const dialogueLines = wrapCanvasText(ctx, `"${params.shot.audioDialogue.trim()}"`, maxTextWidth, 2);
    for (const line of dialogueLines) {
      ctx.fillText(line, textX, y);
      y += 17;
    }
  }

  if (params.assetNames.length > 0) {
    ctx.fillStyle = '#a1a1aa';
    ctx.font = '500 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(
      `VAULT: ${params.assetNames.slice(0, 3).join(' · ').slice(0, 52)}`,
      textX,
      cardY + cardHeight - 16,
    );
  }

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) resolve(result);
        else reject(new Error('Failed to encode mock storyboard WebP.'));
      },
      'image/webp',
      0.86,
    );
  });

  const fileName = `auto-${params.mode}-shot${params.shot.order + 1}-${Date.now()}.webp`;
  return { blob, width, height, fileName };
}
