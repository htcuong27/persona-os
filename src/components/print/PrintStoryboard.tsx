import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { useTranslation } from '../../hooks/useTranslation';
import { selectActiveProject, useShotCraftStore } from '../../store/useShotCraftStore';
import { COMPILER_METADATA } from '../../utils/compilers';
import { formatDuration, formatShotCode, getProjectStats } from '../../utils/format';
import { MediaImage } from '../common/MediaImage';
import { PrintShotCard } from './PrintShotCard';

function PrintStoryboardContent() {
  const project = useShotCraftStore(selectActiveProject);
  const activeCompiler = useShotCraftStore((s) => s.activeCompiler);
  const { t } = useTranslation();

  if (!project) return null;

  const stats = getProjectStats(project);
  const compilerMeta = COMPILER_METADATA[activeCompiler];

  return (
    <div className="hidden bg-white text-zinc-900 print:block">
      <header className="mb-6 border-b-2 border-zinc-900 pb-4">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <p className="text-[10px] font-semibold tracking-widest text-zinc-500 uppercase">
              {t.print.subtitle}
            </p>
            <h1 className="mt-1 text-2xl font-bold text-zinc-950">{project.name}</h1>
            {project.description && (
              <p className="mt-1 text-xs text-zinc-600">{project.description}</p>
            )}
          </div>

          <div className="shrink-0 text-right font-mono-code text-xs text-zinc-700">
            <div>
              {t.print.aspect}: {project.aspectRatio}
            </div>
            <div>
              {t.topBar.sceneCount(stats.sceneCount)} · {t.topBar.shotCount(stats.shotCount)} ·{' '}
              {formatDuration(stats.totalDurationSec)}
            </div>
            <div>
              {t.print.compiler}: {compilerMeta.label}
            </div>
          </div>
        </div>
      </header>

      {project.assets.length > 0 && (
        <section className="mb-6 break-inside-avoid">
          <h2 className="mb-2 border-b border-zinc-300 pb-1 text-xs font-bold tracking-wider text-zinc-700 uppercase">
            {t.print.assetBible(project.assets.length)}
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {project.assets.map((asset) => (
              <div
                key={asset.id}
                className="flex gap-2.5 rounded border border-zinc-300 p-2 break-inside-avoid"
              >
                {asset.referenceImageId && (
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded border border-zinc-200 bg-zinc-100">
                    <MediaImage
                      mediaId={asset.referenceImageId}
                      alt={asset.name}
                      className="h-full w-full object-contain"
                      placeholderClassName="flex h-full w-full items-center justify-center bg-zinc-100 text-zinc-400"
                    />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded border border-zinc-400 px-1 py-0.5 text-[9px] font-semibold text-zinc-700 uppercase">
                      {t.assets.typeLabels[asset.type]}
                    </span>
                    <span className="text-xs font-semibold text-zinc-950">{asset.name}</span>
                  </div>
                  <p className="mt-1 text-[10px] leading-snug text-zinc-700">
                    {asset.promptDescription}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="space-y-6">
        {project.scenes.map((scene, sceneIdx) => {
          const sceneDuration = scene.shots.reduce((sum, s) => sum + s.durationSec, 0);

          return (
            <section key={scene.id} className="space-y-3">
              <div className="flex items-baseline justify-between border-b border-zinc-400 pb-1">
                <h2 className="text-sm font-bold text-zinc-950">{scene.title}</h2>
                <span className="font-mono-code text-[11px] text-zinc-600">
                  {t.storyboard.shotCount(scene.shots.length)} · {formatDuration(sceneDuration)}
                </span>
              </div>

              {scene.shots.length === 0 ? (
                <p className="text-xs italic text-zinc-500">{t.print.noShotsInScene}</p>
              ) : (
                <div className="space-y-3">
                  {scene.shots.map((shot, shotIdx) => (
                    <PrintShotCard
                      key={shot.id}
                      shot={shot}
                      shotCode={formatShotCode(sceneIdx, shotIdx)}
                      assets={project.assets}
                      aspectRatio={project.aspectRatio}
                      activeCompiler={activeCompiler}
                    />
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Mounts print DOM on-demand when browser enters print mode (`beforeprint` / `matchMedia('print')`)
 * so normal editing pays zero cost for hidden print layouts, prompt compilation, or media loading.
 */
export function PrintStoryboard() {
  const [isPrinting, setIsPrinting] = useState(false);

  useEffect(() => {
    const handleBeforePrint = () => {
      flushSync(() => setIsPrinting(true));
    };
    const handleAfterPrint = () => {
      setIsPrinting(false);
    };

    const mediaQuery = window.matchMedia('print');
    const handleMediaChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        flushSync(() => setIsPrinting(true));
      } else {
        setIsPrinting(false);
      }
    };

    window.addEventListener('beforeprint', handleBeforePrint);
    window.addEventListener('afterprint', handleAfterPrint);
    mediaQuery.addEventListener('change', handleMediaChange);

    return () => {
      window.removeEventListener('beforeprint', handleBeforePrint);
      window.removeEventListener('afterprint', handleAfterPrint);
      mediaQuery.removeEventListener('change', handleMediaChange);
    };
  }, []);

  if (!isPrinting) return null;
  return <PrintStoryboardContent />;
}
