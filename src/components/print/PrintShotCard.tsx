import { useTranslation } from '../../hooks/useTranslation';
import type { AspectRatio, Asset, CompilerTarget, Shot } from '../../types/models';
import { COMPILER_METADATA, compileShotPrompt } from '../../utils/compilers';
import { MediaImage } from '../common/MediaImage';

interface PrintShotCardProps {
  shot: Shot;
  shotCode: string;
  assets: Asset[];
  aspectRatio: AspectRatio;
  activeCompiler: CompilerTarget;
}

export function PrintShotCard({
  shot,
  shotCode,
  assets,
  aspectRatio,
  activeCompiler,
}: PrintShotCardProps) {
  const { t } = useTranslation();
  const compilerMeta = COMPILER_METADATA[activeCompiler];

  const linkedAssets = assets.filter((a) => shot.assetIds.includes(a.id));
  const compiled = compileShotPrompt(activeCompiler, {
    shot,
    linkedAssets,
    aspectRatio,
  });
  const override = shot.promptOverrides[activeCompiler];
  const finalPrompt = override !== undefined ? override : compiled.prompt;

  const angleLabel = t.cinematography.cameraAngles[shot.cameraAngle] ?? shot.cameraAngle;
  const motionLabel = t.cinematography.cameraMotions[shot.cameraMotion] ?? shot.cameraMotion;
  const lightingLabel = t.cinematography.lightingStyles[shot.lighting] ?? shot.lighting;

  return (
    <article className="break-inside-avoid rounded border border-zinc-300 p-3">
      <div className="mb-2 flex items-center justify-between border-b border-zinc-200 pb-1.5">
        <div className="flex items-center gap-2">
          <span className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono-code text-[10px] font-semibold text-white">
            {shotCode}
          </span>
          <h3 className="text-xs font-bold text-zinc-950">{shot.title}</h3>
        </div>
        <span className="font-mono-code text-xs font-semibold text-zinc-700">
          {shot.durationSec}s
        </span>
      </div>

      <div className="grid grid-cols-12 gap-3">
        <div className="col-span-4">
          <div className="aspect-video overflow-hidden rounded border border-zinc-300 bg-zinc-100">
            <MediaImage
              mediaId={shot.keyframeImageId}
              alt={shot.title}
              className="h-full w-full object-contain"
              placeholderClassName="flex h-full w-full items-center justify-center bg-zinc-100 text-zinc-400"
              iconClassName="h-5 w-5"
            />
          </div>
          <div className="mt-1.5 space-y-0.5 text-[10px] text-zinc-700">
            <div>
              <strong>{t.print.camera}:</strong> {angleLabel} · {motionLabel}
            </div>
            <div>
              <strong>{t.print.lighting}:</strong> {lightingLabel}
            </div>
            {linkedAssets.length > 0 && (
              <div>
                <strong>{t.print.assets}:</strong> {linkedAssets.map((a) => a.name).join(', ')}
              </div>
            )}
          </div>
        </div>

        <div className="col-span-8 space-y-2 text-[11px]">
          <div>
            <span className="font-semibold text-zinc-900">{t.print.action}: </span>
            <span className="text-zinc-800">{shot.action || '—'}</span>
          </div>

          {shot.audioDialogue && (
            <div>
              <span className="font-semibold text-zinc-900">{t.print.audioDialogue}: </span>
              <span className="text-zinc-800">{shot.audioDialogue}</span>
            </div>
          )}

          <div className="rounded border border-zinc-200 bg-zinc-50 p-2">
            <div className="mb-0.5 text-[9px] font-bold tracking-wider text-zinc-500 uppercase">
              {t.print.promptTitle(compilerMeta.label, override !== undefined)}
            </div>
            <p className="font-mono-code text-[10px] leading-relaxed whitespace-pre-wrap text-zinc-900">
              {finalPrompt}
            </p>
            {compiled.negativePrompt && (
              <p className="mt-1 border-t border-zinc-200 pt-1 font-mono-code text-[9px] text-zinc-600">
                <strong>{t.print.negative}:</strong> {compiled.negativePrompt}
              </p>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
