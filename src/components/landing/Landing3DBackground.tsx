import { useEffect, useRef } from 'react';

interface Landing3DBackgroundProps {
  paused: boolean;
}

interface StarNode {
  x: number;
  y: number;
  z: number;
  baseRadius: number;
  hue: 'indigo' | 'violet' | 'sky';
  phase: number;
}

const NODE_COUNT = 54;
const FOV = 520;

function createNodes(): StarNode[] {
  const hues: Array<StarNode['hue']> = ['indigo', 'violet', 'sky'];
  const nodes: StarNode[] = [];
  for (let i = 0; i < NODE_COUNT; i += 1) {
    // Distribute in a balanced 3D cylinder/sphere around center
    const angle = (i / NODE_COUNT) * Math.PI * 2 * 3 + (i % 5) * 0.4;
    const radius = 190 + ((i * 73) % 340);
    const ySpread = ((i * 97) % 420) - 210;
    nodes.push({
      x: Math.cos(angle) * radius,
      y: ySpread,
      z: Math.sin(angle) * radius,
      baseRadius: 1.2 + (i % 3) * 0.7,
      hue: hues[i % hues.length],
      phase: i * 0.65,
    });
  }
  return nodes;
}

const HUE_RGB: Record<StarNode['hue'], string> = {
  indigo: '129, 140, 248',
  violet: '167, 139, 250',
  sky: '56, 189, 248',
};

export function Landing3DBackground({ paused }: Landing3DBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const nodes = createNodes();
    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let time = 0;
    let lastTs = 0;

    // Smoothed camera parallax
    let targetMouseX = 0;
    let targetMouseY = 0;
    let currentMouseX = 0;
    let currentMouseY = 0;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (width <= 0 || height <= 0) return;
      targetMouseX = (e.clientX / width - 0.5) * 2;
      targetMouseY = (e.clientY / height - 0.5) * 2;
    };

    const drawFrame = (dtSec: number) => {
      time += dtSec;
      currentMouseX += (targetMouseX - currentMouseX) * 0.045;
      currentMouseY += (targetMouseY - currentMouseY) * 0.045;

      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.44;

      // 1. Subtle 3D perspective studio floor grid at the bottom half
      const horizonY = height * 0.64 + currentMouseY * 14;
      const gridBottom = height + 40;
      const gridSpan = gridBottom - horizonY;

      if (gridSpan > 20) {
        ctx.save();
        const cols = 14;
        const rows = 9;
        const driftZ = (time * 0.35) % 1;

        for (let r = 0; r < rows; r += 1) {
          const progress = (r + driftZ) / rows;
          const eased = progress * progress;
          const y = horizonY + eased * gridSpan;
          const alpha = Math.min(0.16, eased * 0.2);

          ctx.strokeStyle = `rgba(99, 102, 241, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }

        const vanishX = cx + currentMouseX * 48;
        for (let c = -cols; c <= cols; c += 1) {
          const spread = c / cols;
          const bottomX = vanishX + spread * width * 1.45;
          const alpha = Math.max(0.02, 0.12 - Math.abs(spread) * 0.09);

          ctx.strokeStyle = `rgba(129, 140, 248, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(vanishX + spread * width * 0.14, horizonY);
          ctx.lineTo(bottomX, gridBottom);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 2. Project 3D orbital DNA/studio nodes
      const rotY = time * 0.14 + currentMouseX * 0.32;
      const rotX = -0.12 + currentMouseY * 0.22;
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      const projected: Array<{
        sx: number;
        sy: number;
        scale: number;
        z: number;
        node: StarNode;
      }> = [];

      for (let i = 0; i < nodes.length; i += 1) {
        const n = nodes[i];
        const floatY = n.y + Math.sin(time * 0.7 + n.phase) * 14;

        // Rotate around Y
        const x1 = n.x * cosY - n.z * sinY;
        const z1 = n.x * sinY + n.z * cosY;

        // Rotate around X
        const y2 = floatY * cosX - z1 * sinX;
        const z2 = floatY * sinX + z1 * cosX;

        const depth = z2 + 560;
        if (depth <= 40) continue;

        const scale = FOV / depth;
        const sx = cx + x1 * scale;
        const sy = cy + y2 * scale;
        projected.push({ sx, sy, scale, z: depth, node: n });
      }

      // Draw subtle constellation connections between nearby 3D nodes
      const maxLinkDist = 148;
      ctx.lineWidth = 0.8;
      for (let i = 0; i < projected.length; i += 1) {
        const a = projected[i];
        for (let j = i + 1; j < projected.length; j += 1) {
          const b = projected[j];
          const dx = a.sx - b.sx;
          const dy = a.sy - b.sy;
          const distSq = dx * dx + dy * dy;
          if (distSq < maxLinkDist * maxLinkDist) {
            const dist = Math.sqrt(distSq);
            const depthFade = Math.min(1, (a.scale + b.scale) * 0.55);
            const alpha = (1 - dist / maxLinkDist) * 0.14 * depthFade;
            if (alpha > 0.01) {
              ctx.strokeStyle = `rgba(129, 140, 248, ${alpha.toFixed(3)})`;
              ctx.beginPath();
              ctx.moveTo(a.sx, a.sy);
              ctx.lineTo(b.sx, b.sy);
              ctx.stroke();
            }
          }
        }
      }

      // Draw glowing 3D particles
      for (let i = 0; i < projected.length; i += 1) {
        const p = projected[i];
        const r = Math.max(0.8, p.node.baseRadius * p.scale * 1.45);
        const alpha = Math.min(0.85, Math.max(0.14, p.scale * 0.85));
        const rgb = HUE_RGB[p.node.hue];

        // Soft outer halo
        ctx.fillStyle = `rgba(${rgb}, ${(alpha * 0.22).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, r * 3.1, 0, Math.PI * 2);
        ctx.fill();

        // Crisp core
        ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    resize();
    drawFrame(0);

    const shouldAnimate = !paused && !prefersReduced;

    const tick = (ts: number) => {
      if (document.hidden) {
        lastTs = ts;
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      const dtSec = lastTs === 0 ? 0.016 : Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      drawFrame(dtSec);
      rafId = window.requestAnimationFrame(tick);
    };

    if (shouldAnimate) {
      rafId = window.requestAnimationFrame(tick);
      window.addEventListener('pointermove', onPointerMove, { passive: true });
    }
    window.addEventListener('resize', resize, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', resize);
    };
  }, [paused]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 opacity-85"
    />
  );
}
