import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Download, Trash2, Upload } from 'lucide-react';
import { SOCIAL_PLATFORMS } from '../../constants/persona';
import { useTranslation } from '../../hooks/useTranslation';
import { selectActivePersona, usePersonaStore } from '../../store/usePersonaStore';
import { exportPersonaToJson, parseAndPreparePersonaImport } from '../../utils/exportImport';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { MediaImage } from '../common/MediaImage';

export function TopBar() {
  const persona = usePersonaStore(selectActivePersona);
  const vaultItems = usePersonaStore((s) => s.vaultItems);
  const activities = usePersonaStore((s) => s.activities);
  const storyArcs = usePersonaStore((s) => s.storyArcs);
  const continuityEntries = usePersonaStore((s) => s.continuityEntries);
  const routineTemplates = usePersonaStore((s) => s.routineTemplates);
  const deletePersona = usePersonaStore((s) => s.deletePersona);
  const importPersonaPayload = usePersonaStore((s) => s.importPersonaPayload);
  const addToast = usePersonaStore((s) => s.addToast);
  const { t, language, setLanguage } = useTranslation();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const pendingChannelCount = useMemo(() => {
    let count = 0;
    for (const activity of activities) {
      for (const platform of SOCIAL_PLATFORMS) {
        if (activity.publishing[platform].status === 'pending') {
          count += 1;
        }
      }
    }
    return count;
  }, [activities]);

  const handleExport = async () => {
    if (!persona) return;
    try {
      const fileName = await exportPersonaToJson(persona, vaultItems, activities, {
        storyArcs,
        continuityEntries,
        routineTemplates,
      });
      addToast(t.topBar.exportedToast(fileName), 'success');
    } catch {
      addToast(t.topBar.exportFailed, 'error');
    }
  };

  const handleImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const bundle = await parseAndPreparePersonaImport(file);
      await importPersonaPayload(
        bundle.persona,
        bundle.vaultItems,
        bundle.activities,
        bundle.mediaRecords,
        {
          storyArcs: bundle.storyArcs,
          continuityEntries: bundle.continuityEntries,
          routineTemplates: bundle.routineTemplates,
        },
      );
    } catch (err) {
      addToast(err instanceof Error ? err.message : t.topBar.importFailed, 'error');
    }
  };

  return (
    <>
      <header className="flex h-12 shrink-0 items-center justify-between gap-4 border-b border-zinc-800/80 bg-zinc-900/90 px-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-indigo-600 text-xs font-bold text-white">
              P
            </span>
            <span className="text-xs font-semibold tracking-tight text-zinc-100">Persona OS</span>
          </div>

          {persona && (
            <>
              <span className="text-zinc-700">/</span>
              <div className="flex min-w-0 items-center gap-2">
                {persona.avatarMediaId && (
                  <div className="h-6 w-6 shrink-0 overflow-hidden rounded-full border border-zinc-700 bg-zinc-950">
                    <MediaImage
                      mediaId={persona.avatarMediaId}
                      alt={persona.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}
                <span className="truncate text-xs font-medium text-zinc-100">{persona.name}</span>
                {persona.niche && (
                  <span className="hidden truncate rounded bg-zinc-800/80 px-1.5 py-0.5 text-[10px] text-zinc-400 md:inline">
                    {persona.niche}
                  </span>
                )}
              </div>

              <div className="hidden items-center gap-2 border-l border-zinc-800 pl-3 font-mono-code text-[11px] text-zinc-500 lg:flex">
                <span>{t.topBar.vaultCount(vaultItems.length)}</span>
                <span>·</span>
                <span>{t.topBar.activityCount(activities.length)}</span>
                <span>·</span>
                <span className={pendingChannelCount > 0 ? 'text-amber-400' : 'text-emerald-400'}>
                  {t.topBar.pendingChannels(pendingChannelCount)}
                </span>
              </div>
            </>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title={t.topBar.importTitle}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-950/70 px-2.5 py-1 text-[11px] font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:text-zinc-100"
          >
            <Upload className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t.topBar.import}</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleImport(e)}
            className="hidden"
          />

          {persona && (
            <button
              type="button"
              onClick={() => void handleExport()}
              title={t.topBar.exportTitle}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-950/70 px-2.5 py-1 text-[11px] font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:text-zinc-100"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.topBar.export}</span>
            </button>
          )}

          {persona && (
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              title={t.topBar.deletePersonaConfirm}
              className="inline-flex items-center rounded-md border border-zinc-800 bg-zinc-950/70 p-1.5 text-zinc-500 transition-colors hover:border-red-500/40 hover:text-red-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}

          <div
            className="inline-flex items-center rounded-md border border-zinc-800 bg-zinc-950 p-0.5 text-[11px]"
            aria-label={t.topBar.languageAria}
          >
            {(['vi', 'en'] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => void setLanguage(lang)}
                className={`rounded px-2 py-0.5 font-medium uppercase transition-colors ${
                  language === lang
                    ? 'bg-indigo-600 text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {lang}
              </button>
            ))}
          </div>
        </div>
      </header>

      {persona && (
        <ConfirmDialog
          open={confirmDeleteOpen}
          title={t.topBar.deletePersonaTitle}
          description={t.topBar.deletePersonaDesc(persona.name)}
          confirmLabel={t.topBar.deletePersonaConfirm}
          onCancel={() => setConfirmDeleteOpen(false)}
          onConfirm={() => {
            setConfirmDeleteOpen(false);
            void deletePersona(persona.id);
          }}
        />
      )}
    </>
  );
}
