import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Film, Fingerprint, Layers, Sparkles } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';

type DemoEngine = 'flux' | 'kling' | 'veo';

interface Hero3DShowcaseProps {
  paused: boolean;
}

const ENGINE_PREVIEWS: Record<
  DemoEngine,
  {
    label: string;
    badge: string;
    prompt: string;
    accent: string;
  }
> = {
  flux: {
    label: 'FLUX',
    badge: 'Keyframe 9:16',
    prompt:
      'Linh Dan, locked face DNA v4, cream linen blazer, Saigon golden-hour rooftop cafe, 85mm f/1.8 --ar 9:16',
    accent: 'from-indigo-500/30 via-violet-500/20 to-sky-500/25',
  },
  kling: {
    label: 'KLING',
    badge: 'Motion 5s · 24fps',
    prompt:
      'Slow dolly-in tracking shot, natural hair sway in evening breeze, warm smile turning toward camera, film grain',
    accent: 'from-violet-500/30 via-fuchsia-500/20 to-indigo-500/25',
  },
  veo: {
    label: 'VEO 3',
    badge: 'Audio + Cinematic',
    prompt:
      'Handheld vertical vlog shot, espresso cup lift, soft ambient cafe chatter, shallow depth of field, 9:16',
    accent: 'from-sky-500/30 via-indigo-500/20 to-emerald-500/20',
  },
};

