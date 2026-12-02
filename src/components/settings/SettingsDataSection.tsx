import { useRef, type ChangeEvent } from 'react';
import { Cloud, Download, FolderOpen, Upload } from 'lucide-react';
import { useLocalMediaFolder } from '../../hooks/useLocalMediaFolder';
import { useTranslation } from '../../hooks/useTranslation';
import { selectActivePersona, usePersonaStore } from '../../store/usePersonaStore';

export function SettingsDataSection() {
  const persona = usePersonaStore(selectActivePersona);
  const closeSettingsModal = usePersonaStore((s) => s.closeSettingsModal);
  const cloudSyncConfig = usePersonaStore((s) => s.cloudSyncConfig);
  const cloudSyncStatus = usePersonaStore((s) => s.cloudSyncStatus);
  const setCloudSyncModalOpen = usePersonaStore((s) => s.setCloudSyncModalOpen);
  const vaultItems = usePersonaStore((s) => s.vaultItems);
  const activities = usePersonaStore((s) => s.activities);
  const storyArcs = usePersonaStore((s) => s.storyArcs);
  const continuityEntries = usePersonaStore((s) => s.continuityEntries);
  const routineTemplates = usePersonaStore((s) => s.routineTemplates);
  const teamMembers = usePersonaStore((s) => s.teamMembers);
  const automationConfig = usePersonaStore((s) => s.automationConfig);
  const automationRules = usePersonaStore((s) => s.automationRules);
  const webhookBridge = usePersonaStore((s) => s.webhookBridge);
  const importPersonaPayload = usePersonaStore((s) => s.importPersonaPayload);
  const addToast = usePersonaStore((s) => s.addToast);
  const { t } = useTranslation();

  const localFolder = useLocalMediaFolder(persona?.id ?? null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleExport = async () => {
    if (!persona) return;
    try {
      const { exportPersonaToJson } = await import('../../utils/exportImport');
      const fileName = await exportPersonaToJson(persona, vaultItems, activities, {
        storyArcs,
        continuityEntries,
        routineTemplates,
        teamMembers,
        automationConfig: automationConfig ?? undefined,
        automationRules,
        webhookBridge: webhookBridge ?? undefined,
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
      const { parseAndPreparePersonaImport } = await import('../../utils/exportImport');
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
          teamMembers: bundle.teamMembers,
          automationConfig: bundle.automationConfig,
          automationRules: bundle.automationRules,
          webhookBridge: bundle.webhookBridge,
        },
      );
      closeSettingsModal();
    } catch (err) {
      addToast(err instanceof Error ? err.message : t.topBar.importFailed, 'error');
    }
  };

  return (
    <>
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Cloud className="h-4 w-4 text-cyan-400" />
            <h3 className="text-xs font-semibold text-zinc-100">{t.settings.cloudSyncHeading}</h3>
            <span
              className={`h-2 w-2 rounded-full ${
                cloudSyncStatus === 'syncing'
                  ? 'animate-pulse bg-amber-400'
                  : cloudSyncStatus === 'error'
                    ? 'bg-red-400'
                    : cloudSyncConfig.mode === 'remote'
                      ? 'bg-emerald-400'
                      : 'bg-zinc-600'
              }`}
            />
          </div>
          <p className="text-[11px] text-zinc-400">
            {cloudSyncConfig.mode === 'local'
              ? t.v3.sync.topBarLocal
              : cloudSyncConfig.autoPushEnabled
                ? t.v3.sync.topBarAutoPush
                : t.v3.sync.topBarRemote}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            closeSettingsModal();
            setCloudSyncModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-md border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-medium text-cyan-200 transition-colors hover:bg-cyan-400/25"
        >
          <Cloud className="h-3.5 w-3.5" />
          {t.settings.openCloudSyncButton}
        </button>
      </section>

      <section className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
        <div>
          <h3 className="text-xs font-semibold text-zinc-100">{t.settings.backupHeading}</h3>
          <p className="mt-0.5 text-[11px] text-zinc-400">{t.settings.backupDesc}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {persona && (
            <button
              type="button"
              onClick={() => void handleExport()}
              className="inline-flex items-center gap-1.5 rounded-md bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-cyan-400"
            >
              <Download className="h-3.5 w-3.5" />
              {t.topBar.export}
            </button>
          )}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
          >
            <Upload className="h-3.5 w-3.5" />
            {t.topBar.import}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleImport(e)}
            className="hidden"
          />
        </div>
      </section>

      <section className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
        <div className="flex items-center gap-2">
          <FolderOpen className="h-4 w-4 text-emerald-400" />
          <h3 className="text-xs font-semibold text-zinc-100">{t.settings.localFolderHeading}</h3>
        </div>
        <p className="text-[11px] text-zinc-400">
          {localFolder.folderName
            ? t.settings.localFolderConnected(localFolder.folderName, localFolder.files.length)
            : t.settings.localFolderDisconnected}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void localFolder.connectDirectory()}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
          >
            <FolderOpen className="h-3.5 w-3.5" />
            {localFolder.folderName ? t.localFolder.changeButton : t.localFolder.connectButton}
          </button>
          {localFolder.folderName && (
            <button
              type="button"
              onClick={() => void localFolder.disconnect()}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-400 hover:border-red-500/40 hover:text-red-300"
            >
              {t.localFolder.disconnectButton}
            </button>
          )}
        </div>
      </section>
    </>
  );
}
