import { SlidersHorizontal } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { useShotCraftStore } from '../../store/useShotCraftStore';
import type { Shot } from '../../types/models';
import { formatShotCode } from '../../utils/format';
import { PromptCompilerPanel } from '../inspector/PromptCompilerPanel';
import { ShotEditor } from '../inspector/ShotEditor';

export function RightInspector() {
  const projects = useShotCraftStore((s) => s.projects);
  const activeProjectId = useShotCraftStore((s) => s.activeProjectId);
  const selectedShotId = useShotCraftStore((s) => s.selectedShotId);
  const { t } = useTranslation();

  const activeProject = projects.find((p) => p.id === activeProjectId);

  let selectedShot: Shot | null = null;
  let shotCode = '';

  if (activeProject && selectedShotId) {
    for (let sIdx = 0; sIdx < activeProject.scenes.length; sIdx += 1) {
      const scene = activeProject.scenes[sIdx];
      const shIdx = scene.shots.findIndex((sh) => sh.id === selectedShotId);
      if (shIdx !== -1) {
        selectedShot = scene.shots[shIdx];
        shotCode = formatShotCode(sIdx, shIdx);
        break;
      }
    }
  }

  return (
    <aside className="flex w-[420px] shrink-0 flex-col border-l border-zinc-800/80 bg-[#111114] print:hidden">
      <div className="border-b border-zinc-800/80 px-4 py-3">
        <h2 className="text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
          {t.inspector.heading}
        </h2>
      </div>

      {activeProject && selectedShot ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="min-h-0 flex-1 overflow-y-auto">
            <ShotEditor
              projectId={activeProject.id}
              shot={selectedShot}
              shotCode={shotCode}
              assets={activeProject.assets}
            />
          </div>

          <div className="max-h-[48%] shrink-0 overflow-y-auto">
            <PromptCompilerPanel
              shot={selectedShot}
              assets={activeProject.assets}
              aspectRatio={activeProject.aspectRatio}
            />
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
          <SlidersHorizontal className="mb-2 h-5 w-5 text-zinc-600" />
          <p className="text-xs font-medium text-zinc-300">{t.inspector.noShotSelected}</p>
          <p className="mt-1 text-[11px] leading-relaxed text-zinc-500">
            {t.inspector.noShotDescription}
          </p>
        </div>
      )}
    </aside>
  );
}