export function Hero3DShowcase({ paused }: Hero3DShowcaseProps) {
  const { t } = useTranslation();
  const [engine, setEngine] = useState<DemoEngine>('flux');
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const stageBodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = stageContainerRef.current;
    const body = stageBodyRef.current;
    if (!container || !body) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (paused || prefersReduced) {
      body.style.transform = 'rotateX(6deg) rotateY(-10deg)';
      return;
    }

    let targetRx = 6;
    let targetRy = -10;
    let currentRx = 6;
    let currentRy = -10;
    let hovering = false;
    let rafId = 0;
    let t0 = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      hovering = true;
      targetRy = nx * 24;
      targetRx = -ny * 18;
    };

    const onPointerLeave = () => {
      hovering = false;
    };

    const tick = (ts: number) => {
      if (!t0) t0 = ts;
      const sec = (ts - t0) / 1000;

      if (!hovering) {
        // Gentle autonomous 3D breathing orbit when idle
        targetRy = -8 + Math.sin(sec * 0.75) * 8;
        targetRx = 5 + Math.cos(sec * 0.55) * 4.5;
      }

      currentRx += (targetRx - currentRx) * 0.08;
      currentRy += (targetRy - currentRy) * 0.08;

      body.style.transform = `rotateX(${currentRx.toFixed(2)}deg) rotateY(${currentRy.toFixed(2)}deg)`;
      rafId = window.requestAnimationFrame(tick);
    };

    container.addEventListener('pointermove', onPointerMove, { passive: true });
    container.addEventListener('pointerleave', onPointerLeave, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [paused]);

  const activePreview = ENGINE_PREVIEWS[engine];

  return (
    <div className="relative flex flex-col items-center justify-center">
      <div
        ref={stageContainerRef}
        className="landing-perspective relative mx-auto flex w-full max-w-[440px] items-center justify-center py-6 sm:py-8"
      >
        {/* 3D Rotatable Stage */}
        <div
          ref={stageBodyRef}
          className="landing-preserve-3d relative w-[270px] sm:w-[300px]"
          style={{ transform: 'rotateX(6deg) rotateY(-10deg)' }}
        >
          {/* Volumetric Back Aura (translateZ -40px) */}
          <div
            aria-hidden="true"
            className={`landing-layer-back pointer-events-none absolute -inset-8 rounded-[36px] bg-gradient-to-br ${activePreview.accent} opacity-70 blur-3xl transition-colors duration-500`}
          />

          {/* Main 9:16 Vertical Studio Monitor (translateZ 0) */}
          <div className="relative overflow-hidden rounded-[28px] border border-zinc-700/80 bg-zinc-900/95 p-3 shadow-[0_28px_80px_-20px_rgba(0,0,0,0.85)] backdrop-blur-xl">
            {/* Monitor Top Status Bar */}
            <div className="mb-2.5 flex items-center justify-between px-1 text-[10px]">
              <span className="inline-flex items-center gap-1.5 font-mono-code font-medium text-indigo-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
                {t.v3.auth.landing.stageLiveBadge}
              </span>
              <span className="font-mono-code text-zinc-500">9:16 · 24fps</span>
            </div>

            {/* 9:16 Holographic Character Viewport */}
            <div className="relative aspect-[9/13] w-full overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950">
              {/* Ambient gradient backdrop inside frame */}
              <div
                aria-hidden="true"
                className={`absolute inset-0 bg-gradient-to-b ${activePreview.accent} opacity-75 transition-all duration-500`}
              />

              {/* Subtle 3D orbital rings behind persona silhouette */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                <div className="landing-orbit-slow h-44 w-44 rounded-full border border-indigo-400/25 border-dashed" />
                <div className="absolute h-32 w-32 rounded-full border border-violet-400/30" />
              </div>

              {/* Stylized Persona Silhouette & Face-Lock Reticle */}
              <div className="relative z-10 flex h-full flex-col justify-between p-3.5">
                <div className="flex items-center justify-between">
                  <span className="rounded-md border border-zinc-700/80 bg-zinc-950/75 px-2 py-0.5 font-mono-code text-[10px] text-zinc-200 backdrop-blur-md">
                    {t.v3.auth.landing.stageShotLabel}
                  </span>
                  <span className="rounded-md border border-indigo-400/30 bg-indigo-500/15 px-2 py-0.5 font-mono-code text-[10px] text-indigo-200 backdrop-blur-md">
                    {activePreview.badge}
                  </span>
                </div>

                {/* Central holographic avatar emblem */}
                <div className="relative mx-auto my-auto flex h-28 w-28 items-center justify-center">
                  {/* Corner targeting brackets */}
                  <span className="absolute top-0 left-0 h-3 w-3 border-t-2 border-l-2 border-indigo-400/90" />
                  <span className="absolute top-0 right-0 h-3 w-3 border-t-2 border-r-2 border-indigo-400/90" />
                  <span className="absolute bottom-0 left-0 h-3 w-3 border-b-2 border-l-2 border-indigo-400/90" />
                  <span className="absolute right-0 bottom-0 h-3 w-3 border-r-2 border-b-2 border-indigo-400/90" />

                  <div className="flex h-20 w-20 flex-col items-center justify-center rounded-full border border-indigo-300/35 bg-zinc-950/75 shadow-[0_0_32px_rgba(99,102,241,0.45)] backdrop-blur-md">
                    <Sparkles className="h-7 w-7 text-indigo-300" />
                    <span className="mt-1 font-mono-code text-[9px] tracking-wider text-indigo-200">
                      DNA LOCK
                    </span>
                  </div>
                </div>

                {/* Bottom info overlay inside 9:16 screen */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-white">
                      {t.v3.auth.landing.stagePersonaName}
                    </span>
                    <span className="font-mono-code text-[10px] text-emerald-300">99.4%</span>
                  </div>

                  {/* Interactive Engine Selector Pills */}
                  <div className="grid grid-cols-3 gap-1 rounded-lg border border-zinc-800/90 bg-zinc-950/85 p-1 backdrop-blur-md">
                    {(['flux', 'kling', 'veo'] as const).map((key) => {
                      const active = engine === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setEngine(key)}
                          className={`rounded-md py-1 font-mono-code text-[10px] font-semibold transition-colors ${
                            active
                              ? 'bg-indigo-500 text-white shadow-sm shadow-indigo-500/40'
                              : 'text-zinc-400 hover:bg-zinc-800/80 hover:text-zinc-200'
                          }`}
                        >
                          {ENGINE_PREVIEWS[key].label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Smooth Vertical Scanline */}
              <div
                aria-hidden="true"
                className="landing-scanline pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-transparent via-indigo-400/20 to-transparent"
              />
            </div>

            {/* Mini 4-Shot NLE Timeline Bar */}
            <div className="mt-2.5 grid grid-cols-4 gap-1 px-0.5">
              {['01 Hook', '02 Body', '03 Twist', '04 CTA'].map((shot, idx) => (
                <div
                  key={shot}
                  className={`rounded px-1.5 py-1 text-center font-mono-code text-[9px] ${
                    idx === 0
                      ? 'border border-indigo-500/50 bg-indigo-500/20 text-indigo-200'
                      : 'border border-zinc-800 bg-zinc-950/80 text-zinc-500'
                  }`}
                >
                  {shot}
                </div>
              ))}
            </div>
          </div>

          {/* Floating 3D Satellite 1: Identity DNA Card (Top-Left, translateZ 56px) */}
          <div className="landing-layer-front landing-float-3d-front pointer-events-none absolute -top-5 -left-10 hidden w-44 rounded-xl border border-indigo-400/35 bg-zinc-900/90 p-2.5 shadow-2xl shadow-black/70 backdrop-blur-xl sm:block">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-indigo-500/40 bg-indigo-500/15 text-indigo-300">
                <Fingerprint className="h-3.5 w-3.5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-[11px] font-semibold text-zinc-100">
                  {t.v3.auth.landing.stageDnaTitle}
                </p>
                <p className="truncate text-[10px] text-emerald-300">
                  {t.v3.auth.landing.stageDnaLock}
                </p>
              </div>
            </div>
            <div className="mt-2 flex items-center gap-1 font-mono-code text-[9px] text-zinc-400">
              <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-200">Outfit v4</span>
              <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-200">Seed #8492</span>
            </div>
          </div>

          {/* Floating 3D Satellite 2: Multi-Take Snapshot Card (Top-Right / Mid-Right, translateZ 76px) */}
          <div className="landing-layer-top landing-float-3d-top pointer-events-none absolute top-1/3 -right-12 hidden w-48 rounded-xl border border-violet-400/35 bg-zinc-900/90 p-2.5 shadow-2xl shadow-black/70 backdrop-blur-xl sm:block">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-violet-300" />
                <span className="text-[11px] font-semibold text-zinc-100">
                  {t.v3.auth.landing.stageTakeTitle}
                </span>
              </div>
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            </div>
            <p className="mt-1 font-mono-code text-[10px] text-violet-300">
              {t.v3.auth.landing.stageTakeFinal}
            </p>
            <div className="mt-2 flex flex-wrap gap-1 text-[9px] font-medium text-zinc-300">
              {['TikTok', 'Reels', 'Shorts', 'FB'].map((ch) => (
                <span
                  key={ch}
                  className="rounded border border-zinc-700/80 bg-zinc-800/80 px-1.5 py-0.5"
                >
                  {ch}
                </span>
              ))}
            </div>
          </div>

          {/* Floating 3D Satellite 3: Live Dual Prompt Compiler Preview (Bottom-Left, translateZ 36px) */}
          <div className="landing-layer-mid landing-float-3d-mid pointer-events-none absolute -bottom-7 -left-10 hidden w-60 rounded-xl border border-sky-400/30 bg-zinc-950/92 p-2.5 shadow-2xl shadow-black/80 backdrop-blur-xl sm:block">
            <div className="mb-1 flex items-center justify-between text-[10px]">
              <span className="inline-flex items-center gap-1 font-medium text-sky-300">
                <Film className="h-3 w-3" />
                {t.v3.auth.landing.stageCompilerLabel}
              </span>
              <span className="font-mono-code text-[9px] text-zinc-500">
                {activePreview.label}
              </span>
            </div>
            <p className="line-clamp-2 font-mono-code text-[9.5px] leading-relaxed text-zinc-300">
              {activePreview.prompt}
            </p>
          </div>
        </div>
      </div>

      {/* Interactive micro-hint */}
      <p className="mt-4 text-center text-[11px] text-zinc-500">
        {t.v3.auth.landing.stageInteractiveHint}
      </p>
    </div>
  );
}
