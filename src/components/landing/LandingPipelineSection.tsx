import { memo, useState } from 'react';
import { BookOpen, Check, Send, Wand2 } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { Tilt3DCard } from './Tilt3DCard';

interface LandingPipelineSectionProps {
  motionPaused: boolean;
}

export const LandingPipelineSection = memo(function LandingPipelineSection({
  motionPaused,
}: LandingPipelineSectionProps) {
  const { t } = useTranslation();
  const [activeStageIndex, setActiveStageIndex] = useState<0 | 1 | 2>(0);
  const landing = t.v3.auth.landing;

  const pipelineStages = [
    {
      index: 0 as const,
      icon: BookOpen,
      tag: landing.pipelineStep1Tag,
      title: landing.pipelineStep1Title,
      desc: landing.pipelineStep1Desc,
      bullets: landing.pipelineStep1Bullets,
      metric: 'Story Arcs · 5 Views',
    },
    {
      index: 1 as const,
      icon: Wand2,
      tag: landing.pipelineStep2Tag,
      title: landing.pipelineStep2Title,
      desc: landing.pipelineStep2Desc,
      bullets: landing.pipelineStep2Bullets,
      metric: 'Flux · Kling · Veo',
    },
    {
      index: 2 as const,
      icon: Send,
      tag: landing.pipelineStep3Tag,
      title: landing.pipelineStep3Title,
      desc: landing.pipelineStep3Desc,
      bullets: landing.pipelineStep3Bullets,
      metric: 'TikTok · Reels · Shorts · FB',
    },
  ];

  const activeStage = pipelineStages[activeStageIndex];

  return (
    <section id="pipeline" className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-6 sm:py-24">
      <div className="landing-scroll-reveal mx-auto max-w-2xl text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-500/30 bg-teal-500/10 px-3 py-1 font-mono-code text-[10px] font-medium tracking-wider text-teal-300 uppercase">
          {landing.pipelineEyebrow}
        </span>
        <h2 className="mt-4 text-2xl font-bold tracking-tight text-zinc-100 sm:text-4xl">
          {landing.pipelineHeading}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-zinc-400 sm:text-base">
          {landing.pipelineSubheading}
        </p>
      </div>

      <div className="landing-scroll-reveal mt-12 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Stage Selector Column */}
        <div className="flex flex-col gap-3 lg:col-span-5">
          {pipelineStages.map((stage) => {
            const Icon = stage.icon;
            const isActive = activeStageIndex === stage.index;
            return (
              <button
                key={stage.tag}
                type="button"
                onClick={() => setActiveStageIndex(stage.index)}
                className={`group flex w-full items-start gap-3.5 rounded-2xl border p-4 text-left transition-all duration-200 ${
                  isActive
                    ? 'border-cyan-400/60 bg-cyan-500/12 shadow-[0_12px_36px_-14px_rgba(6,182,212,0.45)]'
                    : 'border-zinc-800/90 bg-zinc-900/55 hover:border-zinc-700 hover:bg-zinc-900/80'
                }`}
              >
                <div
                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                    isActive
                      ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400 group-hover:text-zinc-200'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-code text-[10px] font-semibold tracking-wider text-cyan-300">
                      {stage.tag}
                    </span>
                    <span className="font-mono-code text-[10px] text-zinc-500">
                      {stage.metric}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-zinc-100">{stage.title}</p>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-zinc-400">
                    {stage.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Stage 3D Detail Panel */}
        <div className="lg:col-span-7">
          <Tilt3DCard
            disabled={motionPaused}
            maxTilt={5}
            className="flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-zinc-800/90 bg-gradient-to-br from-zinc-900/90 via-zinc-900/75 to-cyan-950/35 p-6 shadow-2xl backdrop-blur-xl sm:p-8"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-cyan-400/35 bg-cyan-500/15 px-3 py-1 font-mono-code text-[11px] font-semibold text-cyan-200">
                  <activeStage.icon className="h-3.5 w-3.5" />
                  {activeStage.tag}
                </span>
                <span className="font-mono-code text-[11px] text-zinc-400">
                  {activeStage.metric}
                </span>
              </div>

              <h3 className="mt-5 text-xl font-bold tracking-tight text-zinc-100 sm:text-2xl">
                {activeStage.title}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-zinc-300">
                {activeStage.desc}
              </p>

              <ul className="mt-6 space-y-3">
                {activeStage.bullets.map((bullet) => (
                  <li
                    key={bullet}
                    className="flex items-start gap-2.5 rounded-xl border border-zinc-800/80 bg-zinc-950/60 px-3.5 py-2.5 text-xs text-zinc-200"
                  >
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Stage progress indicator bar */}
            <div className="mt-6 flex items-center gap-2 pt-2">
              {[0, 1, 2].map((step) => (
                <div
                  key={step}
                  className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                    step <= activeStageIndex ? 'bg-cyan-500' : 'bg-zinc-800'
                  }`}
                />
              ))}
            </div>
          </Tilt3DCard>
        </div>
      </div>
    </section>
  );
});
